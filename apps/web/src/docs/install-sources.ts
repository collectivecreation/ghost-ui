import { componentPath } from "../lib/catalog-paths.ts";

const npmPackage = "@collectivecreation/ghost-ui";

export function installSources(origin: string, item?: string) {
  const registry = item ? `${origin}/r/${item}.json` : null;
  const docs = item === "ghost-typeset" ? "/docs/typeset" : item ? componentPath(item) : "/docs/installation";
  const prompt = [
    item ? `Use Ghost UI's ${item} in my existing app.` : "Set up Ghost UI in my existing React app and render a working Button.",
    `Read ${origin}${docs} and ${origin}/docs/installation. If the component’s role in my app is unclear, ask which screen or interaction it should support.`,
    "Inspect the app’s package manager, React version, styles, and existing Ghost UI imports or copied shadcn components. Reuse the setup that is already there. Preserve the app’s layout, data flow, and existing edits.",
    registry
      ? `For editable source in a shadcn project, use its package manager to run shadcn add with ${registry}. If the app uses the Ghost UI npm package, verify the component’s exported import path and use that. Ask before overwriting a file or changing the project setup.`
      : `For a new package setup, install ${npmPackage} with the app’s package manager and add the documented stylesheets once. Tell me if the project needs a React upgrade before making one.`,
    "Build the smallest working version using the documented API. Run the project’s checks and verify the changed screen with keyboard and at a narrow width. Tell me what changed and how to try it.",
  ].join("\n\n");
  const command = (id: string, value: string) => ({ id, label: id, value, language: "bash" });
  return [
    { id: "ai-prompt", label: "AI Prompt", value: prompt, language: "text", copyLabel: "Copy AI prompt", copiedLabel: "AI prompt copied" },
    command("npm", registry ? `npx shadcn@latest add ${registry}` : `npm install ${npmPackage}`),
    command("pnpm", registry ? `pnpm dlx shadcn@latest add ${registry}` : `pnpm add ${npmPackage}`),
    command("bun", registry ? `bunx --bun shadcn@latest add ${registry}` : `bun add ${npmPackage}`),
    command("yarn", registry ? `yarn dlx shadcn@latest add ${registry}` : `yarn add ${npmPackage} @base-ui/react@1.8.0 @tanstack/react-table@^9.2.8`),
  ];
}
