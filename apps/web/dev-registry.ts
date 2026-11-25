import type { Plugin } from "vite";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** Only installer metadata changes; installed source and example URLs stay exact. */
export function localizeRegistry(document: Record<string, unknown>, origin: string, canonicalOrigin: string): Record<string, unknown> {
  const localize = (item: Record<string, unknown>) => ({
    ...item,
    ...(Array.isArray(item.registryDependencies) ? {
      registryDependencies: item.registryDependencies.map((dependency: unknown) => {
        if (typeof dependency !== "string" || !dependency.startsWith(`${canonicalOrigin}/r/`)) return dependency;
        return `${origin}${dependency.slice(canonicalOrigin.length)}`;
      }),
    } : {}),
  });
  return {
    ...localize(document),
    ...(typeof document.homepage === "string" ? { homepage: origin } : {}),
    ...(Array.isArray(document.items) ? { items: document.items.map(localize) } : {}),
  };
}

/** Serve validated staged artifacts with local dependency URLs during development. */
export function devRegistry(root: string): Plugin {
  return {
    name: "ghost-local-registry",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (request.method !== "GET" && request.method !== "HEAD") return next();
        const name = request.url?.split("?")[0].match(/^\/r\/([a-z0-9]+(?:-[a-z0-9]+)*\.json)$/)?.[1];
        const host = request.headers.host;
        if (!name || !host || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)) return next();
        try {
          const directory = join(root, "public/r");
          const [raw, indexRaw] = await Promise.all([readFile(join(directory, name), "utf8"), readFile(join(directory, "registry.json"), "utf8")]);
          const index = JSON.parse(indexRaw);
          const content = JSON.stringify(localizeRegistry(JSON.parse(raw), `http://${host}`, index.homepage));
          response.setHeader("Content-Type", "application/json; charset=utf-8");
          response.setHeader("Cache-Control", "no-store");
          response.end(request.method === "HEAD" ? undefined : content);
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === "ENOENT") return next();
          next(error as Error);
        }
      });
    },
  };
}
