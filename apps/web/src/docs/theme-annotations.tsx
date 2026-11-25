import { createContext, useContext, useId, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { ChevronsLeftRight } from "lucide-react";
import { LayerCard } from "@/components/ui/layer-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TooltipHint } from "@/components/ui/tooltip";
import { Table } from "@/components/ui/table";

export type ThemeAnnotationItem = {
  id: string;
  label: string;
  token: string;
  detail: string;
  value?: string;
  sample?: string;
  sampleText?: string;
  sampleKind?: "ink" | "fill";
};

type AnnotationContextValue = {
  items: ThemeAnnotationItem[];
  active: string | null;
  selected: string | null;
  prefix: string;
  preview(id: string): void;
  leave(id: string): void;
  focus(id: string): void;
  blur(id: string): void;
  toggle(id: string): void;
};
const AnnotationContext = createContext<AnnotationContextValue | null>(null);
function useAnnotations() {
  const context = useContext(AnnotationContext);
  if (!context) throw new Error("Theme annotation parts need an AnnotationFigure");
  return context;
}

export function AnnotationFigure({ items, children, controls, className = "", ...props }: { items: ThemeAnnotationItem[]; children: ReactNode; controls?: ReactNode; className?: string } & HTMLAttributes<HTMLElement>) {
  const [selected, setSelected] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const prefix = useId();
  const value: AnnotationContextValue = {
    items, selected, prefix, active: previewId ?? focusedId ?? selected,
    preview: setPreviewId,
    leave: id => setPreviewId(current => current === id ? null : current),
    focus: id => { setPreviewId(null); setFocusedId(id); },
    blur: id => setFocusedId(current => current === id ? null : current),
    toggle: id => setSelected(current => current === id ? null : id),
  };
  return <AnnotationContext.Provider value={value}>
    <figure {...props} className={`theme-reference theme-reference__annotated ${className}`} onKeyDownCapture={event => {
      if (event.key === "Escape") { setPreviewId(null); setFocusedId(null); setSelected(null); }
    }}>
      <div className="theme-reference__annotation-layout">
        {controls}
        <LayerCard className="theme-reference__annotation-card" secondaryPlacement="right">
          <LayerCard.Primary className="theme-reference__annotation-object" data-annotation-active={value.active ?? undefined}>{children}</LayerCard.Primary>
          <LayerCard.Secondary className="theme-reference__annotation-secondary"><AnnotationLegend /></LayerCard.Secondary>
        </LayerCard>
      </div>
    </figure>
  </AnnotationContext.Provider>;
}

function useAnnotationTarget(id: string): HTMLAttributes<HTMLDivElement> {
  const { preview, leave, focus, blur, toggle } = useAnnotations();
  return {
    onPointerOver: event => {
      if (event.pointerType !== "touch" && (event.target as Element).closest("[data-annotation-part]") === event.currentTarget) preview(id);
    },
    onPointerLeave: () => leave(id),
    onFocus: event => {
      if ((event.target as Element).closest("[data-annotation-part]") === event.currentTarget) focus(id);
    },
    onBlur: event => { if (!event.currentTarget.contains(event.relatedTarget)) blur(id); },
    onClick: event => {
      if ((event.target as Element).closest("[data-annotation-part]") === event.currentTarget && !(event.target as Element).closest(".theme-reference__hotspot")) toggle(id);
    },
  };
}

export function AnnotationPart({ id, children, className = "" }: { id: string; children: ReactNode; className?: string }) {
  const { prefix } = useAnnotations();
  const events = useAnnotationTarget(id);
  return <div {...events} id={`${prefix}-${id}`} className={`theme-reference__annotated-part ${className}`} data-annotation-part={id}>{children}<AnnotationHotspot id={id} /></div>;
}

export function AnnotationHotspot({ id, className = "" }: { id: string; className?: string }) {
  const { items, active, selected, prefix, preview, leave, focus, blur, toggle } = useAnnotations();
  const index = items.findIndex(item => item.id === id);
  const item = items[index];
  if (!item) return null;
  return <TooltipHint content={<AnnotationLabel label={item.label} />} open={active === id} closeOnClick={false}>
    <Badge
      kind="annotation" render={<Button type="button" variant="ghost" size="xs" />} className={`theme-reference__hotspot ${className}`}
      data-active={active === id || undefined} aria-label={`${index + 1}. ${item.label}: ${item.detail}`} aria-pressed={selected === id}
      aria-controls={`${prefix}-${id}`}
      onPointerEnter={event => { if (event.pointerType !== "touch") preview(id); }} onPointerLeave={() => leave(id)}
      onFocus={() => focus(id)} onBlur={() => blur(id)} onClick={() => toggle(id)}
    >{index + 1}</Badge>
  </TooltipHint>;
}

function AnnotationLabel({ label }: { label: string }) {
  const [from, to] = label.split(" → ");
  return <span className="theme-reference__annotation-label">{from}{to && <><ChevronsLeftRight className="theme-reference__gap-icon" aria-hidden="true" />{to}</>}</span>;
}

function AnnotationLegend() {
  const { items, active, selected, prefix, preview, leave, focus, blur, toggle } = useAnnotations();
  return <div className="theme-reference__annotation-legend">
    <Table variant="ghost" layout="wrap" className="theme-reference__legend-table" tabIndex={-1} tableProps={{ "aria-label": "Annotations" }}><Table.Body>{items.map((item, index) => <Table.Row key={item.id} hover={false}><Table.Cell><Button
      type="button" variant="ghost" size="base"
      className="theme-reference__annotation-row" data-annotation-row={item.id} data-active={active === item.id || undefined}
      aria-pressed={selected === item.id}
      aria-controls={`${prefix}-${item.id}`}
      onPointerEnter={event => { if (event.pointerType !== "touch") preview(item.id); }} onPointerLeave={() => leave(item.id)}
      onFocus={() => focus(item.id)} onBlur={() => blur(item.id)} onClick={() => toggle(item.id)}
    >
      <Badge kind="counter" size="lg" variant="outline" aria-hidden="true">{index + 1}</Badge>
      {item.sample && <span aria-hidden="true" className={`theme-reference__snapshot ${item.sampleKind === "ink" ? "theme-reference__snapshot--ink" : ""}`} style={{ "--sample": `var(${item.sample})` } as CSSProperties}>{item.sampleText}</span>}
      <span className="theme-reference__annotation-copy"><span className="theme-reference__annotation-title"><AnnotationLabel label={item.label} />{item.value && <span className="theme-reference__annotation-value">{item.value}</span>}</span><code>{item.token}</code>{!item.value && <span className="theme-reference__annotation-detail">{item.detail}</span>}</span>
    </Button></Table.Cell></Table.Row>)}</Table.Body></Table>
  </div>;
}

export function AnnotationGap({ id, token, hotspot = true }: { id: string; token: string; hotspot?: boolean }) {
  const { items, active, prefix } = useAnnotations();
  const events = useAnnotationTarget(id);
  const index = items.findIndex(item => item.id === id);
  const item = items[index];
  if (!item) return null;
  return <div {...events} id={hotspot ? `${prefix}-${id}` : undefined} className={`theme-reference__gap${active === id ? " is-active" : ""}`} data-annotation-part={id} style={{ "--gap-size": `var(${token})` } as CSSProperties}>
    <span aria-hidden="true" className="theme-reference__gap-band" />
    {hotspot && <AnnotationHotspot id={id} className="theme-reference__gap-hotspot" />}
  </div>;
}
