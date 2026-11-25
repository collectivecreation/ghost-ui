import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Mascot } from "../brand/Mascot";
import { characters } from "../brand/model";
import { readingTarget } from "./workspace-scroll";

export function GoshEyes() {
  return <svg className="workspace-gosh-eyes" width="16" height="16" viewBox="0 0 120 120" fill="none" aria-hidden="true"><path className="brand-compact-eyes" d={characters.gosh.eyes.join(" ")} stroke="currentColor" strokeLinecap="round"/></svg>;
}
export function GoshMarker({ active = false }: { active?: boolean }) {
  return <span className="workspace-gosh-marker" aria-hidden="true">{active ? <Mascot size={24} className="workspace-active-gosh" variant="filled" /> : <GoshEyes/>}</span>;
}
interface ExampleHeading { id: string; headingId: string; exampleLabelHidden?: boolean }

/** One measured Gosh travels between heading slots; the inactive slots retain their eyes. */
export function ReadingGosh({ rootRef, examples, activeId }: {
  rootRef: RefObject<HTMLElement | null>; examples: readonly ExampleHeading[]; activeId: string;
}) {
  const [slots, setSlots] = useState<{ ids: string[]; headingId: string; node: HTMLSpanElement }[]>([]);
  const [position, setPosition] = useState<{ x: number; y: number; visible: boolean }>();
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const created: typeof slots = [];
    for (const example of examples) {
      const merged = example.exampleLabelHidden;
      const target = readingTarget(root, merged ? example.headingId : example.id);
      const heading = target?.matches("h1,h2,h3,h4,h5,h6") ? target : target?.querySelector("h1,h2,h3,h4,h5,h6");
      if (!heading || !root.contains(heading)) continue;
      const existing = created.find(slot => slot.node.parentElement === heading);
      if (existing) { existing.ids.push(example.id); continue; }
      const node = document.createElement("span");
      node.className = "workspace-heading-marker";
      node.setAttribute("aria-hidden", "true");
      heading.append(node);
      created.push({ ids: [example.id], headingId: merged ? example.headingId : example.id, node });
    }
    setSlots(created);
    return () => created.forEach(slot => { slot.node.parentElement?.removeAttribute("data-reading-active"); slot.node.remove(); });
  }, [rootRef, examples]);
  useLayoutEffect(() => {
    const root = rootRef.current;
    const article = root?.querySelector<HTMLElement>(".workspace-article");
    if (!article || !root) return;
    const active = slots.find(slot => slot.ids.includes(activeId) || slot.headingId === activeId);
    for (const slot of slots) {
      slot.node.toggleAttribute("data-active", slot === active);
      slot.node.parentElement?.toggleAttribute("data-reading-active", slot === active);
    }
    const measure = () => {
      if (!active) { setPosition(previous => previous ? { ...previous, visible: false } : undefined); return; }
      const rect = active.node.getBoundingClientRect(), origin = article.getBoundingClientRect();
      const rootTop = root.getBoundingClientRect().top + root.clientTop;
      const visible = rect.top >= Math.max(0, rootTop) && rect.bottom <= Math.min(window.innerHeight, rootTop + root.clientHeight);
      const next = { x: rect.left - origin.left, y: rect.top - origin.top, visible };
      setPosition(previous => previous?.x === next.x && previous.y === next.y && previous.visible === visible ? previous : next);
    };
    measure();
    let frame = 0;
    const schedule = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure(); }); };
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    resize?.observe(article);
    slots.forEach(slot => { if (slot.node.parentElement) resize?.observe(slot.node.parentElement); });
    root.addEventListener("scroll", schedule, {passive:true});
    window.addEventListener("resize", schedule);
    document.fonts?.addEventListener("loadingdone", schedule);
    return () => { resize?.disconnect(); root.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); document.fonts?.removeEventListener("loadingdone", schedule); if (frame) cancelAnimationFrame(frame); };
  }, [slots, activeId, rootRef]);
  return <>{slots.map(slot => createPortal(<GoshEyes/>, slot.node, slot.headingId))}{position && <span className="workspace-reading-gosh" aria-hidden="true" data-visible={position.visible || undefined} style={{ transform: `translate(${position.x}px, ${position.y}px)` }}><Mascot size={24} className="workspace-active-gosh" variant="filled" float/></span>}</>;
}
