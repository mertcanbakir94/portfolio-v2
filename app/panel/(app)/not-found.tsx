"use client";

import { faFileCircleQuestion } from "@fortawesome/free-solid-svg-icons";
import { PageBody } from "@/components/panel/shell/page-header";
import { usePanel } from "@/components/panel/shell/panel-context";
import { ButtonLink } from "@/components/panel/ui/button";
import { EmptyState } from "@/components/panel/ui/display";

/** A project or page that does not exist (deleted, or a mistyped address), inside the panel shell. */
export default function PanelNotFound() {
  const { t } = usePanel();
  return (
    <PageBody className="flex min-h-[60dvh] items-center justify-center">
      <div className="w-full max-w-xl">
        <h1 className="sr-only">{t.states.notFoundTitle}</h1>
        <EmptyState
          icon={faFileCircleQuestion}
          title={t.states.notFoundTitle}
          text={t.errors.notFound}
          action={
            <ButtonLink href="/" variant="primary">
              {t.states.backHome}
            </ButtonLink>
          }
        />
      </div>
    </PageBody>
  );
}
