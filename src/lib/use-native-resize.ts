import { useEffect, useState, type PointerEventHandler } from "react";

/** Observe the native corner gesture for presentation only. The browser resizes. */
export function useNativeResize<T extends HTMLElement>(onPointerDown?: PointerEventHandler<T>, enabled = true) {
  const [ownerWindow, setOwnerWindow] = useState<Window | null>(null);

  useEffect(() => {
    if (!ownerWindow) return;
    const stop = () => setOwnerWindow(null);
    const recover = (event: PointerEvent) => { if (event.buttons === 0) stop(); };
    ownerWindow.addEventListener("pointerup", stop, true);
    ownerWindow.addEventListener("pointercancel", stop, true);
    ownerWindow.addEventListener("mouseup", stop, true);
    ownerWindow.addEventListener("blur", stop);
    ownerWindow.addEventListener("pointermove", recover, true);
    return () => {
      ownerWindow.removeEventListener("pointerup", stop, true);
      ownerWindow.removeEventListener("pointercancel", stop, true);
      ownerWindow.removeEventListener("mouseup", stop, true);
      ownerWindow.removeEventListener("blur", stop);
      ownerWindow.removeEventListener("pointermove", recover, true);
    };
  }, [ownerWindow]);

  const start: PointerEventHandler<T> = (event) => {
    onPointerDown?.(event);
    if (!enabled || event.defaultPrevented || event.button !== 0 || event.target !== event.currentTarget) return;
    const node = event.currentTarget;
    const view = node.ownerDocument.defaultView;
    if (!view) return;
    const style = view.getComputedStyle(node);
    if (style.resize === "none" || !style.resize || style.overflow === "visible" || style.overflow === "clip") return;
    const rect = node.getBoundingClientRect();
    const right = rect.right - (parseFloat(style.borderRightWidth) || 0);
    const bottom = rect.bottom - (parseFloat(style.borderBottomWidth) || 0);
    if (event.clientX >= right - 16 && event.clientX <= right && event.clientY >= bottom - 16 && event.clientY <= bottom) setOwnerWindow(view);
  };

  return { resizing: ownerWindow !== null, onPointerDown: start };
}
