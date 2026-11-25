export function decodeFragment(hash: string): string {
  const raw = hash.replace(/^#/, "");
  try { return decodeURIComponent(raw); } catch { return raw; }
}

export function headingFragment(id: string): string {
  return id.replace(/^example-/, "");
}

export function docScrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
}
