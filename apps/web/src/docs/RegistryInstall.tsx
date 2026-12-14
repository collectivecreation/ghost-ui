import { useEffect, useState } from "react";
import { copySnippetValue } from "@/components/ui/snippet-copy";
import { SITE_ORIGIN } from "../site";
import { trackComponent } from "../website/analytics";
import { installSources } from "./install-sources";
import { Snippet } from "./Snippet";

/** Registry commands follow the origin that serves the current page. */
export function RegistryInstall({ item }: { item?: string }) {
  const [origin, setOrigin] = useState(SITE_ORIGIN);
  const [source, setSource] = useState("ai-prompt");
  useEffect(() => { setOrigin(window.location.origin); }, []);
  const sources = installSources(origin, item);
  return <Snippet title={item ? "Install" : "Install Ghost UI"} variant="block" sources={sources} value={sources[0].value}
    activeSource={source} onSourceChange={setSource} contentType={source === "ai-prompt" ? "text" : "code"}
    onCopy={async value => {
      await copySnippetValue(value);
      if (item && source !== "ai-prompt") trackComponent({ event: "copy_install_command", component_slug: item });
    }} />;
}

RegistryInstall.displayName = "RegistryInstall";
