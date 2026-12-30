"use client";

import { useEffect } from "react";
import { faRotateRight, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { PageBody } from "@/components/panel/shell/page-header";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button, ButtonLink } from "@/components/panel/ui/button";
import { EmptyState } from "@/components/panel/ui/display";

interface PanelErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * A page of the panel threw while rendering. The shell (menu, search, publish) stays;
 * only the page area shows this. The digest matches the server log entry; the message
 * itself is not shown because it may carry internal details.
 */
export default function PanelError({ error, reset }: PanelErrorProps) {
  const { t } = usePanel();

  useEffect(() => {
    console.error("[panel] page error", error.digest ?? "", error);
  }, [error]);

  return (
    <PageBody className="flex min-h-[60dvh] items-center justify-center">
      <EmptyState
        icon={faTriangleExclamation}
        title={t.states.errorTitle}
        text={error.digest ? `${t.states.errorText} ${t.states.errorCode}: ${error.digest}` : t.states.errorText}
        className="w-full max-w-xl"
        action={
          <>
            <ButtonLink href="/">{t.states.backHome}</ButtonLink>
            <Button variant="primary" icon={faRotateRight} onClick={reset}>
              {t.states.retry}
            </Button>
          </>
        }
      />
    </PageBody>
  );
}
