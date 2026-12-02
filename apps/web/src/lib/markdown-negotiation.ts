/** Select Markdown only when the caller explicitly offers it. */
export function prefersMarkdown(accept: string | null) {
  if (!accept || !/text\/markdown/i.test(accept)) return false;
  const weights = new Map<string, number>();
  for (const range of accept.split(",")) {
    const [type, ...parameters] = range.trim().toLowerCase().split(";");
    const quality = parameters.map(value => value.trim()).find(value => value.startsWith("q="));
    const weight = quality === undefined ? 1 : /^q=(?:0?(?:\.\d+)?|1(?:\.0+)?)$/.test(quality) ? Number(quality.slice(2)) : NaN;
    if (Number.isFinite(weight) && weight >= 0 && weight <= 1) {
      const media = type.trim();
      weights.set(media, Math.max(weights.get(media) ?? 0, weight));
    }
  }
  const markdown = weights.get("text/markdown") ?? 0;
  const html = weights.get("text/html") ?? weights.get("text/*") ?? weights.get("*/*") ?? 0;
  return markdown > 0 && markdown >= html;
}

export function varyByAccept(response: Response, method: string, markdown = false) {
  const headers = new Headers(response.headers);
  const vary = headers.get("Vary")?.split(",").map(value => value.trim().toLowerCase()) ?? [];
  if (!vary.includes("accept") && !vary.includes("*")) headers.append("Vary", "Accept");
  if (markdown && response.ok) {
    headers.delete("X-Robots-Tag");
    // Shared CDN cache rules may ignore arbitrary Vary headers.
    headers.set("Cache-Control", "private, max-age=60");
  }
  return new Response(method === "HEAD" ? null : response.body, { status: response.status, statusText: response.statusText, headers });
}
