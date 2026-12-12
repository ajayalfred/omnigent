// Guards Factory-off navigation, read-only role access and hiding a roster after access is revoked.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CapabilitiesProvider } from "@/lib/CapabilitiesContext";
import { FALLBACK_SERVER_INFO } from "@/lib/capabilities";
import { factoryKeys } from "@/lib/factoryApi";
import { ProjectAgentPage } from "./ProjectAgentPage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("opens the real project roster without starting sessions, then removes it after a refusal", async () => {
  let rosterAllowed = true;
  const serverSessions = new Map<string, unknown>();
  const project = { id: "project-one", name: "Feature delivery", shared: true };
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(String(input), "https://example.test").pathname;
    if (path === "/v1/me") return json({ user_id: "reader@example.test" });
    if (path === "/v1/projects/project-one") return json(project);
    if (path === "/v1/projects/project-one/factory")
      return json({
        enabled: true,
        permission_level: 1,
        mandate: "Build a feature",
        stages: { stages: [] },
      });
    if (path === "/v1/projects/project-one/identities") {
      if (!rosterAllowed)
        return json(
          { error: { message: "Project access was removed", code: "permission_denied" } },
          403,
        );
      return json({
        data: [
          {
            id: "orchestrator",
            name: "Delivery lead",
            is_lead: true,
            retired: null,
            active_session_id: null,
            agent_id: null,
            session_overrides: {},
          },
          {
            id: "designer",
            name: "Product designer",
            is_lead: false,
            retired: null,
            active_session_id: null,
            agent_id: null,
            session_overrides: {},
          },
        ],
        next_cursor: null,
        lead_session_controls: true,
      });
    }
    if (init?.method === "POST") serverSessions.set(path, init.body);
    throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${path}`);
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  function page(factoryAvailable: boolean) {
    return (
      <QueryClientProvider client={client}>
        <CapabilitiesProvider
          info={{ ...FALLBACK_SERVER_INFO, factory_available: factoryAvailable }}
        >
          <MemoryRouter initialEntries={["/projects/project-one/agents/lead"]}>
            <TooltipProvider>
              <Routes>
                <Route
                  path="/projects/:projectId/agents/:identityId"
                  element={<ProjectAgentPage />}
                />
              </Routes>
            </TooltipProvider>
          </MemoryRouter>
        </CapabilitiesProvider>
      </QueryClientProvider>
    );
  }
  const view = render(page(false));
  expect(await screen.findByText("Factory is unavailable.")).toBeInTheDocument();
  expect(client.getQueryCache().getAll()).toHaveLength(0);

  view.rerender(page(true));
  expect(await screen.findByRole("heading", { name: "@Delivery lead" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Feature delivery" })).toHaveAttribute(
    "href",
    "/projects/Feature%20delivery?projectId=project-one",
  );
  expect(screen.queryByRole("button", { name: "Start Delivery lead" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Show team" }));
  expect(screen.getByRole("link", { name: "Product designer" })).toHaveAttribute(
    "href",
    "/projects/project-one/agents/designer",
  );
  expect(serverSessions.size).toBe(0);

  rosterAllowed = false;
  await act(async () => {
    await client.invalidateQueries({ queryKey: factoryKeys.identities(project.id) });
  });
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("Project access was removed"),
  );
  expect(screen.queryByRole("heading", { name: "@Delivery lead" })).toBeNull();
  expect(screen.queryByRole("link", { name: "Product designer" })).toBeNull();
  expect(serverSessions.size).toBe(0);
  client.clear();
});
