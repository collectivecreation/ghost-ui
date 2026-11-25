import { defineConfig } from "vite";
import { devRegistry } from "./dev-registry";
import { appFontFaces } from "./font-faces";
import { fumadocsMdx } from "fumadocs-mdx/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import viteTsConfigPaths from "vite-tsconfig-paths";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import { resolve } from "node:path";
import { cloudflare } from "@cloudflare/vite-plugin";
import { COMPONENT_BY_SLUG, DOCS } from "./src/inventory";

// Isolated P1a production shell. Root is this directory so file-based
// routing, codegen, and build output stay under apps/web. Shared Ghost
// library source is imported by relative path; server.fs.allow covers the
// repo root for those reads. Reuses installed dependency versions.
const root = fileURLToPath(new URL(".", import.meta.url));
// MDX macros import demos after Vite's normal HTML/route crawl. Scan their
// actual source up front so SSR does not repeatedly reload while discovering
// another component's dependencies during the first document request.
const dependencyEntries = ["src/routes/**/*.{ts,tsx}", "src/demos/**/*.{ts,tsx}"];

export default defineConfig({
  root,
  // Start's prerender adapter resolves relative output paths from process.cwd().
  build: { outDir: resolve(root, "dist") },
  // Component registry CSS can import its own tokens. Register its font faces
  // once in the app's global sheet so FontFaceSet does not match unused copies.
  css: { postcss: { plugins: [appFontFaces(resolve(root, "src/web.css"))] } },
  resolve: {
    // The app imports shared components from the repository root. Dedupe the
    // renderer packages so those files use the same React instance as the
    // TanStack Start app during SSR and hydration.
    dedupe: ["react", "react-dom"],
    alias: {
      "@web": fileURLToPath(new URL("./src", import.meta.url)),
      "@": fileURLToPath(new URL("../../src", import.meta.url)),
    },
  },
  // Cloudflare's SSR environment must bundle React with its renderer. If
  // React is externalized while react-dom/server is optimized, the renderer
  // observes a different ReactSharedInternals object and every hook fails.
  ssr: {
    noExternal: ["react", "react-dom"],
  },
  environments: {
    ssr: {
      optimizeDeps: {
        entries: dependencyEntries,
        include: [
          "fumadocs-mdx/runtime/macro",
          "react",
          "react/jsx-runtime",
          "react/jsx-dev-runtime",
          "react-dom",
          "react-dom/server",
        ],
      },
    },
  },
  // Pre-bundle the MDX macro at startup. Loading it on the first document
  // request triggers an SSR graph reload; Cloudflare can then pair the old
  // renderer with the new React module and report invalid hooks.
  optimizeDeps: {
    entries: dependencyEntries,
    include: [
      "fumadocs-mdx/runtime/macro",
      "react",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "react-dom",
      "react-dom/server",
    ],
  },
  plugins: [
    // F1.1: fumadocsMdx stays before tanstackStart (wrong order breaks the
    // MDX transform). Full order: fumadocsMdx → cloudflare → tanstackStart.
    devRegistry(root),
    // Token-bridge compiler: compiles @theme/utilities in web.css only.
    // No preflight is imported, so no reset enters the output.
    tailwindcss(),
    fumadocsMdx(),
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    viteTsConfigPaths({
      projects: ["./tsconfig.json"],
    }),
    tanstackStart({
      pages: ["/", ...Object.keys(COMPONENT_BY_SLUG).map(slug => `/components/${slug}`), ...DOCS.map(page => `/docs/${page.slug}`)].map(path => ({ path })),
      prerender: { enabled: true, autoStaticPathsDiscovery: false, crawlLinks: false, concurrency: 1, retryCount: 0, failOnError: true },
    }),
    viteReact(),
  ],
  server: {
    host: "127.0.0.1",
    port: 3110,
    // Never fail on a busy port: take 3110 when free, else the next open
    // one (Vite logs the chosen URL). A stale server must not block web:dev.
    strictPort: false,
    fs: { allow: [resolve(root, "../..")] },
  },
  preview: {
    host: "127.0.0.1",
    port: 3111,
    // Same policy as dev: prefer 3111, fall over instead of crashing.
    strictPort: false,
  },
});
