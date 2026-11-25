/** Copy a complete value and report only a verified write. */
export async function copySnippetValue(value: string | Promise<string>): Promise<void> {
  if (typeof value !== "string") {
    // Start the write inside the user gesture; Safari permits promised ClipboardItem data.
    if (typeof ClipboardItem !== "undefined" && typeof navigator !== "undefined" && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": value.then(text => new Blob([text], { type: "text/plain" })) })]);
      return;
    }
    return copySnippetValue(await value);
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(value); return; } catch { /* use the DOM fallback */ }
  }
  if (typeof document === "undefined") throw new Error("Clipboard unavailable");
  const textarea = document.createElement("textarea");
  const previousActive = document.activeElement as HTMLElement | null;
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.fontSize = "16px";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    if (!document.execCommand("copy")) throw new Error("Copy failed");
  } finally {
    textarea.remove();
    if (previousActive && previousActive.isConnected) previousActive.focus();
  }
}
