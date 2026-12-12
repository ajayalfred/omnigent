import { useEffect, useRef, useState } from "react";
import { restoreHomeFactoryChatDraft } from "@/components/chat/HomeFactoryChatSetup";
import { useIdentityReady, useViewerId } from "@/hooks/useViewerId";
import { useServerInfo } from "@/lib/CapabilitiesContext";
import { getHomeFactorySetup } from "@/lib/homeFactorySetup";
import { useNavigate, useParams } from "@/lib/routing";
import { newTempConversation } from "@/lib/tempConversationId";

/** Old setup links open the same canonical conversation as a fresh submission. */
export function ProjectSetupPage() {
  const { setupId = "" } = useParams();
  const info = useServerInfo();
  const ready = useIdentityReady();
  const viewerId = useViewerId();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const route = useRef(setupId);
  route.current = setupId;
  useEffect(() => {
    if (!ready || info === "loading" || !info.factory_available) return;
    let active = true;
    const originalUrl = window.location.href;
    const viewing = () =>
      active && route.current === setupId && window.location.href === originalUrl;
    const setup = getHomeFactorySetup(setupId);
    if (!setup) {
      setError("This project request is unavailable for the current account.");
      return;
    }
    if (setup.sessionId) {
      void navigate(`/c/${setup.sessionId}?factorySetup=${encodeURIComponent(setupId)}`, {
        replace: true,
      });
      return;
    }
    const temporaryId = setup.chat?.tempConvId ?? newTempConversation().id;
    void restoreHomeFactoryChatDraft(setupId, temporaryId, viewing)
      .then((restored) => {
        if (restored && viewing())
          void navigate(`/c/${temporaryId}?factorySetup=${encodeURIComponent(setupId)}`, {
            replace: true,
          });
      })
      .catch((failure: unknown) => {
        if (viewing())
          setError(
            failure instanceof Error ? failure.message : "Could not restore this project request.",
          );
      });
    return () => {
      active = false;
    };
  }, [setupId, info, ready, viewerId, navigate]);
  return error ? (
    <p role="alert" className="px-4 py-2 text-sm text-muted-foreground">
      {error}
    </p>
  ) : null;
}
