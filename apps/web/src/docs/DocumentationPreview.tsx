import {createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement, type ReactNode, type RefObject} from "react";
import {CatchBoundary} from "@tanstack/react-router";
import {PreviewCard} from "@/components/ui/preview-card";
import {LayerCard} from "@/components/ui/layer-card";
import {COMPONENT_BY_SLUG} from "../inventory";
import {demos} from "../demos/registry";
import "./documentation-preview.css";

type PreviewPayload = {label: string; preview: ReactNode; trigger: RefObject<HTMLElement | null>};
const PreviewGroupContext = createContext<{open: boolean; setMotion: (motion: boolean) => void} | null>(null);

export function fitPreviewScale(width: number, height: number, availableWidth: number, availableHeight: number) {
  return Math.min(1, availableWidth / Math.max(1, width), availableHeight / Math.max(1, height));
}

function PreviewStage({children, grow = false}: {children: ReactNode; grow?: boolean}) {
  const host = useRef<HTMLDivElement>(null);
  const specimen = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [contentHeight, setContentHeight] = useState<number>();
  useLayoutEffect(() => {
    const measure = () => {
      const box = host.current;
      const content = specimen.current;
      if (!box || !content) return;
      const width = content.scrollWidth || content.getBoundingClientRect().width;
      const height = content.scrollHeight || content.getBoundingClientRect().height;
      if (!box.clientWidth) return;
      if (grow) setContentHeight(height * fitPreviewScale(width, height, box.clientWidth, Infinity));
      const next = fitPreviewScale(width, height, box.clientWidth, box.clientHeight);
      setScale(current => Math.abs(current - next) < 0.001 ? current : next);
    };
    measure();
    if (typeof ResizeObserver === "undefined" || !host.current || !specimen.current) return;
    const observer = new ResizeObserver(measure);
    observer.observe(host.current);
    observer.observe(specimen.current);
    return () => observer.disconnect();
  }, [children, grow]);
  return <div className="docs-documentation-preview__stage" ref={host} style={grow ? {height: contentHeight} : undefined}><div className="docs-documentation-preview__specimen" ref={specimen} style={{transform: `translate(-50%, -50%) scale(${scale})`}}>{children}</div></div>;
}

export function componentThumbnail(slug: string) {
  const demo = demos[slug];
  const Thumbnail = demo?.Thumbnail ?? demo?.Component;
  return Thumbnail ? <Thumbnail/> : null;
}

function StandaloneDocumentationPreview({children, label, preview}: {children: ReactElement; label: string; preview: ReactNode}) {
  const [open, setOpen] = useState(false);
  return <PreviewCard.Root<ReactNode> open={open} onOpenChange={next => setOpen(next)}>{({payload}) => <>
    <PreviewCard.Trigger<ReactNode> render={children} payload={preview} delay={250} closeDelay={150}/>
    {open && payload && <PreviewCard.Portal>
      <PreviewCard.Positioner side="right" align="start" sideOffset={12} arrowPadding={24} collisionPadding={16}>
        <PreviewCard.Popup className="docs-documentation-preview" aria-label={label}>
          <PreviewCard.Arrow/>
          <div inert aria-hidden="true">
            <LayerCard variant="basic" primarySurface="card" secondaryVisible={false} style={{"--ui-layer-card-padding":"var(--space-1)"} as CSSProperties}>
              <LayerCard.Primary className="docs-documentation-preview__content not-typeset">
                <CatchBoundary getResetKey={() => label} errorComponent={() => <span>Preview unavailable</span>}>
                  {payload}
                </CatchBoundary>
              </LayerCard.Primary>
            </LayerCard>
          </div>
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>}
  </>}</PreviewCard.Root>;
}

export function DocumentationPreview({children, label, preview}: {children: ReactElement; label: string; preview: ReactNode}) {
  const group = useContext(PreviewGroupContext);
  const trigger = useRef<HTMLElement>(null);
  const bindTrigger = useCallback((element: HTMLElement | null) => { trigger.current = element; }, []);
  const payload = useMemo(() => ({label, preview, trigger}), [label, preview]);
  return group
    ? <PreviewCard.Trigger<PreviewPayload> ref={bindTrigger} render={children} payload={payload} delay={group.open ? 0 : 250} closeDelay={150} onPointerEnter={() => group.setMotion(true)} onFocus={() => group.setMotion(false)} />
    : <StandaloneDocumentationPreview {...{children, label, preview}} />;
}

export function DocumentationPreviewGroup({children, className, showHeading = false}: {children: ReactNode; className?: string; showHeading?: boolean}) {
  const [open, setOpen] = useState(false);
  const [motion, setMotion] = useState(false);
  // Keep the arrow's shoulders beyond the popup's corner curve.
  const arrowPadding = 24;
  return <PreviewCard.Root<PreviewPayload> open={open} onOpenChange={next => {setOpen(next); if (!next) setMotion(false);}}>{({payload}) => <PreviewGroupContext.Provider value={{open, setMotion}}>
    {children}
    {open && payload && <PreviewCard.Portal>
      <PreviewCard.Positioner side="right" align="start" sideOffset={12} arrowPadding={arrowPadding} collisionPadding={16} className={motion ? "ui-shared-background-motion" : undefined}>
        <PreviewCard.Popup className={["docs-documentation-preview", className].filter(Boolean).join(" ")} aria-label={payload?.label}>
          <PreviewCard.Arrow/>
          {payload?.preview && <div inert aria-hidden="true">
            <LayerCard variant="basic" primarySurface="card" secondaryPlacement="top" secondaryVisible={showHeading} style={showHeading ? undefined : {"--ui-layer-card-padding":"var(--space-1)"} as CSSProperties}>
              {showHeading && <LayerCard.Secondary>{payload.label}</LayerCard.Secondary>}
              <LayerCard.Primary density={showHeading ? "compact" : "default"} className="docs-documentation-preview__content not-typeset">
                <CatchBoundary getResetKey={() => payload.label} errorComponent={() => <span>Preview unavailable</span>}>
                  <PreviewStage grow={showHeading}>{payload.preview}</PreviewStage>
                </CatchBoundary>
              </LayerCard.Primary>
            </LayerCard>
          </div>}
          {showHeading && <PreviewCard.Action aria-label={`Open ${payload.label}`} onClick={() => {
            setOpen(false);
            setMotion(false);
            payload.trigger.current?.click();
          }}/>}
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>}
  </PreviewGroupContext.Provider>}</PreviewCard.Root>;
}

export function componentPageLabel(slug: string) {
  return `${COMPONENT_BY_SLUG[slug]?.label ?? slug} preview`;
}
