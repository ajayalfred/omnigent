import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useIdentityReady, useViewerId } from "@/hooks/useViewerId";
import { useServerInfo } from "@/lib/CapabilitiesContext";
import {
  attachHomeFactorySetupChat,
  cancelHomeFactorySetupRequest,
  getHomeFactorySetup,
  readHomeFactorySetupFiles,
  runHomeFactorySetup,
  type HomeFactorySetup,
} from "@/lib/homeFactorySetup";
import { useLocation, useNavigate, useParams } from "@/lib/routing";
import { promoteSessionDraft } from "@/lib/sessionDrafts";
import { newSessionLocation } from "@/lib/newSessionHandoff";
import {
  beginLocalConversation,
  hydrateLocalConversation,
  isTempConvId,
  markLocalConversationInputAccepted,
  useChatStore,
} from "@/store/chatStore";
import { conversationRegistry } from "@/store/conversationRegistry";

/** Restore only this account's saved startup bubble before binding its canonical chat. */
export async function restoreHomeFactoryChatDraft(
  setupId: string,
  conversationId: string,
  isStillViewing: () => boolean = () => true,
): Promise<boolean> {
  const setup = getHomeFactorySetup(setupId);
  if (!setup || !isTempConvId(conversationId)) return false;
  if (setup.chat && setup.chat.tempConvId !== conversationId) return false;
  if (conversationRegistry.peek(conversationId)) return true;
  const files = await readHomeFactorySetupFiles(setupId);
  const current = getHomeFactorySetup(setupId);
  if (!current || !isStillViewing()) return false;
  if (conversationRegistry.peek(conversationId)) return true;
  const chat = beginLocalConversation(
    current.prompt,
    files,
    { id: conversationId, token: conversationId.slice("temp:".length) },
    { id: current.projectId ?? null, name: current.projectName },
    {
      modelOverride: current.config.model ?? null,
      reasoningEffort: current.config.effort,
      harness: current.config.harness,
      boundAgentId: current.config.agent_id,
      hostId: current.config.host_id,
    },
  );
  if (!chat) throw new Error("The chat is not ready yet. Try again.");
  attachHomeFactorySetupChat(setupId, chat);
  if (current.requestCancelled) useChatStore.getState().stop();
  return true;
}

function stoppedInitialRequest(setup: HomeFactorySetup): boolean {
  if (!setup.chat) return false;
  for (const id of [setup.sessionId, setup.chat.tempConvId]) {
    if (!id) continue;
    const state = conversationRegistry.peek(id)?.getState();
    if (
      state?.failedSendDraft?.conversationId === id &&
      !state.pendingUserMessages.some(
        (message) => message.tempId === setup.chat!.pendingMsgTempId && message.initialDraft,
      )
    )
      return true;
  }
  return false;
}

/** Runs project setup behind the ordinary chat; only real failures add inline controls. */
export function HomeFactoryChatSetup() {
  const info = useServerInfo();
  const ready = useIdentityReady();
  const viewerId = useViewerId();
  const { conversationId } = useParams<{ conversationId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const setupId = new URLSearchParams(location.search).get("factorySetup");
  const [setup, setSetup] = useState<HomeFactorySetup | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [running, setRunning] = useState(false);
  const currentRoute = useRef({ conversationId, setupId, search: location.search });
  currentRoute.current = { conversationId, setupId, search: location.search };
  useEffect(() => {
    if (!ready || info === "loading" || !info.factory_available || !setupId || !conversationId)
      return;
    const saved = getHomeFactorySetup(setupId);
    if (!saved || (conversationId !== saved.chat?.tempConvId && conversationId !== saved.sessionId))
      return;
    let active = true;
    const initialBrowserUrl = window.location.href;
    const viewing = () =>
      active &&
      currentRoute.current.setupId === setupId &&
      currentRoute.current.conversationId === conversationId &&
      window.location.href === initialBrowserUrl;
    const navigateTo = (sessionId: string, complete: boolean) => {
      if (!viewing()) return;
      const search = new URLSearchParams(currentRoute.current.search);
      if (complete) search.delete("factorySetup");
      else search.set("factorySetup", setupId);
      void navigate(
        { pathname: `/c/${sessionId}`, search: search.size ? `?${search}` : "" },
        { replace: true },
      );
    };
    const apply = (next: HomeFactorySetup) => {
      if (!getHomeFactorySetup(setupId)) return;
      if (active) setSetup(next);
      const chat = next.chat;
      if (!next.sessionId) return;
      if (!chat) {
        if (next.complete) navigateTo(next.sessionId, true);
        return;
      }
      if (conversationRegistry.peek(chat.tempConvId)) {
        promoteSessionDraft(chat.tempConvId, next.sessionId);
        hydrateLocalConversation(
          chat.tempConvId,
          next.sessionId,
          next.config.agent_id ?? "",
          next.prompt,
          undefined,
          chat.pendingMsgTempId,
          null,
          () => navigateTo(next.sessionId!, false),
          viewing,
          { id: next.projectId ?? null, name: next.projectName },
          "external",
        );
        void client.invalidateQueries({ queryKey: ["projects"] });
        void client.invalidateQueries({ queryKey: ["project-sessions"] });
      }
      if (next.delivery === "sending" || next.delivery === "unknown") {
        conversationRegistry.peek(next.sessionId)?.setState((state) => ({
          pendingUserMessages: state.pendingUserMessages.map((message) =>
            message.tempId === chat.pendingMsgTempId
              ? {
                  ...message,
                  initialDraft: undefined,
                  content: [{ type: "input_text", text: next.prompt }, ...next.uploaded],
                }
              : message,
          ),
        }));
      }
      if (next.delivery === "accepted")
        markLocalConversationInputAccepted(next.sessionId, chat.pendingMsgTempId, false);
      if (next.complete) navigateTo(next.sessionId, true);
      else if (conversationId === chat.tempConvId && !conversationRegistry.peek(chat.tempConvId))
        navigateTo(next.sessionId, false);
    };
    const unsubscribe = useChatStore.subscribe(() => {
      const latest = getHomeFactorySetup(setupId);
      if (latest && !latest.requestCancelled && stoppedInitialRequest(latest)) {
        const cancelled = cancelHomeFactorySetupRequest(setupId);
        if (active) setSetup(cancelled);
      }
    });
    setRunning(true);
    setFailure(null);
    setSetup(saved);
    void (async () => {
      if (isTempConvId(conversationId) && !conversationRegistry.peek(conversationId))
        await restoreHomeFactoryChatDraft(setupId, conversationId, viewing);
      const current = getHomeFactorySetup(setupId);
      if (!current) return;
      apply(current);
      const result = await runHomeFactorySetup(setupId, apply, {
        beforePost: () => {
          const latest = getHomeFactorySetup(setupId);
          return latest !== null && !stoppedInitialRequest(latest);
        },
      });
      apply(result);
    })()
      .catch((error: unknown) => {
        if (active)
          setFailure(
            error instanceof Error ? error.message : "Could not continue this project request.",
          );
      })
      .finally(() => {
        if (active) setRunning(false);
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [setupId, conversationId, ready, viewerId, info, attempt, navigate, client]);
  const problem = failure ?? setup?.error;
  const currentSetup = setupId ? getHomeFactorySetup(setupId) : null;
  if (
    !setupId ||
    !problem ||
    !currentSetup ||
    (conversationId !== currentSetup.chat?.tempConvId && conversationId !== currentSetup.sessionId)
  )
    return null;
  return (
    <div
      role="alert"
      className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-2 px-4 py-2 text-sm text-muted-foreground"
    >
      <span>{problem}</span>
      {!running && !setup?.requestCancelled && (
        <Button variant="outline" size="sm" onClick={() => setAttempt((value) => value + 1)}>
          {setup?.stage === "delivery-unknown" ? "Check delivery" : "Retry"}
        </Button>
      )}
      {setup?.requestCancelled && !setup.sessionId && (
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            const requestId = setup.id;
            const originalUrl = window.location.href;
            try {
              const files = await readHomeFactorySetupFiles(requestId);
              if (
                currentRoute.current.setupId !== requestId ||
                window.location.href !== originalUrl ||
                !getHomeFactorySetup(requestId)
              )
                return;
              void navigate(newSessionLocation(setup.prompt, files));
            } catch (error) {
              setFailure(error instanceof Error ? error.message : "Could not restore your draft.");
            }
          }}
        >
          Continue drafting
        </Button>
      )}
    </div>
  );
}
