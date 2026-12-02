export const SITE_ORIGIN = "https://ghost-ui.com";
export const SITE_DESCRIPTION = "100+ React components for calm, welcoming interfaces, including file uploads, signature fields, and editable grids.";
export const REPOSITORY_PUBLIC = true;

export function siteOrigin(origin: string): string {
  const host = new URL(origin).hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]"
    ? origin
    : SITE_ORIGIN;
}
