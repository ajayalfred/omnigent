// Guards immediate canonical-chat handoff while the sole first-message POST is still pending.
import { StrictMode } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { CapabilitiesProvider } from "@/lib/CapabilitiesContext";
import { FALLBACK_SERVER_INFO, resolveServerInfo } from "@/lib/capabilities";
import { attachHomeFactorySetupChat, beginHomeFactorySetup } from "@/lib/homeFactorySetup";
import { beginLocalConversation, initChatStore, useChatStore } from "@/store/chatStore";
import { conversationRegistry } from "@/store/conversationRegistry";
import { HomeFactoryChatSetup } from "./HomeFactoryChatSetup";

afterEach(() => {
  cleanup();
  conversationRegistry.clear();
  vi.unstubAllGlobals();
});

it("shows and binds the same chat before message acceptance, without posting through hydration", async () => {
  localStorage.clear();
  sessionStorage.clear();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  initChatStore(client);
  const messages: unknown[] = [];
  let releaseSend!: () => void;
  const sendReply = new Promise<void>((resolve) => {
    releaseSend = resolve;
  });
  let streamOpened = false;
  const streams: ReadableStreamDefaultController<Uint8Array>[] = [];
  const json = (body: unknown) =>
    new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, options?: RequestInit) => {
    const path = new URL(String(input), "https://example.test").pathname;
    const method = options?.method ?? "GET";
    const body = typeof options?.body === "string" ? JSON.parse(options.body) : {};
    if (path === "/v1/info") return json({ factory_available: true });
    if (path === "/v1/me") return json({ user_id: "owner@example.test" });
    if (path === "/v1/projects")
      return method === "POST"
        ? json({ id: "project-one", name: body.name, config: body.config })
        : json({ data: [] });
    if (path.endsWith("/factory")) return json({ enabled: true });
    if (path.endsWith("/factory/settings")) return json({ enabled: true });
    if (path.endsWith("/identities/orchestrator/session"))
      return json({ identity_id: "orchestrator", session_id: "lead-session", created: true });
    if (path === "/v1/sessions/lead-session/events") {
      messages.push(body);
      await sendReply;
      return json({ queued: true, item_id: "first-input" });
    }
    if (path === "/v1/sessions/lead-session/stream") {
      streamOpened = true;
      return new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            streams.push(controller);
            options?.signal?.addEventListener(
              "abort",
              () => {
                try {
                  controller.close();
                } catch {
                  // Aborting can race with the stream's existing close.
                }
              },
              { once: true },
            );
          },
        }),
        { headers: { "Content-Type": "text/event-stream" } },
      );
    }
    if (path === "/v1/sessions/lead-session/items") return json({ data: [], has_more: false });
    if (path === "/v1/sessions/lead-session")
      return json({
        id: "lead-session",
        agent_id: "agent-a",
        agent_name: "Research agent",
        status: "idle",
        labels: {},
        harness: "claude-sdk",
        items: [],
        pending_inputs: [],
        permission_level: 4,
      });
    throw new Error(`Unexpected boundary request: ${method} ${path}`);
  });
  await resolveServerInfo();
  const prompt = "Research my launch. Make a plan before making changes.";
  const setup = await beginHomeFactorySetup({
    title: "Research launch",
    prompt,
    config: {
      host_id: "host-a",
      workspace: "/work/project",
      agent_id: "agent-a",
      harness: "claude-sdk",
    },
  });
  const chat = beginLocalConversation(prompt, [])!;
  attachHomeFactorySetupChat(setup.id, chat);
  function CanonicalThread() {
    const location = useLocation();
    const pending = useChatStore((state) => state.pendingUserMessages);
    return (
      <>
        <HomeFactoryChatSetup />
        <output aria-label="Chat route">
          {location.pathname}
          {location.search}
        </output>
        <output aria-label="Chat prompt">
          {pending
            .flatMap((message) =>
              message.content.flatMap((block) => (block.type === "input_text" ? [block.text] : [])),
            )
            .join("\n")}
        </output>
      </>
    );
  }
  render(
    <StrictMode>
      <QueryClientProvider client={client}>
        <CapabilitiesProvider info={{ ...FALLBACK_SERVER_INFO, factory_available: true }}>
          <MemoryRouter
            initialEntries={[`/c/${chat.tempConvId}?factorySetup=${setup.id}&keep=yes`]}
          >
            <Routes>
              <Route path="/c/:conversationId" element={<CanonicalThread />} />
            </Routes>
          </MemoryRouter>
        </CapabilitiesProvider>
      </QueryClientProvider>
    </StrictMode>,
  );
  expect(screen.getByLabelText("Chat prompt")).toHaveTextContent(prompt);
  await waitFor(() =>
    expect(screen.getByLabelText("Chat route")).toHaveTextContent(
      `/c/lead-session?factorySetup=${setup.id}&keep=yes`,
    ),
  );
  await waitFor(() => expect(streamOpened).toBe(true));
  expect(screen.getByLabelText("Chat prompt")).toHaveTextContent(prompt);
  expect(messages).toEqual([
    { type: "message", data: { role: "user", content: [{ type: "input_text", text: prompt }] } },
  ]);
  expect(screen.queryByText("Setting up your Agent Factory")).toBeNull();
  expect(conversationRegistry.peek(chat.tempConvId)).toBeUndefined();
  await act(async () => {
    releaseSend();
  });
  await waitFor(() =>
    expect(screen.getByLabelText("Chat route")).toHaveTextContent("/c/lead-session?keep=yes"),
  );
  expect(useChatStore.getState().startupPending).toBe(false);
  for (const stream of streams) {
    try {
      stream.close();
    } catch {
      // Cleanup may run after the abort handler has closed this stream.
    }
  }
  client.clear();
});
