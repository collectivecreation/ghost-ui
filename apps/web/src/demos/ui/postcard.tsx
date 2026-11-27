import * as React from "react";
import { Postcard } from "@/components/ui/postcard";
import { stevePostcardFront, stevePostcardBack } from "./postcard-sample";

export default function Demo() {
  return (
    <Postcard.Root>
      <Postcard.Front front={stevePostcardFront} />
      <Postcard.Back back={stevePostcardBack} />
      <Postcard.Switcher />
    </Postcard.Root>
  );
}

function ScaledPostcard({ interactive = false }: { interactive?: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(0.4);
  React.useEffect(() => {
    if (!ref.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setScale(Math.min(0.6, entry.contentRect.width / 496)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} style={{ width: "100%", minWidth: 0, display: "flex", justifyContent: "center" }} inert={!interactive} aria-hidden={interactive ? undefined : true}>
    <div style={{ width: 496, flexShrink: 0, zoom: scale }}>
      <Postcard interactive={interactive} showSwitcher={false} front={stevePostcardFront} back={interactive ? stevePostcardBack : undefined} />
    </div>
  </div>;
}

export function Thumbnail() {
  return <ScaledPostcard />;
}

/** Homepage tile: a live two-sided card. Clicks flip instead of navigating. */
export function PostcardTile() {
  return <ScaledPostcard interactive />;
}
