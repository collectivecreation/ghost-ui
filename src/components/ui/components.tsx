"use client";
import {
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Tabs as CanonicalTabs } from "./tabs";
import {
  Minus,
  Plus,
} from "lucide-react";
import "./components.css";
import { Button } from "./button";
import { Progress } from "./progress";
import { Card } from "./card";
import { Postcard as RegistryPostcard } from "./postcard";
import type {
  CardFace as RegistryCardFace,
  PostcardBackData,
  PostcardFrontData,
  PostcardProps as RegistryPostcardProps,
} from "./postcard";
export {
  PostcardBack,
  PostcardFront,
  PostcardStamp,
  PostcardSwitcher,
} from "./postcard";
export type {
  CardFace as PostcardFace,
  PostcardBackData,
  PostcardFrontData,
  PostcardVariant,
} from "./postcard";
export { PostcardOnly } from "./postcard-only";
export type { PostcardOnlyProps } from "./postcard-only";
export { DefaultPostcard } from "./postcard-default";
export type { DefaultPostcardProps } from "./postcard-default";
export { ProgressPostcard } from "./postcard-progress";
export type { ProgressPostcardProps } from "./postcard-progress";
const finite = (v: unknown, fallback = 0) =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;
const clamp = (v: unknown, low = 0, high = 1) =>
  Math.min(high, Math.max(low, finite(v)));
const text = (v: unknown, fallback = "") =>
  typeof v === "string" && v.trim() ? v.trim() : fallback;

export interface TabItem {
  value: string;
  label: string;
  content?: ReactNode;
  disabled?: boolean;
  progress?: number;
}
export interface TabsProps {
  items: TabItem[];
  variant?: "segmented" | "progress" | "minimal" | "underline";
  label?: string;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}
export function Tabs({
  items,
  variant = "segmented",
  label = "Views",
  defaultValue,
  value,
  onValueChange,
}: TabsProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const safe = useMemo(() => {
    const seen = new Set<string>();
    return (Array.isArray(items) ? items : []).flatMap((item, index) => {
      const next = text(item?.value);
      if (!next || seen.has(next)) return [];
      seen.add(next);
      return [
        {
          ...item,
          value: next,
          label: text(item?.label, `View ${index + 1}`),
          progress: clamp(item?.progress),
        },
      ];
    });
  }, [items]);
  const enabled = safe.find((item) => !item.disabled)?.value;
  const fallback =
    defaultValue &&
    safe.some((item) => item.value === defaultValue && !item.disabled)
      ? defaultValue
      : enabled;
  const requested = value ?? internalValue;
  const selected =
    requested && safe.some((item) => item.value === requested && !item.disabled)
      ? requested
      : fallback;
  if (!safe.length || !enabled)
    return (
      <div className={`ui-tabs ui-tabs--${variant} ui-tabs-empty`} role="status">
        No available views.
      </div>
    );
  return (
    <CanonicalTabs.Root
      value={selected}
      onValueChange={(next) => {
        if (value === undefined) setInternalValue(String(next));
        onValueChange?.(String(next));
      }}
      variant={variant === "underline" ? "line" : variant === "minimal" ? "ghost" : "segmented"}
    >
      <CanonicalTabs.List aria-label={label}>
        {safe.map((item) => (
          <CanonicalTabs.Tab
            progress={variant === "progress" ? item.progress * 100 : undefined}
            key={item.value}
            value={item.value}
            disabled={item.disabled}
          >
            <span>{item.label}</span>
          </CanonicalTabs.Tab>
        ))}
      </CanonicalTabs.List>
      {safe.some((item) => item.content !== undefined) &&
        safe.map((item) => (
          <CanonicalTabs.Panel
            key={item.value}
            value={item.value}
          >
            {item.content}
          </CanonicalTabs.Panel>
        ))}
    </CanonicalTabs.Root>
  );
}

// Postcard: thin backward-compat adapter over the canonical registry
// Postcard. Legacy simple props map onto front/back; rich front/back (plus
// autoplay/showSwitcher/activeFace/...) pass straight through untouched.
const POSTCARD_IMAGE_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='688' height='459'%3E%3Crect width='100%25' height='100%25' fill='%23e5e1d8'/%3E%3C/svg%3E";
function asPostcardParagraphs(message: ReactNode): string[] {
  if (typeof message === "string" && message.trim()) return [message];
  if (Array.isArray(message)) {
    const parts = message.filter(
      (part): part is string => typeof part === "string" && part.trim() !== "",
    );
    if (parts.length) return parts;
  }
  return [
    "Hello from here.",
    "Saving you a small corner of this day. I hope it finds you well.",
    "With love, Someone thinking of you",
  ];
}
export interface PostcardProps
  extends Omit<RegistryPostcardProps, "front" | "back"> {
  defaultFace?: "front" | "back";
  image?: string;
  imageAlt?: string;
  stamp?: string;
  stampAlt?: string;
  message?: ReactNode;
  from?: ReactNode;
  to?: ReactNode;
  frontTitle?: ReactNode;
  frontCaption?: ReactNode;
  front?: PostcardFrontData;
  back?: PostcardBackData;
}
export function Postcard({
  defaultFace = "back",
  image,
  imageAlt = "Postcard photograph",
  stamp,
  stampAlt = "Postage stamp",
  message,
  from = "Jakarta, Indonesia",
  to = "Somewhere you call home",
  frontTitle,
  frontCaption = "A note worth keeping",
  front: frontProp,
  back: backProp,
  ...rest
}: PostcardProps) {
  const [face, setFace] = useState<RegistryCardFace>(
    defaultFace === "front" ? "front" : "back",
  );
  if (frontProp !== undefined || backProp !== undefined) {
    return <RegistryPostcard {...rest} defaultFace={defaultFace} front={frontProp} back={backProp} />;
  }
  const quote =
    typeof frontTitle === "string"
      ? frontTitle
      : (frontTitle ?? "A little closer to somewhere.");
  const front: PostcardFrontData = {
    imageSrc: image?.trim() ? image : POSTCARD_IMAGE_FALLBACK,
    imageAlt,
    ...(typeof quote === "string" && quote.trim() ? { quote } : {}),
    ...(typeof frontCaption === "string" && frontCaption.trim()
      ? { caption: frontCaption }
      : {}),
  };
  const back: PostcardBackData = {
    message: asPostcardParagraphs(message),
    senderLocation: typeof from === "string" ? from : "Jakarta, Indonesia",
    receiverLocation: typeof to === "string" ? to : "Somewhere you call home",
    ...(stamp ? { stampSrc: stamp, stampAlt } : {}),
  };
  return (
    <RegistryPostcard
      {...rest}
      front={front}
      back={back}
      activeFace={rest.activeFace ?? face}
      onFaceChange={(next) => {
        if (rest.activeFace === undefined) setFace(next);
        rest.onFaceChange?.(next);
      }}
    />
  );
}
export { LayerCard } from "./layer-card";

export function ProgressDemo() {
  const [value, setValue] = useState(7);
  return (
    <div className="ui-stack ui-demo">
      <Card.Root style={{ position: "relative", isolation: "isolate" }}>
        <Progress.Background value={value} max={12} label="Packing" />
        <div className="ui-between">
          <div>
            <strong>Ready for the weekend</strong>
            <p className="ui-caption">{12 - value} things left to pack</p>
          </div>
          <Progress.Clock value={value} max={12} label="Checklist progress" />
        </div>
      </Card.Root>
      <div className="ui-between">
        <span className="ui-caption">Packing list</span>
        <div className="ui-row">
          <Button
            variant="subtle"
            size="sm"
            aria-label="Unpack one item"
            disabled={value === 0}
            onClick={() => setValue((v) => Math.max(0, v - 1))}
          >
            <Minus size={14} />
          </Button>
          <Button
            variant="subtle"
            size="sm"
            aria-label="Pack one item"
            disabled={value === 12}
            onClick={() => setValue((v) => Math.min(12, v + 1))}
          >
            <Plus size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
}
export function TabsDemo() {
  const [progress, setProgress] = useState(0.42);
  return (
    <div className="ui-stack ui-demo">
      <Tabs
        items={[
          { value: "overview", label: "Overview" },
          { value: "activity", label: "Activity" },
          { value: "settings", label: "Settings" },
        ]}
      />
      <Tabs
        variant="progress"
        label="Collection progress"
        items={[
          { value: "notes", label: "Notes", progress },
          { value: "photos", label: "Photos", progress: 0.75 },
          { value: "files", label: "Files", progress: 0.2 },
        ]}
      />
      <div className="ui-between">
        <Tabs
          variant="minimal"
          label="Time range"
          items={[
            { value: "week", label: "Week" },
            { value: "month", label: "Month" },
            { value: "year", label: "Year" },
          ]}
        />
        <Button
          variant="ghost"
          size="sm"
          disabled={progress >= 1}
          onClick={() => setProgress((v) => Math.min(1, v + 0.2))}
        >
          Advance notes
        </Button>
      </div>
    </div>
  );
}
