import { useEffect, useId, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { Accordion } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { useProgressTimer } from "@/components/ui/progress";
import { IconButton } from "@/components/ui/button";
import { Pause, Play, SkipForward } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent } from "@/components/ui/tooltip";
import "./progress-demo.css";

export type ProgressExample = "preview" | "bar" | "bar-composition" | "circle" | "circle-composition" | "clock" | "clock-composition" | "square" | "square-composition" | "background-static" | "background-processing" | "background-autoplay";
type Shape = "bar" | "circle" | "clock" | "square";
type Indicator = "clock" | "circle" | "bar" | "background";
type Project = { name: string; prefix: string; firstTask: number; indicator: Indicator; initial: boolean[] };

const projects: Project[] = [
  { name: "Project A", prefix: "A", firstTask: 1, indicator: "clock", initial: [true, false, false] },
  { name: "Project B", prefix: "B", firstTask: 1, indicator: "circle", initial: [true, true, false] },
  { name: "Project C", prefix: "C", firstTask: 2, indicator: "bar", initial: [false, false, false] },
  { name: "Project D", prefix: "D", firstTask: 3, indicator: "background", initial: [true, false, false] },
];

export default function ProgressDemo({ example = "preview" }: { example?: ProgressExample }) {
  if (example === "preview") return <ProgressVariantsDemo />;
  if (example === "background-static") return <StaticBackgroundDemo />;
  if (example === "background-processing") return <ProcessingBackgroundDemo />;
  if (example === "background-autoplay") return <AutoplayBackgroundDemo />;
  const shape = example.replace("-composition", "") as Shape;
  return example.endsWith("-composition") ? <ProgressComposition shape={shape} /> : <ProgressStates shape={shape} />;
}

function ProjectRow({ project, checked, open, onToggle }: {
  project: Project;
  checked: boolean[];
  open: boolean;
  onToggle: (index: number, value: boolean) => void;
}) {
  const max = checked.length;
  const completed = checked.filter(Boolean).length;
  const label = `${project.name} tasks`;
  const indicator = project.indicator === "clock"
    ? <Progress.Clock value={completed} max={max} label={label} showCount={false} tabIndex={-1} />
    : project.indicator === "circle"
      ? <Progress.Circle value={completed} max={max} label={label} showValue={false} size="sm" tabIndex={-1} />
      : project.indicator === "bar"
        ? <Progress.Root value={completed} max={max} aria-label={label} tabIndex={-1} className="web-progress-demo__bar web-progress-demo__bar--short"><Progress.Track><Progress.Indicator /></Progress.Track></Progress.Root>
        : null;
  const isBackground = project.indicator === "background";
  return <Accordion.Item
    value={project.name}
    className={`web-progress-demo__project${isBackground ? " web-progress-demo__project--background" : ""}`}
    style={isBackground ? { "--ui-progress-background-duration": "var(--motion-standard)" } as CSSProperties : undefined}
  >
    {isBackground ? <Progress.Background value={completed} max={max} label={label} /> : null}
    <Accordion.Header>
      <Accordion.Trigger aria-label={`${project.name}, ${completed} of ${max} tasks complete`}>
        <span className="web-progress-demo__row">
          <span className="web-progress-demo__project-label">{project.name}</span>
          {indicator}
          {!(isBackground && open) ? <span className="web-progress-demo__count">{completed} / {max}</span> : null}
        </span>
      </Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel>
      <div className="web-progress-demo__tasks">
        {checked.map((done, index) => <Checkbox.Row key={index}>
          <Checkbox.Root checked={done} onCheckedChange={value => onToggle(index, value === true)}>
            <Checkbox.Indicator />
          </Checkbox.Root>
          <span className="web-progress-demo__task-label" data-complete={done ? "true" : undefined}>Todo {project.prefix}{project.firstTask + index}</span>
        </Checkbox.Row>)}
      </div>
    </Accordion.Panel>
  </Accordion.Item>;
}

function ProgressProjects({ rows }: { rows: readonly Project[] }) {
  const [todos, setTodos] = useState<Record<string, boolean[]>>(() => Object.fromEntries(rows.map(project => [project.name, [...project.initial]])));
  const [open, setOpen] = useState<string[]>([]);
  return <Accordion.Root value={open} onValueChange={setOpen} className="web-progress-demo web-progress-demo--projects">
    {rows.map(project => <ProjectRow
      key={project.name}
      project={project}
      checked={todos[project.name]}
      open={open[0] === project.name}
      onToggle={(index, value) => setTodos(current => ({ ...current, [project.name]: current[project.name].map((state, i) => i === index ? value : state) }))}
    />)}
  </Accordion.Root>;
}

export function ProgressVariantsDemo() {
  return <ProgressProjects rows={projects} />;
}

export function Thumbnail() {
  return <ProgressProjects rows={projects.filter(project => project.indicator !== "circle")} />;
}

const draftLabel = "Draft sections";

function ExampleBar({ value = 3, label, showValue = false, valuePlacement = "label" }: { value?: number | null; label?: boolean; showValue?: boolean; valuePlacement?: "label" | "inline" }) {
  return <Progress.Root value={value} max={8} valuePlacement={valuePlacement} aria-label={draftLabel} className="web-progress-demo__bar">
    {label && <Progress.Label>{draftLabel}</Progress.Label>}
    {showValue ? <Progress.Value>{value === null ? () => "Processing…" : undefined}</Progress.Value> : null}
    <Progress.Track><Progress.Indicator /></Progress.Track>
  </Progress.Root>;
}

function ExampleDial({ shape, value = 3, label, showValue = false }: { shape: Exclude<Shape, "bar">; value?: number | null; label?: ReactNode; showValue?: boolean }) {
  return <div className="web-progress-demo__composition">
    {label}
    {shape === "circle"
      ? <Progress.Circle value={value} max={8} label={draftLabel} showValue={showValue} />
      : <Progress.Clock value={value} max={8} label={draftLabel} shape={shape === "square" ? "rounded-square" : "circle"} showCount={showValue} />}
  </div>;
}

const sampleValues = [0, 3, null, 8];

export function BarStates() {
  return <div className="web-progress-demo web-progress-demo--states web-progress-demo--bars">
    {sampleValues.map(value => <ExampleBar key={value ?? "processing"} value={value} showValue />)}
  </div>;
}

export function DialStates({ shape }: { shape: Exclude<Shape, "bar"> }) {
  return <div className="web-progress-demo web-progress-demo--states">
    {sampleValues.map(value => <ExampleDial key={value ?? "processing"} shape={shape} value={value} showValue />)}
  </div>;
}

export function BarComposition() {
  return <div className="web-progress-demo">
    <ExampleBar />
    <ExampleBar label />
    <ExampleBar label showValue />
    <ExampleBar label showValue valuePlacement="inline" />
  </div>;
}

export function DialComposition({ shape }: { shape: Exclude<Shape, "bar"> }) {
  return <div className="web-progress-demo">
    <ExampleDial shape={shape} />
    <ExampleDial shape={shape} label={<Label>{draftLabel}</Label>} />
    <ExampleDial shape={shape} label={<Label>{draftLabel}</Label>} showValue />
  </div>;
}

export function ProgressStates({ shape }: { shape: Shape }) {
  return shape === "bar" ? <BarStates /> : <DialStates shape={shape} />;
}

export function ProgressComposition({ shape }: { shape: Shape }) {
  return shape === "bar" ? <BarComposition /> : <DialComposition shape={shape} />;
}

/** The host receives pointer events; the Background overlay remains inert. */
function BackgroundCard({ value, max, label, children, ...props }: ComponentProps<typeof Card.Root> & { value: number | null; max: number; label: string }) {
  const [open, setOpen] = useState(false);
  const triggerId = useId();
  return <Tooltip.Root open={open} onOpenChange={setOpen} triggerId={triggerId}>
    <Tooltip.Trigger id={triggerId} delay={0} closeOnClick={false} onClick={() => setOpen(true)} render={
      <Card.Root tabIndex={0} {...props} className="web-progress-demo__card">
        <Progress.Background value={value} max={max} label={label} />
        {children}
      </Card.Root>
    } />
    <TooltipContent>{label}: {value === null ? "in progress" : `${Math.round(value / max * 100)}%`}</TooltipContent>
  </Tooltip.Root>;
}

export function StaticBackgroundDemo() {
  return <div className="web-progress-demo">
    <BackgroundCard value={3} max={8} label="Onboarding brief sections drafted">
      <div className="web-progress-demo__summary"><span>Onboarding brief</span><span className="web-progress-demo__counter">3 / 8</span></div>
    </BackgroundCard>
  </div>;
}

export function ProcessingBackgroundDemo() {
  return <div className="web-progress-demo">
    <BackgroundCard value={null} max={100} label="Processing research notes">
      <div className="web-progress-demo__summary"><span>Research notes</span><span className="web-progress-demo__counter">Processing…</span></div>
    </BackgroundCard>
  </div>;
}

const documents = [
  { id: "brief", title: "Onboarding brief" },
  { id: "research", title: "Research notes" },
  { id: "prototype", title: "First-run prototype" },
];

export function AutoplayBackgroundDemo() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(media.matches);
    const updateVisibility = () => setHidden(document.hidden);
    updateMotion(); updateVisibility();
    media.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => { media.removeEventListener("change", updateMotion); document.removeEventListener("visibilitychange", updateVisibility); };
  }, []);
  const item = documents[index];
  const next = () => setIndex(current => (current + 1) % documents.length);
  const value = useProgressTimer({ duration: 6000, active: !reducedMotion, paused: paused || hidden, resetKey: item.id, onComplete: next });
  return <div className="web-progress-demo">
    <BackgroundCard value={value} max={100} label={`Time until the next document after ${item.title}`} style={{ "--ui-progress-background-duration": "0ms" } as CSSProperties}>
      <div className="web-progress-demo__summary">
        <span>{item.title}</span>
        <div className="web-progress-demo__actions">
          <IconButton variant="ghost" size="icon-xs" aria-label={paused ? "Resume autoplay" : "Pause autoplay"} aria-pressed={paused} disabled={reducedMotion} icon={paused ? <Play /> : <Pause />} onClick={() => setPaused(current => !current)} />
          <IconButton variant="ghost" size="icon-xs" aria-label="Next document" icon={<SkipForward />} onClick={next} />
        </div>
        <span className="web-progress-demo__counter">{index + 1} / {documents.length}</span>
      </div>
    </BackgroundCard>
    {reducedMotion ? <p className="ui-caption">Autoplay is off because reduced motion is enabled.</p> : null}
  </div>;
}
