// Guards recovery across partial setup and lost message responses without creating duplicate work.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import type { Project, ProjectConfig } from "./projectsApi";
import type { MessageContentBlock } from "./blocks";

interface FakeProject extends Project {
  enabled?: boolean;
  mandate?: string;
  overrides?: Record<string, unknown>;
  sessionId?: string;
  startupConfig?: ProjectConfig;
}

function fakeServer() {
  const projects: FakeProject[] = [];
  const messages: MessageContentBlock[][] = [];
  let failEnable = false;
  let loseCreateReply = false;
  let renameAfterLostCreate: string | undefined;
  let loseSendReply = false;
  let revealMessage = true;
  const response = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

  vi.stubGlobal("fetch", async (url: string, options?: RequestInit) => {
    const path = new URL(url, "http://localhost").pathname;
    const method = options?.method ?? "GET";
    const body =
      options?.body && typeof options.body === "string"
        ? (JSON.parse(options.body) as Record<string, unknown>)
        : {};
    if (path === "/v1/me") return response({ user_id: "owner@example.com" });
    if (path === "/v1/info") return response({ factory_available: true });
    if (path === "/v1/projects" && method === "GET") return response({ data: projects });
    if (path === "/v1/projects" && method === "POST") {
      const project: FakeProject = {
        id: `project-${projects.length}`,
        name: body.name as string,
        config: body.config as ProjectConfig,
      };
      projects.push(project);
      if (loseCreateReply) {
        loseCreateReply = false;
        if (renameAfterLostCreate) project.name = renameAfterLostCreate;
        throw new TypeError("Connection closed after creating project");
      }
      return response(project);
    }
    const project = projects.find((item) => path.startsWith(`/v1/projects/${item.id}/`));
    if (project && path.endsWith("/factory") && method === "PUT") {
      if (failEnable) {
        failEnable = false;
        return response({ error: { message: "Factory setup interrupted" } }, 500);
      }
      project.enabled = true;
      project.startupConfig = structuredClone(project.config);
      project.sessionId ??= "lead-session";
      return response({ enabled: true });
    }
    if (project && path.endsWith("/factory/settings") && method === "PATCH") {
      project.mandate = body.mandate as string;
      return response({ enabled: true, mandate: project.mandate });
    }
    if (project && path.endsWith("/identities/orchestrator") && method === "PATCH") {
      project.overrides = body.session_overrides as Record<string, unknown>;
      return response({ id: "orchestrator", is_lead: true, session_overrides: project.overrides });
    }
    if (project && path.endsWith("/identities/orchestrator/session") && method === "POST") {
      project.sessionId ??= "lead-session";
      return response({
        session_id: project.sessionId,
        identity_id: "orchestrator",
        created: true,
      });
    }
    if (path === "/v1/sessions/lead-session/events" && method === "POST") {
      messages.push((body.data as { content: MessageContentBlock[] }).content);
      if (loseSendReply) {
        loseSendReply = false;
        throw new TypeError("Connection closed after accepting message");
      }
      return response({ queued: true, item_id: "first-message" });
    }
    if (path === "/v1/sessions/lead-session" && method === "GET") {
      return response({
        id: "lead-session",
        labels: {},
        status: "idle",
        items: [],
        pending_inputs: revealMessage
          ? messages.map((content) => ({ pending_id: "pending-first", content }))
          : [],
      });
    }
    throw new Error(`Unexpected boundary request: ${method} ${path}`);
  });
  return {
    projects,
    messages,
    failNextEnable: () => {
      failEnable = true;
    },
    loseNextCreateReply: (renameTo?: string) => {
      loseCreateReply = true;
      renameAfterLostCreate = renameTo;
    },
    loseNextSendReply: () => {
      loseSendReply = true;
    },
    hideAcceptedMessage: () => {
      revealMessage = false;
    },
  };
}

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  vi.stubGlobal("indexedDB", new IDBFactory());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function service() {
  await (await import("./capabilities")).resolveServerInfo();
  return import("./homeFactorySetup");
}

const input = {
  title: "Build a feature",
  prompt: "Build my dashboard. Plan before making changes.",
  config: {
    host_id: "host-a",
    workspace: "/work/dashboard",
    agent_id: "agent-a",
    harness: "codex-native",
    model: "model-a",
    effort: "high",
    use_worktree: true,
    base_branch: "main",
  },
  leadOverrides: {
    permission_mode: "ask-for-approval",
    cost_control: "off",
    mcp_services: ["github"],
  },
};

it("resumes an interrupted setup into one project and Lead with the captured settings and edited prompt", async () => {
  const remote = fakeServer();
  const setupApi = await service();
  const setup = await setupApi.beginHomeFactorySetup(input);
  const chat = { tempConvId: "temp-factory", pendingMsgTempId: "pending-factory" };
  setupApi.attachHomeFactorySetupChat(setup.id, chat);
  expect(await setupApi.readHomeFactorySetupFiles(setup.id)).toEqual([]);
  remote.failNextEnable();
  const first = await setupApi.runHomeFactorySetup(setup.id);
  expect(first.stage).toBe("error");
  expect(first.projectId).toBe(remote.projects[0]?.id);
  expect(remote.messages).toEqual([]);

  const [finished, joined] = await Promise.all([
    setupApi.runHomeFactorySetup(setup.id),
    setupApi.runHomeFactorySetup(setup.id),
  ]);
  expect(finished.complete && joined.complete).toBe(true);
  expect(remote.projects).toHaveLength(1);
  expect(remote.projects[0]).toMatchObject({
    config: input.config,
    overrides: input.leadOverrides,
    enabled: true,
    sessionId: "lead-session",
  });
  expect(remote.projects[0]?.startupConfig).toMatchObject({
    ...input.config,
    ...input.leadOverrides,
  });
  expect(remote.projects[0]?.mandate).toContain("Coordinate this project as Lead");
  expect(remote.messages).toEqual([[{ type: "input_text", text: input.prompt }]]);
  expect(setupApi.getHomeFactorySetup(setup.id)?.sessionId).toBe("lead-session");
  expect(setupApi.getHomeFactorySetup(setup.id)?.chat).toEqual(chat);
});

it("recovers a renamed project whose create response was lost using its setup marker", async () => {
  const remote = fakeServer();
  const setupApi = await service();
  const setup = await setupApi.beginHomeFactorySetup(input);
  remote.loseNextCreateReply("My dashboard");
  const finished = await setupApi.runHomeFactorySetup(setup.id);
  expect(finished.complete).toBe(true);
  expect(remote.projects).toHaveLength(1);
  expect(remote.projects[0]?.config).toMatchObject({ home_factory_setup_id: setup.id });
  expect(finished.projectName).toBe("My dashboard");
  expect(remote.messages).toHaveLength(1);
});

it("checks uncertain delivery after a reload and never resends the accepted first message", async () => {
  const remote = fakeServer();
  let setupApi = await service();
  const setup = await setupApi.beginHomeFactorySetup(input);
  remote.loseNextSendReply();
  remote.hideAcceptedMessage();
  expect((await setupApi.runHomeFactorySetup(setup.id)).stage).toBe("delivery-unknown");
  const cancelled = setupApi.cancelHomeFactorySetupRequest(setup.id);
  expect(cancelled.stage).toBe("delivery-unknown");
  expect(["sending", "unknown"]).toContain(cancelled.delivery);

  vi.resetModules();
  setupApi = await service();
  await (await import("./identity")).resolveIdentity();
  expect((await setupApi.runHomeFactorySetup(setup.id)).stage).toBe("delivery-unknown");
  expect(remote.projects).toHaveLength(1);
  expect(remote.messages).toEqual([[{ type: "input_text", text: input.prompt }]]);
});

it("keeps a stopped initial request unsent after startup checkpoints and a reload", async () => {
  const remote = fakeServer();
  let setupApi = await service();
  const setup = await setupApi.beginHomeFactorySetup(input);
  setupApi.attachHomeFactorySetupChat(setup.id, {
    tempConvId: "temp-stopped",
    pendingMsgTempId: "pending-stopped",
  });
  const paused = await setupApi.runHomeFactorySetup(setup.id, undefined, {
    beforePost: () => false,
  });
  expect(paused).toMatchObject({
    requestCancelled: true,
    complete: false,
    stage: "error",
    sessionId: "lead-session",
    prompt: input.prompt,
  });
  expect(paused.error).toContain("back in the composer");

  vi.resetModules();
  setupApi = await service();
  await (await import("./identity")).resolveIdentity();
  const restored = await setupApi.runHomeFactorySetup(setup.id);
  expect(restored.requestCancelled).toBe(true);
  expect(restored.chat?.tempConvId).toBe("temp-stopped");
  expect(remote.projects).toHaveLength(1);
  expect(remote.messages).toEqual([]);
});

it("recognizes a pending first message after its response was lost", async () => {
  const remote = fakeServer();
  const setupApi = await service();
  const setup = await setupApi.beginHomeFactorySetup(input);
  remote.loseNextSendReply();
  await setupApi.runHomeFactorySetup(setup.id);
  expect((await setupApi.runHomeFactorySetup(setup.id)).complete).toBe(true);
  expect(remote.messages).toHaveLength(1);
});

it.each([
  {
    label: "approval-skipping settings",
    config: input.config,
    leadOverrides: { permission_mode: "full-access" },
    guidance: "approvals enabled",
  },
  {
    label: "a managed sandbox",
    config: { host_type: "managed" as const },
    leadOverrides: {},
    guidance: "connected host",
  },
  {
    label: "a sandbox host sentinel",
    config: { host_id: "__sandbox__" },
    leadOverrides: {},
    guidance: "connected host",
  },
  {
    label: "automatic harness routing",
    config: { ...input.config, harness: "auto" },
    leadOverrides: {},
    guidance: "specific harness",
  },
  {
    label: "native model routing",
    config: input.config,
    leadOverrides: { cost_control: "on" },
    guidance: "Smart Routing",
  },
])("rejects $label before creating remote work", async ({ config, leadOverrides, guidance }) => {
  const remote = fakeServer();
  const setupApi = await service();
  await expect(setupApi.beginHomeFactorySetup({ ...input, config, leadOverrides })).rejects.toThrow(
    guidance,
  );
  expect(remote.projects).toEqual([]);
});

it("does not expose a saved setup under a different backend or API mount", async () => {
  fakeServer();
  const setupApi = await service();
  const setup = await setupApi.beginHomeFactorySetup(input);
  vi.stubEnv("VITE_OMNIGENT_SERVER_URL", "https://other.example.com");
  expect(setupApi.getHomeFactorySetup(setup.id)).toBeNull();
});
