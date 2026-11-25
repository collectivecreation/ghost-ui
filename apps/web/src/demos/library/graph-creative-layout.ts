import { useLayoutEffect, useRef, useState, type RefObject } from "react";

/** Use the space in the preview, including when embedded in a wide page. */
export function useStackedScene() {
  const scene = useRef<HTMLDivElement>(null);
  const [stacked, setStacked] = useState(false);
  useLayoutEffect(() => {
    const measure = () => { const width = scene.current?.getBoundingClientRect().width; if (width) setStacked(width < 520); };
    measure();
    const observer = new ResizeObserver(measure);
    if (scene.current) observer.observe(scene.current);
    return () => observer.disconnect();
  }, []);
  return { scene, stacked };
}

/** Measure the exposed port tips in the route SVG's coordinates. */
export function usePortEndpoints(scene: RefObject<HTMLDivElement | null>, svg: RefObject<SVGSVGElement | null>, stacked = false) {
  const [endpoints, setEndpoints] = useState<{ sources: { x: number; y: number }[]; targets: { x: number; y: number }[] } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const bounds = svg.current?.getBoundingClientRect();
      if (!bounds?.width || !bounds.height || !scene.current) return;
      const points = (direction: string) => [...scene.current!.querySelectorAll<HTMLElement>(`.ui-node-port--${direction} .ui-node-port__indicator`)].flatMap(port => {
        const rect = port.getBoundingClientRect();
        return rect.width && rect.height ? [{ x: (rect.left + rect.width / 2 - bounds.left) * 160 / bounds.width, y: (rect.top + rect.height / 2 - bounds.top) * 200 / bounds.height }] : [];
      });
      const next = { sources: points("output"), targets: points("input") };
      setEndpoints(current => JSON.stringify(current) === JSON.stringify(next) ? current : next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (scene.current) {
      observer.observe(scene.current);
      for (const child of scene.current.querySelectorAll(".ui-card, .ui-node-port__indicator")) observer.observe(child);
    }
    if (svg.current) observer.observe(svg.current);
    return () => observer.disconnect();
  }, [scene, svg, stacked]);
  return endpoints;
}
