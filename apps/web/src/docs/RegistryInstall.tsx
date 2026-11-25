import { useEffect, useState } from "react";
import { Snippet } from "./Snippet";

/** Documentation commands follow the origin that serves the current page. */
export function RegistryInstall({ item }: { item: string }) {
  const [origin, setOrigin] = useState("");
  useEffect(() => { setOrigin(window.location.origin); }, []);
  if (!origin) return <Snippet title="Install" variant="block" value="" language="bash" />;
  const url = `${origin}/r/${item}.json`;
  const sources = [
    { id: "npm", label: "npm", value: `npx shadcn@latest add ${url}`, language: "bash" },
    { id: "pnpm", label: "pnpm", value: `pnpm dlx shadcn@latest add ${url}`, language: "bash" },
    { id: "yarn", label: "yarn", value: `yarn dlx shadcn@latest add ${url}`, language: "bash" },
    { id: "bun", label: "bun", value: `bunx --bun shadcn@latest add ${url}`, language: "bash" },
  ];
  return <Snippet title="Install" variant="block" sources={sources} value={sources[0].value} language="bash" />;
}

RegistryInstall.displayName = "RegistryInstall";
