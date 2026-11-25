import { useEffect, useState } from "react";
import { CopyPageActions, type CopyPageActionsProps } from "../docs/CopyPageActions";
import type { PageActionsProps } from "../docs/PageActions";
import { Tooltip } from "@/components/ui/tooltip";
import { SITE_ORIGIN } from "../site";

export function PageCopy({
  actions,
  compact = false,
  size,
  searchMenu,
}: {
  actions: PageActionsProps;
  compact?: boolean;
  size?: "sm";
  searchMenu?: CopyPageActionsProps["searchMenu"];
}) {
  const [origin, setOrigin] = useState(SITE_ORIGIN);
  useEffect(() => setOrigin(window.location.origin), []);
  const absolute = (value: string) =>
    origin && value ? new URL(value, origin).href : value;
  return (
    <Tooltip.Provider>
      <CopyPageActions
        markdown={actions.markdown}
        pageUrl={absolute(actions.pageUrl)}
        markdownUrl={absolute(actions.markdownUrl)}
        title={actions.title}
        githubUrl={actions.source?.githubUrl}
        baseUIUrl={actions.source?.baseUI}
        disabled={actions.disabled}
        compact={compact}
        size={size}
        searchMenu={searchMenu}
        previous={actions.previous}
        next={actions.next}
      />
    </Tooltip.Provider>
  );
}
