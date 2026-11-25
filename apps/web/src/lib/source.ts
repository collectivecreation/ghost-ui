import { defineDocs } from "fumadocs-mdx/macro";
import { loader } from "fumadocs-core/source";
import { pageSchema } from "fumadocs-core/source/schema";
import { z } from "zod";
export { DOCS_SITE_ORIGIN, GITHUB_DEFAULT_BRANCH, GITHUB_REPOSITORY, sourceMetadata } from "../docs/source";
export type { SourceMetadata } from "../docs/source";

// F1.1 foundation only: docs collection + loader wiring. No route reads
// `source` yet; MDX bodies migrate in a later phase. Macro API (official
// Vite pattern): the bundler compiles this into content imports, so there
// is no generated `.source` import to resolve.
const docs = defineDocs({
  dir: "content/docs",
  docs: {
    async: true,
    postprocess: { includeProcessedMarkdown: { output: "function" } },
    schema: pageSchema.extend({
      crumb: z.string(),
      lede: z.string(),
    }),
  },
});

export const source = loader({
  baseUrl: "/docs",
  source: docs.toFumadocsSource(),
});

// F2.2: component pages (dir content/components, 64 slugs — every
// COMPONENT_BY_SLUG entry except bare `breadcrumb`). Same frontmatter
// contract (crumb + lede); the route validates the slug against the
// inventory first, then getPage, else notFound.
const componentDocs = defineDocs({
  dir: "content/components",
  docs: {
    async: true,
    postprocess: { includeProcessedMarkdown: { output: "function" } },
    schema: pageSchema.extend({
      crumb: z.string(),
      lede: z.string(),
    }),
  },
});

export const componentSource = loader({
  baseUrl: "/components",
  source: componentDocs.toFumadocsSource(),
});
