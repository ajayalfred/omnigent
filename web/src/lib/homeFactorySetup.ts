import { getCachedServerInfo } from "./capabilities";
import { getApiBasePath } from "./basePath";
import { AUTO_HARNESS_ID } from "./agentLabels";
import { factoryRuntimeConfigIssue } from "./factoryRuntimeConfig";
import {
  LEAD_IDENTITY_ID,
  setFactoryEnabled,
  startIdentitySession,
  updateIdentity,
  updateMandate,
} from "./factoryApi";
import { uploadFile } from "./filesApi";
import { getCliServerUrl } from "./host";
import {
  fetchSignedInUserId,
  getCurrentUserId,
  getIdentityStatus,
  resolveIdentity,
} from "./identity";
import { SANDBOX_HOST_CHOICE } from "./hostPreferences";
import { APPROVAL_SKIPPING_PERMISSION_MODES, canonicalNativeHarness } from "./nativeHarnessModes";
import { SMART_ROUTING_ARMS } from "./smartRoutingAvailability";
import { createProject, listProjects, type ProjectConfig } from "./projectsApi";
import { getSession, postEvent } from "./sessionsApi";
import type { MessageContentBlock } from "./blocks";

export interface HomeFactorySetupInput {
  title: string;
  prompt: string;
  config: ProjectConfig;
  leadOverrides?: Record<string, unknown>;
  files?: File[];
}

export type HomeFactorySetupStage =
  | "ready"
  | "creating-project"
  | "enabling-factory"
  | "configuring-lead"
  | "starting-lead"
  | "uploading-files"
  | "sending-prompt"
  | "delivery-unknown"
  | "complete"
  | "error";

export interface HomeFactorySetup {
  id: string;
  owner: string | null;
  server: string;
  title: string;
  prompt: string;
  config: ProjectConfig;
  leadOverrides?: Record<string, unknown>;
  projectName: string;
  projectId?: string;
  sessionId?: string;
  stage: HomeFactorySetupStage;
  error?: string;
  complete: boolean;
  fileCount: number;
  uploaded: MessageContentBlock[];
  createAttempted?: boolean;
  factoryEnabled?: boolean;
  leadConfigured?: boolean;
  delivery?: "sending" | "accepted" | "unknown";
  chat?: { tempConvId: string; pendingMsgTempId: string };
  requestCancelled?: boolean;
}

export interface HomeFactorySetupRunOptions {
  beforePost?: () => boolean;
}

const STORAGE_PREFIX = "omnigent.homeFactorySetup.v1:";
const flights = new Map<string, Promise<HomeFactorySetup>>();
const listeners = new Map<string, Set<(setup: HomeFactorySetup) => void>>();
const MARKER = "home_factory_setup_id";
const REQUEST_PAUSED_MESSAGE = "Setup paused. Your request is back in the composer.";
const PROJECT_ROLE_DEFAULT_KEYS = [
  "permission_mode",
  "cost_control",
  "mcp_services",
  "subagent_routing",
] as const;

function serverScope(): string {
  return `${import.meta.env.VITE_OMNIGENT_SERVER_URL || getCliServerUrl()}|${getApiBasePath()}`;
}

function storageKey(id: string): string {
  return `${STORAGE_PREFIX}${encodeURIComponent(serverScope())}:${encodeURIComponent(getCurrentUserId() ?? "local")}:${id}`;
}

function checkOwner(setup: HomeFactorySetup): void {
  if (
    setup.server !== serverScope() ||
    setup.owner !== getCurrentUserId() ||
    getIdentityStatus().kind !== "signedIn"
  ) {
    throw new Error("Sign in with the account that started this project to continue setup.");
  }
}

function save(setup: HomeFactorySetup, replaceChat = false): void {
  checkOwner(setup);
  const previous = getHomeFactorySetup(setup.id);
  if (!replaceChat) {
    const chat = previous?.chat;
    if (chat) setup.chat = chat;
  }
  if (previous?.requestCancelled) setup.requestCancelled = true;
  if (setup.requestCancelled && !setup.complete && !setup.delivery) {
    setup.stage = "error";
    setup.error = REQUEST_PAUSED_MESSAGE;
  }
  localStorage.setItem(storageKey(setup.id), JSON.stringify(setup));
  for (const listener of listeners.get(storageKey(setup.id)) ?? []) listener({ ...setup });
}

/** The saved setup for this account; reading it never starts a project or a session. */
export function getHomeFactorySetup(id: string): HomeFactorySetup | null {
  try {
    const setup = JSON.parse(
      localStorage.getItem(storageKey(id)) ?? "null",
    ) as HomeFactorySetup | null;
    if (
      !setup ||
      setup.id !== id ||
      setup.owner !== getCurrentUserId() ||
      setup.server !== serverScope()
    )
      return null;
    return setup;
  } catch {
    return null;
  }
}

/** Associate the saved request with its optimistic chat without starting or sending anything. */
export function attachHomeFactorySetupChat(
  id: string,
  chat: NonNullable<HomeFactorySetup["chat"]>,
): HomeFactorySetup {
  const setup = getHomeFactorySetup(id);
  if (!setup) throw new Error("This project setup is unavailable for the current account.");
  checkOwner(setup);
  setup.chat = { ...chat };
  save(setup, true);
  return setup;
}

/** Stop the held first request; a send already in flight keeps its uncertain delivery state. */
export function cancelHomeFactorySetupRequest(id: string): HomeFactorySetup {
  const setup = getHomeFactorySetup(id);
  if (!setup) throw new Error("This project setup is unavailable for the current account.");
  checkOwner(setup);
  if (setup.requestCancelled || setup.complete || setup.delivery === "accepted") return setup;
  setup.requestCancelled = true;
  const inFlight = setup.delivery === "sending" || setup.delivery === "unknown";
  setup.stage = inFlight ? "delivery-unknown" : "error";
  setup.error = inFlight
    ? "The first message was already being sent. Check the Lead chat before continuing; it will not be sent again automatically."
    : REQUEST_PAUSED_MESSAGE;
  save(setup);
  return setup;
}

/** Restore attachments while startup is pending; completed messages use their server file ids. */
export async function readHomeFactorySetupFiles(id: string): Promise<File[]> {
  const setup = getHomeFactorySetup(id);
  if (!setup) throw new Error("This project setup is unavailable for the current account.");
  checkOwner(setup);
  if (setup.fileCount === 0 || setup.complete) return [];
  const files = await storedFiles(storageKey(id));
  checkOwner(setup);
  if (files.length !== setup.fileCount) {
    throw new Error(
      "The saved attachments are unavailable. Open the Lead chat to attach them and continue with your saved prompt.",
    );
  }
  return files;
}

/** File bytes are kept outside localStorage so attachments survive a setup-page reload. */
async function storedFiles(id: string, files?: File[]): Promise<File[]> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("omnigent-home-factory-setup", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<File[]>((resolve, reject) => {
      const transaction = db.transaction("files", files ? "readwrite" : "readonly");
      const store = transaction.objectStore("files");
      const request = files ? store.put(files, id) : store.get(id);
      transaction.oncomplete = () => resolve(files ?? (request.result as File[] | undefined) ?? []);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

/** Checks the role-session contract before any project is created. */
export function validateHomeFactorySetup(input: HomeFactorySetupInput): void {
  if (!input.prompt.trim()) throw new Error("Describe what you want your project to do.");
  if (getCachedServerInfo()?.factory_available !== true) {
    throw new Error("Factory is unavailable in this workspace.");
  }
  if (input.config.host_type === "managed" || input.config.host_id === SANDBOX_HOST_CHOICE) {
    throw new Error(
      "Choose a connected host and working directory. Factory Lead startup does not support this sandbox configuration yet.",
    );
  }
  const issue = factoryRuntimeConfigIssue(input.config);
  if (issue) throw new Error(issue.message);
  const overrides = input.leadOverrides ?? {};
  const harness = canonicalNativeHarness(
    typeof overrides.harness === "string" ? overrides.harness : (input.config.harness ?? ""),
  );
  if (
    harness === AUTO_HARNESS_ID ||
    (overrides.cost_control === "on" && SMART_ROUTING_ARMS.some((arm) => arm === harness))
  ) {
    throw new Error(
      "Choose a specific harness and turn off Smart Routing to start this Factory Lead with the selected settings.",
    );
  }
  const mode = overrides.permission_mode;
  if (typeof mode === "string" && APPROVAL_SKIPPING_PERMISSION_MODES.has(mode)) {
    throw new Error(
      "Factory roles need an approval mode. Choose one that keeps approvals enabled.",
    );
  }
  if (overrides.terminal_launch_args || "factory" in input.config) {
    throw new Error("Choose the Lead's settings with the composer controls.");
  }
}

/** Save the request and attachment bytes before navigation or any remote mutation. */
export async function beginHomeFactorySetup(
  input: HomeFactorySetupInput,
): Promise<HomeFactorySetup> {
  validateHomeFactorySetup(input);
  await resolveIdentity();
  if (getIdentityStatus().kind !== "signedIn") {
    throw new Error("Sign in before creating a Factory project.");
  }
  const id = crypto.randomUUID();
  const title = input.title.trim() || "New project";
  const setup: HomeFactorySetup = {
    id,
    owner: getCurrentUserId(),
    server: serverScope(),
    title,
    prompt: input.prompt,
    config: structuredClone(input.config),
    ...(input.leadOverrides ? { leadOverrides: structuredClone(input.leadOverrides) } : {}),
    projectName: `${title.slice(0, 90)} ${id.slice(0, 8)}`,
    stage: "ready",
    complete: false,
    fileCount: input.files?.length ?? 0,
    uploaded: [],
  };
  if (input.files?.length) await storedFiles(storageKey(id), input.files);
  save(setup);
  return setup;
}

function sameContent(content: unknown, expected: MessageContentBlock[]): boolean {
  if (!Array.isArray(content)) return false;
  return expected.every((block) =>
    content.some((candidate: Record<string, unknown>) =>
      block.type === "input_text"
        ? (candidate.type === "input_text" || candidate.type === "output_text") &&
          candidate.text === block.text
        : "file_id" in block && candidate.file_id === block.file_id,
    ),
  );
}

function messageContent(setup: HomeFactorySetup): MessageContentBlock[] {
  return [{ type: "input_text", text: setup.prompt }, ...setup.uploaded];
}

async function reconcileDelivery(setup: HomeFactorySetup): Promise<void> {
  const session = await getSession(setup.sessionId!);
  const expected = messageContent(setup);
  const found =
    session.items.some((item) => {
      const data: unknown = "data" in item ? item.data : item;
      return (
        item.type === "message" &&
        typeof data === "object" &&
        data !== null &&
        "role" in data &&
        data.role === "user" &&
        "content" in data &&
        sameContent(data.content, expected)
      );
    }) || session.pendingInputs?.some((input) => sameContent(input.content, expected));
  if (found) {
    setup.delivery = "accepted";
    setup.stage = "complete";
    setup.complete = true;
    delete setup.error;
  } else {
    setup.delivery = "unknown";
    setup.stage = "delivery-unknown";
    setup.error =
      "The first message may already be on its way. Open the Lead chat to check, or check delivery again. It will not be sent twice automatically.";
  }
  save(setup);
}

async function runSetup(
  id: string,
  options: HomeFactorySetupRunOptions,
): Promise<HomeFactorySetup> {
  const setup = getHomeFactorySetup(id);
  if (!setup) throw new Error("This project setup is unavailable for the current account.");
  checkOwner(setup);
  if (setup.complete) return setup;
  if (setup.requestCancelled && !setup.delivery) return setup;
  const stage = (value: HomeFactorySetupStage) => {
    setup.stage = value;
    delete setup.error;
    save(setup);
  };
  try {
    if ((await fetchSignedInUserId()) !== setup.owner) {
      throw new Error("Sign in with the account that started this project to continue setup.");
    }
    const latest = getHomeFactorySetup(id);
    if (latest?.requestCancelled && !latest.delivery) return latest;
    if (setup.delivery === "sending" || setup.delivery === "unknown") {
      await reconcileDelivery(setup);
      return setup;
    }
    validateHomeFactorySetup(setup);
    if (!setup.projectId) {
      stage("creating-project");
      const recover = async () => {
        const matching = (await listProjects()).filter(
          (project) =>
            (project.config as ProjectConfig & { home_factory_setup_id?: string })?.[MARKER] ===
            setup.id,
        );
        if (matching.length > 1)
          throw new Error(
            "More than one project matches this setup. Open your projects to choose where to continue.",
          );
        return matching[0];
      };
      let project = setup.createAttempted ? await recover() : undefined;
      if (!project) {
        setup.createAttempted = true;
        save(setup);
        try {
          // Factory activation can start the Lead immediately, before its role overlay is saved.
          const roleDefaults = Object.fromEntries(
            PROJECT_ROLE_DEFAULT_KEYS.flatMap((key) =>
              setup.leadOverrides?.[key] === undefined ? [] : [[key, setup.leadOverrides[key]]],
            ),
          );
          const config: ProjectConfig & { home_factory_setup_id: string } = {
            ...setup.config,
            ...roleDefaults,
            [MARKER]: setup.id,
          };
          project = await createProject(setup.projectName, config, true);
        } catch (error) {
          project = await recover();
          if (!project) throw error;
        }
      }
      setup.projectId = project.id;
      setup.projectName = project.name;
      save(setup);
    }
    if (!setup.factoryEnabled) {
      stage("enabling-factory");
      const settings = await setFactoryEnabled(setup.projectId, true);
      if (!settings.enabled) throw new Error("Factory has not been enabled for this project yet.");
      setup.factoryEnabled = true;
      save(setup);
    }
    if (!setup.leadConfigured) {
      stage("configuring-lead");
      await updateMandate(
        setup.projectId,
        `${setup.title}\n\n${setup.prompt}\n\nCoordinate this project as Lead. Clarify the goal, propose a useful team, and create specialist roles when the work needs them. Follow the user's requested planning and approval steps before changing code.`,
      );
      if (setup.leadOverrides && Object.keys(setup.leadOverrides).length) {
        await updateIdentity(setup.projectId, LEAD_IDENTITY_ID, {
          session_overrides: setup.leadOverrides,
        });
      }
      setup.leadConfigured = true;
      save(setup);
    }
    if (!setup.sessionId) {
      stage("starting-lead");
      const started = await startIdentitySession(setup.projectId, LEAD_IDENTITY_ID);
      setup.sessionId = started.session_id;
      save(setup);
    }
    if (setup.uploaded.length < setup.fileCount) {
      stage("uploading-files");
      const files = await storedFiles(storageKey(id));
      if (files.length !== setup.fileCount)
        throw new Error(
          "The saved attachments are unavailable. Open the Lead chat to attach them and continue with your saved prompt.",
        );
      for (const file of files.slice(setup.uploaded.length)) {
        checkOwner(setup);
        // eslint-disable-next-line no-await-in-loop -- Persist each completed upload before starting the next.
        const uploaded = await uploadFile(setup.sessionId, file);
        setup.uploaded.push({
          type: file.type.startsWith("image/") ? "input_image" : "input_file",
          file_id: uploaded.id,
          filename: uploaded.filename,
        });
        save(setup);
      }
    }
    stage("sending-prompt");
    if (getHomeFactorySetup(id)?.requestCancelled || options.beforePost?.() === false) {
      return cancelHomeFactorySetupRequest(id);
    }
    setup.delivery = "sending";
    save(setup);
    if (getHomeFactorySetup(id)?.requestCancelled) {
      delete setup.delivery;
      setup.requestCancelled = true;
      save(setup);
      return setup;
    }
    const result = await postEvent(
      setup.sessionId,
      { type: "message", data: { role: "user", content: messageContent(setup) } },
      { retryRateLimited: false },
    );
    if (result.denied) {
      delete setup.delivery;
      throw new Error(result.reason || "The Lead could not accept this message.");
    }
    if (!result.queued || result.rejected) {
      setup.delivery = "unknown";
      setup.stage = "delivery-unknown";
      setup.error = result.reason || "Open the Lead chat to check its startup before continuing.";
      save(setup);
      return setup;
    }
    setup.delivery = "accepted";
    setup.complete = true;
    stage("complete");
    if (setup.fileCount) await storedFiles(storageKey(id), []).catch(() => undefined);
  } catch (error) {
    setup.error =
      error instanceof Error ? error.message : "Project setup could not finish. Try again.";
    setup.stage =
      setup.delivery === "sending" || setup.delivery === "unknown" ? "delivery-unknown" : "error";
    save(setup);
  }
  return setup;
}

/** Resume saved checkpoints; uncertain message delivery is checked without posting it again. */
export function runHomeFactorySetup(
  id: string,
  onChange?: (setup: HomeFactorySetup) => void,
  options: HomeFactorySetupRunOptions = {},
): Promise<HomeFactorySetup> {
  const key = storageKey(id);
  if (onChange) {
    const set = listeners.get(key) ?? new Set();
    set.add(onChange);
    listeners.set(key, set);
  }
  let pending = flights.get(key);
  if (!pending) {
    const run = () => runSetup(id, options);
    pending = (navigator.locks ? navigator.locks.request(key, run) : run()).finally(() =>
      flights.delete(key),
    );
    flights.set(key, pending);
  }
  return pending.finally(() => {
    if (onChange) listeners.get(key)?.delete(onChange);
    if (listeners.get(key)?.size === 0) listeners.delete(key);
  });
}
