import { defineConfig, defineDocs } from "fumadocs-mdx/config";
import websitePreviews from "./website-previews.ts";

export default defineConfig({ mdxOptions: { recmaPlugins: [websitePreviews] } });

// F1.1 foundation: declarative docs collection (dir content/docs).
// F2.2: second collection for component pages (dir content/components,
// 66 slugs — every COMPONENT_BY_SLUG entry except bare `breadcrumb`).
// The live loaders are the macro collections in src/lib/source.ts (official
// Vite pattern — no codegen import); this file reserves the config-API
// surface for global options and plugins.
export const docs = defineDocs({
  dir: "content/docs",
  docs: {
    postprocess: { includeProcessedMarkdown: { output: "function" } },
  },
});

export const components = defineDocs({
  dir: "content/components",
  docs: {
    postprocess: { includeProcessedMarkdown: { output: "function" } },
  },
});
