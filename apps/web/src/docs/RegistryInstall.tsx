import { useEffect, useState } from "react";
import { copySnippetValue } from "@/components/ui/snippet-copy";
import { SITE_ORIGIN } from "../site";
import { trackComponent } from "../website/analytics";
import { Snippet } from "./Snippet";

/** Documentation commands follow the origin that serves the current page. */
export function RegistryInstall({ item }: { item: string }) {
  const [origin, setOrigin] = useState(SITE_ORIGIN);
  useEffect(() => { setOrigin(window.location.origin); }, []);
  const url = `${origin}/r/${item}.json`;
  const sources = [
    { id: "npm", label: "npm", value: `npx shadcn@latest add ${url}`, language: "bash" },
    { id: "pnpm", label: "pnpm", value: `pnpm dlx shadcn@latest add ${url}`, language: "bash" },
    { id: "yarn", label: "yarn", value: `yarn dlx shadcn@latest add ${url}`, language: "bash" },
    { id: "bun", label: "bun", value: `bunx --bun shadcn@latest add ${url}`, language: "bash" },
  ];
  return <Snippet title="Install" variant="block" sources={sources} value={sources[0].value} language="bash" onCopy={async value => {
    await copySnippetValue(value);
    trackComponent({ event: "copy_install_command", component_slug: item });
  }} />;
}

RegistryInstall.displayName = "RegistryInstall";
