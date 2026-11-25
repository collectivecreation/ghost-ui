// B3 docs-only clipboard helper. Returns true only when the text reached
// the clipboard; callers announce success on true and stay silent (no
// success state, no live-region message) on false.

export async function writeTextWithFallback(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API unavailable or rejected; try the execCommand fallback.
  }
  try {
    const fallback = document.createElement("textarea");
    try {
      fallback.value = text;
      fallback.setAttribute("readonly", "");
      fallback.style.position = "absolute";
      fallback.style.left = "-9999px";
      document.body.appendChild(fallback);
      fallback.select();
      return document.execCommand("copy");
    } finally {
      // A throwing select/execCommand must not orphan the node in the host.
      fallback.remove();
    }
  } catch {
    return false;
  }
}
