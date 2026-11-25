import { useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { MODEL_OPTIONS, ModelSelect, type ModelOption } from "./model-select";
import "./select-examples.css";

type Choice = { value: string; label: string; description?: string; disabled?: boolean; reason?: string };

function ChoiceSelect({
  options,
  initial,
  compact = false,
  variant = "outline",
  alignItemWithTrigger = false,
  ariaLabel,
  className,
  scrollable = false,
}: {
  options: readonly Choice[];
  initial?: string | null;
  compact?: boolean;
  variant?: "outline" | "ghost";
  alignItemWithTrigger?: boolean;
  ariaLabel: string;
  className?: string;
  scrollable?: boolean;
}) {
  const [value, setValue] = useState<string | null>(initial ?? options[0]?.value ?? null);
  const itemList = options.map(({ value: itemValue, label }) => ({ value: itemValue, label }));
  return <Select.Root items={itemList} value={value} onValueChange={setValue}>
    <Select.Trigger compact={compact} variant={variant} className={className ?? (compact ? undefined : "select-demo__trigger")} aria-label={ariaLabel}>
      <Select.Value placeholder={`Choose ${ariaLabel.toLowerCase()}`} />
      <Select.Icon><ChevronDown size={14} aria-hidden="true" /></Select.Icon>
    </Select.Trigger>
    <Select.Portal><Select.Positioner alignItemWithTrigger={alignItemWithTrigger}>
      <Select.Popup aria-label={ariaLabel}>
        {scrollable ? <>
          <Select.ScrollUpArrow><ChevronUp aria-hidden="true" /></Select.ScrollUpArrow>
          <Select.List>{options.map((item) => <ChoiceItem key={item.value} item={item} />)}</Select.List>
          <Select.ScrollDownArrow><ChevronDown aria-hidden="true" /></Select.ScrollDownArrow>
        </> : options.map((item) => <ChoiceItem key={item.value} item={item} />)}
      </Select.Popup>
    </Select.Positioner></Select.Portal>
  </Select.Root>;
}

function ChoiceItem({ item }: { item: Choice }) {
  return <Select.Item className="select-demo__item" value={item.value} disabled={item.disabled}>
    <span className="select-demo__item-copy">
      <Select.ItemText>{item.label}</Select.ItemText>
      {item.description ? <span className="select-demo__description">{item.description}</span> : null}
      {item.reason ? <span className="select-demo__description">{item.reason}</span> : null}
    </span>
    <Select.ItemIndicator><Check size={14} aria-hidden="true" /></Select.ItemIndicator>
  </Select.Item>;
}

export function ModelSelection() {
  return <ModelSelect />;
}

export function GhostResponseLength() {
  return <ChoiceSelect variant="ghost" ariaLabel="Response length" initial="standard" options={[
    { value: "short", label: "Short" }, { value: "standard", label: "Standard" }, { value: "detailed", label: "Detailed" },
  ]} />;
}

export function OutlineResponseLength() {
  return <ChoiceSelect variant="outline" ariaLabel="Response length" initial="standard" options={[
    { value: "short", label: "Short" }, { value: "standard", label: "Standard" }, { value: "detailed", label: "Detailed" },
  ]} />;
}

export function CompactSort() {
  return <ChoiceSelect ariaLabel="Sort order" initial="recent" compact options={[
    { value: "recent", label: "Recent" }, { value: "oldest", label: "Oldest" },
  ]} />;
}

export function SelectedItemAlignment() {
  return <ChoiceSelect ariaLabel="Output format" initial="markdown" alignItemWithTrigger options={[
    { value: "text", label: "Plain text" }, { value: "markdown", label: "Markdown" }, { value: "json", label: "JSON" },
  ]} />;
}

const GROUPED_MODELS = [
  MODEL_OPTIONS[0],
  MODEL_OPTIONS[2],
  { value: "llama-3-3-70b", label: "Llama 3.3 70B" },
  { value: "qwen3-8b", label: "Qwen3 8B" },
] as const;

export function GroupedModels() {
  const [value, setValue] = useState<string | null>(MODEL_OPTIONS[0].value);
  return <Select.Root items={GROUPED_MODELS} value={value} onValueChange={setValue}>
    <Select.Trigger compact variant="ghost" aria-label="Model">
      <Select.Value />
      <Select.Icon><ChevronDown size={14} aria-hidden="true" /></Select.Icon>
    </Select.Trigger>
    <Select.Portal><Select.Positioner><Select.Popup aria-label="Available models">
      <Select.Group><Select.GroupLabel>Hosted</Select.GroupLabel>{GROUPED_MODELS.slice(0, 2).map((item) => <ChoiceItem key={item.value} item={item} />)}</Select.Group>
      <Select.Separator render={<Separator />} />
      <Select.Group><Select.GroupLabel>Local</Select.GroupLabel>{GROUPED_MODELS.slice(2).map((item) => <ChoiceItem key={item.value} item={item} />)}</Select.Group>
    </Select.Popup></Select.Positioner></Select.Portal>
  </Select.Root>;
}

const SOURCES = [
  { value: "documents", label: "Workspace documents" },
  { value: "drive", label: "Team drive" },
  { value: "issues", label: "Issue tracker" },
];

export function MultipleSources() {
  const [sources, setSources] = useState<string[]>([]);
  const labels = SOURCES.filter((item) => sources.includes(item.value)).map((item) => item.label);
  const summary = labels.length > 1 ? `${labels[0]} +${labels.length - 1}` : labels[0];
  return <Select.Root multiple items={SOURCES} value={sources} onValueChange={setSources}>
    <Select.Trigger aria-label="Sources" aria-description={labels.join(", ") || undefined} className="select-demo__wide-trigger">
      <Select.Value placeholder="Choose sources">{() => summary || "Choose sources"}</Select.Value>
      <Select.Icon><ChevronDown size={14} aria-hidden="true" /></Select.Icon>
    </Select.Trigger>
    <Select.Portal><Select.Positioner><Select.Popup aria-label="Sources">
      {SOURCES.map((item) => <Select.Item key={item.value} value={item.value}><Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator><Check size={14} aria-hidden="true" /></Select.ItemIndicator></Select.Item>)}
    </Select.Popup></Select.Positioner></Select.Portal>
  </Select.Root>;
}

type Workspace = { id: string; label: string; description: string };
const WORKSPACES: Workspace[] = [
  { id: "design", label: "Design team", description: "Product design and research" },
  { id: "platform", label: "Platform team", description: "Infrastructure and developer tools" },
];

export function WorkspaceObjectValue() {
  const [workspace, setWorkspace] = useState<Workspace | null>(WORKSPACES[0]);
  const items = WORKSPACES.map((item) => ({ value: item, label: item.label }));
  return <Select.Root name="workspace" items={items} value={workspace} onValueChange={setWorkspace}
    itemToStringLabel={(item) => item.label} itemToStringValue={(item) => item.id}
    isItemEqualToValue={(item, value) => item.id === value.id}>
    <Select.Trigger aria-label="Workspace" className="select-demo__wide-trigger"><Select.Value /><Select.Icon><ChevronDown size={14} aria-hidden="true" /></Select.Icon></Select.Trigger>
    <Select.Portal><Select.Positioner><Select.Popup aria-label="Workspaces">
      {WORKSPACES.map((item) => <Select.Item key={item.id} value={item} className="select-demo__item">
        <span className="select-demo__item-copy"><Select.ItemText>{item.label}</Select.ItemText><span className="select-demo__description">{item.description}</span></span>
        <Select.ItemIndicator><Check size={14} aria-hidden="true" /></Select.ItemIndicator>
      </Select.Item>)}
    </Select.Popup></Select.Positioner></Select.Portal>
  </Select.Root>;
}

const LANGUAGES = ["English", "Arabic", "Chinese", "Dutch", "French", "German", "Hindi", "Indonesian", "Italian", "Japanese", "Korean", "Portuguese", "Spanish", "Swahili", "Turkish", "Vietnamese"].map((label) => ({ value: label.toLowerCase(), label }));

export function ScrollableLanguage() {
  return <ChoiceSelect ariaLabel="Response language" initial="english" options={LANGUAGES} scrollable />;
}

export function DisabledSelect() {
  return <ModelSelect disabled />;
}

export function DisabledOption() {
  return <ChoiceSelect ariaLabel="Export format" initial="text" options={[
    { value: "text", label: "Plain text" },
    { value: "pdf", label: "PDF", disabled: true, reason: "Available on paid workspaces" },
    { value: "markdown", label: "Markdown" },
  ]} />;
}

export function RequiredInvalid() {
  const [workspace, setWorkspace] = useState<string | null>(null);
  const choices = [{ value: "personal", label: "Personal" }, { value: "design", label: "Design team" }];
  return <Field.Root invalid={workspace === null} className="select-demo__field">
    <Field.Label>Workspace</Field.Label>
    <Select.Root items={choices} value={workspace} onValueChange={setWorkspace} required name="workspace">
      <Select.Trigger><Select.Value placeholder="Choose a workspace" /><Select.Icon><ChevronDown size={14} aria-hidden="true" /></Select.Icon></Select.Trigger>
      <Select.Portal><Select.Positioner><Select.Popup aria-label="Workspaces">{choices.map(item => <ChoiceItem key={item.value} item={item} />)}</Select.Popup></Select.Positioner></Select.Portal>
    </Select.Root>
    {workspace === null && <Field.Error match>Choose a workspace to continue.</Field.Error>}
  </Field.Root>;
}

const LONG_OPTIONS: readonly ModelOption[] = [
  { value: "llama-long", label: "Llama 3.3 70B Instruct · Research workstation" },
  { value: "qwen-long", label: "Qwen3 8B · Development workstation" },
];

export function LongContent() {
  const [value, setValue] = useState<string | null>(LONG_OPTIONS[0].value);
  return <ModelSelect options={LONG_OPTIONS} value={value} onValueChange={setValue} />;
}

export function NoOptions() {
  return <div className="select-demo__empty">
    <Select.Root items={[]} value={null} disabled>
      <Select.Trigger aria-label="Workspace model" className="select-demo__trigger"><Select.Value placeholder="No models available" /><Select.Icon><ChevronDown size={14} aria-hidden="true" /></Select.Icon></Select.Trigger>
    </Select.Root>
    <p className="select-demo__summary">Add a model to this workspace to continue.</p>
  </div>;
}

const EXAMPLES = {
  model: ModelSelection,
  ghost: GhostResponseLength,
  compact: CompactSort,
  "model-disabled": DisabledSelect,
  "model-long": LongContent,
  "response-length": OutlineResponseLength,
  "selected-alignment": SelectedItemAlignment,
  "grouped-models": GroupedModels,
  "multiple-sources": MultipleSources,
  "workspace-object": WorkspaceObjectValue,
  "scrollable-language": ScrollableLanguage,
  "disabled-option": DisabledOption,
  "required-invalid": RequiredInvalid,
  "no-options": NoOptions,
} satisfies Record<string, () => ReactNode>;

export default function Demo({ example = "model" }: { example?: keyof typeof EXAMPLES }) {
  const Example = EXAMPLES[example];
  return <Example />;
}
