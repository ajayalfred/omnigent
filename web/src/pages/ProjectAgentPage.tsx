import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PixelOmni } from "@omnitar/pixel";
import { otto } from "@omnitar/pixel/avatars/otto";
import {
  ChevronRightIcon,
  FolderIcon,
  LayoutDashboardIcon,
  RefreshCwIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { FullSessionChat } from "@/components/chat/FullSessionChat";
import { ComposerAgentIcon } from "@/components/ComposerAgentIcon";
import { PageScroll } from "@/components/PageScroll";
import { RenderErrorBoundary } from "@/components/RenderErrorBoundary";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useIdentityReady, useViewerId } from "@/hooks/useViewerId";
import { useSession } from "@/hooks/useSession";
import { useServerInfo } from "@/lib/CapabilitiesContext";
import { getApiBasePath } from "@/lib/basePath";
import {
  canManageShares,
  factoryKeys,
  LEAD_IDENTITY_ID,
  listIdentities,
  startIdentitySession,
  writeErrorMessage,
  type ProjectIdentity,
} from "@/lib/factoryApi";
import { getOmnigentServerIdentity } from "@/lib/host";
import { getProject, projectByIdKey } from "@/lib/projectsApi";
import { Link, useParams } from "@/lib/routing";
import { FactoryAvatar } from "@/projectHome/FactoryAvatar";
import { projectHomePath } from "@/projectHome/projectHomeNavigation";
import { readFactorySettings } from "@/projectHome/useFactoryProject";

/** A role's existing conversation, kept in its project when the project is renamed. */
export function ProjectAgentPage() {
  const info = useServerInfo();
  const identityReady = useIdentityReady();
  const viewerId = useViewerId();
  const { projectId = "", identityId = "lead" } = useParams();
  if (info === "loading" || !identityReady)
    return <AgentPageStatus loading>Loading project…</AgentPageStatus>;
  if (!info.factory_available) return <AgentPageStatus>Factory is unavailable.</AgentPageStatus>;
  return (
    <ProjectAgentContent
      key={`${projectId}:${identityId}:${viewerId}`}
      projectId={projectId}
      identityId={identityId}
      viewerId={viewerId}
    />
  );
}

function ProjectAgentContent({
  projectId,
  identityId,
  viewerId,
}: {
  projectId: string;
  identityId: string;
  viewerId: string | null;
}) {
  const client = useQueryClient();
  const scope = JSON.stringify([getOmnigentServerIdentity(), getApiBasePath(), viewerId]);
  const project = useQuery({
    queryKey: [...projectByIdKey(projectId), "agent-page", scope],
    queryFn: ({ signal }) => getProject(projectId, signal),
    retry: false,
  });
  const settings = useQuery({
    queryKey: [...factoryKeys.settings(projectId), "agent-page", scope],
    queryFn: () => readFactorySettings(projectId),
    enabled: project.isSuccess,
    retry: false,
  });
  const identities = useQuery({
    queryKey: [...factoryKeys.identities(projectId), "agent-page", scope],
    queryFn: ({ signal }) => listIdentities(projectId, { signal }),
    enabled: project.isSuccess && settings.isSuccess && settings.data.enabled,
    retry: false,
  });
  const [teamOpen, setTeamOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const requestedIdentity = identityId === "lead" ? LEAD_IDENTITY_ID : identityId;
  const routeIdentity = useRef(requestedIdentity);
  routeIdentity.current = requestedIdentity;
  const startingRef = useRef(false);
  const members = identities.data?.data.filter((member) => member.retired === null) ?? [];
  const role = members.find((member) => member.id === requestedIdentity);

  const readError = project.error ?? settings.error ?? identities.error;
  if (readError)
    return (
      <AgentPageStatus
        retry={() => {
          if (project.isError) void project.refetch();
          else if (settings.isError) void settings.refetch();
          else void identities.refetch();
        }}
      >
        {writeErrorMessage(readError)}
      </AgentPageStatus>
    );
  if (!project.data || !settings.data)
    return <AgentPageStatus loading>Loading project…</AgentPageStatus>;
  if (!settings.data.enabled)
    return <AgentPageStatus>Factory is off for this project.</AgentPageStatus>;
  if (!identities.data) return <AgentPageStatus loading>Loading team…</AgentPageStatus>;
  if (!role) return <AgentPageStatus>This agent is unavailable in this project.</AgentPageStatus>;

  const board = projectHomePath(project.data.name, projectId);
  const sessionId = role.active_session_id;
  const canStart =
    !project.data.shared ||
    (role.is_lead &&
      identities.data.lead_session_controls === true &&
      canManageShares(settings.data.permission_level));

  async function start() {
    if (!role || !canStart || startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    setStartError(null);
    try {
      await startIdentitySession(projectId, role.id);
      await identities.refetch();
      void client.invalidateQueries({ queryKey: factoryKeys.identities(projectId) });
      void client.invalidateQueries({ queryKey: ["conversations"] });
      void client.invalidateQueries({ queryKey: ["project-sessions"] });
    } catch (error) {
      if (routeIdentity.current === role.id) setStartError(writeErrorMessage(error));
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  }

  return (
    <PageScroll
      extraTop="0"
      extraBottom="0"
      maxWidthClassName="max-w-none"
      className="overflow-hidden"
      contentClassName="flex h-full min-h-0 flex-col"
      data-testid="project-agent-page"
    >
      <header className="flex min-h-14 shrink-0 items-center gap-3 border-b px-4">
        <nav
          aria-label="Project breadcrumb"
          className="flex min-w-0 flex-1 items-center gap-2 text-ui"
        >
          <FolderIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <Link to={board} className="truncate text-muted-foreground hover:text-foreground">
            {project.data.name}
          </Link>
          <span aria-hidden className="text-muted-foreground">
            /
          </span>
          <h1 className="truncate font-medium">@{role.name}</h1>
          {role.is_lead && (
            <Badge variant="outline" className="shrink-0 text-xs font-normal">
              LEAD
            </Badge>
          )}
        </nav>
        <Button asChild variant="outline" size="sm">
          <Link to={board}>
            <LayoutDashboardIcon aria-hidden />
            Board
          </Link>
        </Button>
      </header>
      <div className="relative flex min-h-0 flex-1">
        <section
          aria-label={`${role.name} conversation`}
          className="relative flex min-h-0 min-w-0 flex-1 flex-col"
        >
          {sessionId ? (
            <RenderErrorBoundary name="chat" resetKey={sessionId}>
              <RoleConversation
                key={sessionId}
                sessionId={sessionId}
                projectId={projectId}
                role={role}
              />
            </RenderErrorBoundary>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
              <RolePortrait role={role} />
              <p className="text-ui text-muted-foreground">
                {role.name} does not have an active session.
              </p>
              {startError && (
                <p role="alert" className="max-w-lg text-sm text-destructive">
                  {startError}
                </p>
              )}
              {canStart && (
                <Button onClick={() => void start()} loading={starting}>
                  Start {role.name}
                </Button>
              )}
            </div>
          )}
        </section>
        {teamOpen && (
          <aside
            aria-label="Project team"
            className="absolute inset-y-0 right-12 z-20 flex w-64 max-w-[calc(100%-3rem)] flex-col border-l bg-background shadow-lg md:static md:shadow-none"
          >
            <header className="flex items-center gap-2 border-b p-3">
              <h2 className="flex-1 text-ui font-medium">Your agent team</h2>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close team"
                onClick={() => setTeamOpen(false)}
              >
                <XIcon />
              </Button>
            </header>
            <div className="min-h-0 flex-1 overflow-auto p-2">
              <ul className="space-y-1">
                {members.map((member) => (
                  <li key={member.id}>
                    <Link
                      to={`/projects/${encodeURIComponent(projectId)}/agents/${member.is_lead ? "lead" : encodeURIComponent(member.id)}`}
                      aria-current={member.id === role.id ? "page" : undefined}
                      className="flex items-center gap-2 rounded-md px-2 py-3 text-ui hover:bg-muted aria-[current=page]:bg-muted"
                    >
                      <FactoryAvatar name={member.name} colorKey={member.id} />
                      <span className="min-w-0 flex-1 truncate">{member.name}</span>
                      {member.is_lead && (
                        <Badge variant="outline" className="text-xs">
                          Lead
                        </Badge>
                      )}
                      <ChevronRightIcon
                        aria-hidden
                        className="size-4 shrink-0 text-muted-foreground"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex items-center gap-2 border-t p-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void identities.refetch()}
                disabled={identities.isFetching}
              >
                <RefreshCwIcon
                  aria-hidden
                  className={identities.isFetching ? "animate-spin" : undefined}
                />
                Refresh team
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link to={`${board}&tool=team`}>Manage</Link>
              </Button>
            </div>
          </aside>
        )}
        <nav
          aria-label="Project tools"
          className="flex w-12 shrink-0 flex-col items-center gap-3 border-l py-3"
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={teamOpen ? "secondary" : "ghost"}
                size="icon-sm"
                aria-label="Show team"
                aria-expanded={teamOpen}
                onClick={() => setTeamOpen((value) => !value)}
              >
                <UsersIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">Team ({members.length})</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button asChild variant="ghost" size="icon-sm">
                <Link to={`${board}&tool=files`} aria-label="Project files">
                  <FolderIcon />
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">Files</TooltipContent>
          </Tooltip>
        </nav>
      </div>
    </PageScroll>
  );
}

function RoleConversation({
  sessionId,
  projectId,
  role,
}: {
  sessionId: string;
  projectId: string;
  role: ProjectIdentity;
}) {
  const { session } = useSession(sessionId);
  const client = useQueryClient();
  const previousStatus = useRef<string | undefined>(undefined);
  const status = session?.status;
  useEffect(() => {
    if (status === undefined || status === previousStatus.current) return;
    previousStatus.current = status;
    if (status === "idle" || status === "waiting" || status === "failed") {
      void client.invalidateQueries({ queryKey: factoryKeys.identities(projectId) });
    }
  }, [status, client, projectId]);
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-4 z-10 flex justify-center"
      >
        <RolePortrait role={role} harness={session?.harness} agentName={session?.agentName} />
      </div>
      <FullSessionChat sessionId={sessionId} evenComposerPadding transcriptTopInset="5.5rem" />
    </>
  );
}

function RolePortrait({
  role,
  harness,
  agentName,
}: {
  role: ProjectIdentity;
  harness?: string | null;
  agentName?: string | null;
}) {
  return (
    <div className="relative shrink-0">
      {role.is_lead ? (
        <div className="rounded-xl border bg-background p-2">
          <PixelOmni avatar={otto} size={40} scene="default" background={false} decorative />
        </div>
      ) : (
        <FactoryAvatar name={role.name} colorKey={role.id} className="size-14" />
      )}
      {harness && (
        <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-background bg-muted">
          <ComposerAgentIcon agent={{ name: agentName ?? "", harness }} className="size-3" />
        </span>
      )}
    </div>
  );
}

function AgentPageStatus({
  children,
  loading = false,
  retry,
}: {
  children: ReactNode;
  loading?: boolean;
  retry?: () => void;
}) {
  return (
    <PageScroll>
      <div className="flex flex-col items-center gap-3 py-12 text-center text-ui text-muted-foreground">
        {loading && <Spinner aria-label="Loading project" />}
        <p role={loading ? "status" : "alert"}>{children}</p>
        {retry && (
          <Button variant="outline" onClick={retry}>
            Try again
          </Button>
        )}
        <Button asChild variant="ghost">
          <Link to="/">New session</Link>
        </Button>
      </div>
    </PageScroll>
  );
}
