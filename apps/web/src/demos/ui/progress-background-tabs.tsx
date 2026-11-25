import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useProgressTimer } from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";

const views = [
  { id: "summary", label: "Summary", detail: "Move workspace setup after the first useful result." },
  { id: "sources", label: "Sources", detail: "4 interviews and the activation funnel support this change." },
  { id: "next", label: "Next steps", detail: "Prototype the shorter flow and review it with the team." },
] as const;
const duration = 4500;

export default function ProgressBackgroundTabs() {
  const [value, setValue] = useState<string>(views[0].id);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const paused = hovered || focused || userPaused || hidden || reducedMotion;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(media.matches);
    const updateVisibility = () => setHidden(document.hidden);
    updateMotion();
    updateVisibility();
    media.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      media.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  const progress = useProgressTimer({
    duration, paused, active: !reducedMotion, resetKey: value,
    onComplete: () => {
      const index = views.findIndex((view) => view.id === value);
      setValue(views[(index + 1) % views.length].id);
    },
  });

  return (
    <div>
      <Tabs.Root value={value} onValueChange={(next) => {
        setValue(String(next));
      }} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setFocused(true)} onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
        }}>
        <Tabs.List aria-label="Onboarding review">
          {views.map((view) => (
            <Tabs.Tab key={view.id} value={view.id} progress={view.id === value && !reducedMotion ? progress : undefined}>
              {view.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {views.map((view) => <Tabs.Panel key={view.id} value={view.id} style={{ width: 330, maxWidth: "100%" }}><p>{view.detail}</p></Tabs.Panel>)}
      </Tabs.Root>
      <div style={{ marginTop: 12 }}>
        <Button size="sm" variant="ghost" aria-pressed={userPaused} onClick={() => setUserPaused((current) => !current)} disabled={reducedMotion}>
          {userPaused ? "Resume autoplay" : "Pause autoplay"}
        </Button>
      </div>
      {reducedMotion ? <p className="web-note">Autoplay is off because reduced motion is enabled.</p> : null}
    </div>
  );
}
