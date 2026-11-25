import { useRef, type ReactNode } from "react";
import { PreviewSkeleton } from "./LoadingState";
import { usePreviewVisible } from "./use-preview-visible";

export function DeferredPreview({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const visible = usePreviewVisible(root);
  return <div ref={root} className="web-preview-deferred" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", placeItems: "center", width: "100%", minWidth: 0 }}>
    {visible ? children : <PreviewSkeleton />}
  </div>;
}
