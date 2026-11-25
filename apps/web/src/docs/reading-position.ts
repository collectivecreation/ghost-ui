/** Documentation follows the upper third of the readable area, below fixed headers. */
export function documentationReadingOffset(root?: HTMLElement | null, topInset = 0): number {
  const rootTop = root ? root.getBoundingClientRect().top + root.clientTop : 0;
  const bottom = Math.min(window.innerHeight, root ? rootTop + root.clientHeight : window.innerHeight);
  let top = Math.max(0, rootTop + topInset);
  for (const header of document.querySelectorAll<HTMLElement>(".website-header, .web-pagehead")) {
    const position = window.getComputedStyle(header).position;
    const rect = header.getBoundingClientRect();
    if ((position === "fixed" || position === "sticky") && rect.top <= top && rect.bottom > top)
      top = Math.min(bottom, rect.bottom);
  }
  return Math.max(0, top + Math.max(0, bottom - top) / 3 - rootTop);
}
