import { createFileRoute } from "@tanstack/react-router";

const cacheSeconds = 300;
let refreshAfter = 0;
let refresh: Promise<number> | undefined;

async function fetchStars() {
  const response = await fetch("https://api.github.com/repos/collectivecreation/ghost-ui", {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "Ghost UI docs" },
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) throw new Error("GitHub repository data unavailable");
  const { stargazers_count: count } = await response.json() as { stargazers_count?: number };
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) throw new Error("Invalid GitHub star count");
  return count;
}

async function repositoryStars() {
  if (!refresh || Date.now() >= refreshAfter) {
    refreshAfter = Date.now() + cacheSeconds * 1000;
    refresh = fetchStars();
  }
  try {
    return Response.json({ count: await refresh }, { headers: { "Cache-Control": `public, max-age=${cacheSeconds}` } });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export const Route = createFileRoute("/api/repository-stars")({ server: { handlers: { GET: repositoryStars } } });
