export interface ScrollAreaState {top:number; height:number; viewport:number}
export function isAboveReadingEdge(element: Element | null | undefined, edge: number) {
  const bounds = element?.getBoundingClientRect();
  return Boolean(bounds && bounds.height > 0 && bounds.bottom <= edge);
}
export function readingTarget(root: HTMLElement | null, id: string): HTMLElement | undefined {
  return root ? [...root.querySelectorAll<HTMLElement>("[id]")].find(node => node.id === id && !node.closest(".web-preview")) : undefined;
}
export interface PreviewGesture { lastAt: number; total: number; committed: boolean }
/** Commit once per wheel burst; momentum must not skip several examples. */
export function previewPageDirection(gesture: PreviewGesture, delta: number, now: number): -1 | 0 | 1 {
  if (!Number.isFinite(delta) || !delta) return 0;
  // Keep trackpad momentum in the same burst through short pauses in delivery.
  if (now - gesture.lastAt > 320) {
    gesture.total = 0; gesture.committed = false;
  }
  gesture.lastAt = now;
  if (gesture.committed) return 0;
  if (Math.sign(delta) !== Math.sign(gesture.total)) gesture.total = 0;
  gesture.total += delta;
  if (Math.abs(gesture.total) < 56) return 0;
  gesture.committed = true;
  return delta > 0 ? 1 : -1;
}
export function shouldForwardPreviewScroll({deltaX, deltaY, modified = false, blocked = false, areas = []}: {
  deltaX:number; deltaY:number; modified?:boolean; blocked?:boolean; areas?:readonly ScrollAreaState[];
}): boolean {
  if (modified || blocked || !Number.isFinite(deltaY) || !deltaY || Math.abs(deltaX) > Math.abs(deltaY)) return false;
  return !areas.some(area => deltaY < 0 ? area.top > 1 : area.top + area.viewport < area.height - 1);
}
export function previewScrollIsOwned(target:EventTarget | null, boundary:HTMLElement, deltaY:number, deltaX = 0, modified = false) {
  const element = target instanceof Element ? target : null;
  const blocked = Boolean(element?.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="slider"],[role="listbox"],[role="menu"],[role="application"],canvas,.react-flow,.ui-chart,[data-workspace-scroll="native"]'));
  const areas:ScrollAreaState[] = [];
  for (let node = element; node; node = node.parentElement) {
    if (node instanceof HTMLElement && /(auto|scroll)/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight + 1) areas.push({top:node.scrollTop, height:node.scrollHeight, viewport:node.clientHeight});
    if (node === boundary) break;
  }
  return !shouldForwardPreviewScroll({deltaX, deltaY, modified, blocked, areas});
}
