import { useId, useState } from "react";
import { TagGroup } from "@/components/ui/tag-group";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { ChevronDown } from "lucide-react";

export default function TagGroupPreview() {
  const labelId = useId();
  return <Field.Root style={{ width: 392, maxWidth: "100%" }}>
    <Field.Label id={labelId}>What are you working on?</Field.Label>
    <TagGroup aria-labelledby={labelId} name="interests" defaultValue={["design", "research"]}>
      <TagGroup.Item value="design">Product design</TagGroup.Item><TagGroup.Item value="engineering">Engineering</TagGroup.Item><TagGroup.Item value="research">Research</TagGroup.Item><TagGroup.Item value="writing">Writing</TagGroup.Item><TagGroup.Item value="data">Data</TagGroup.Item>
    </TagGroup>
  </Field.Root>;
}

export function ScrollableTags() {
  return <TagGroup layout="scroll" aria-label="Work interests" defaultValue={["design"]} style={{ width: 392, maxWidth: "100%" }}>
    <TagGroup.Item value="design">Product design</TagGroup.Item><TagGroup.Item value="engineering">Engineering</TagGroup.Item><TagGroup.Item value="research">Research</TagGroup.Item><TagGroup.Item value="writing">Writing</TagGroup.Item><TagGroup.Item value="data">Data</TagGroup.Item>
  </TagGroup>;
}

export function SubtleTags() {
  return <TagGroup variant="subtle" aria-label="Research topics" defaultValue={["product"]}>
    <TagGroup.Item value="product">Product</TagGroup.Item><TagGroup.Item value="engineering">Engineering</TagGroup.Item><TagGroup.Item value="research">Research</TagGroup.Item>
  </TagGroup>;
}

export function BottomBorderTags() {
  return <TagGroup variant="underline" aria-label="Research topics" defaultValue={["product"]}>
    <TagGroup.Item value="product">Product</TagGroup.Item><TagGroup.Item value="engineering">Engineering</TagGroup.Item><TagGroup.Item value="research">Research</TagGroup.Item>
  </TagGroup>;
}

export function Thumbnail() {
  return <TagGroup aria-label="Work interests" defaultValue={["design", "research"]} style={{ width: 272, maxWidth: "100%" }}>
    <TagGroup.Item value="design">Product design</TagGroup.Item><TagGroup.Item value="engineering">Engineering</TagGroup.Item><TagGroup.Item value="research">Research</TagGroup.Item><TagGroup.Item value="writing">Writing</TagGroup.Item>
  </TagGroup>;
}

export function SingleTag() {
  return <TagGroup type="single" aria-label="Starting point" name="start" defaultValue="research">
    <TagGroup.Item value="research">Research</TagGroup.Item><TagGroup.Item value="draft">Draft</TagGroup.Item><TagGroup.Item value="review">Review</TagGroup.Item>
  </TagGroup>;
}

export function LimitedTags() {
  const [selected, setSelected] = useState<string[]>(["Product design"]);
  return <div style={{ display: "grid", gap: 12, width: 392, maxWidth: "100%" }}>
    <TagGroup aria-label="Workspace labels" aria-describedby="tag-limit" value={selected} onValueChange={setSelected} max={3}>
      {["Product design", "Engineering", "Research", "Writing", "Data"].map((tag) => <TagGroup.Item key={tag} value={tag}>{tag}</TagGroup.Item>)}
    </TagGroup>
    <p id="tag-limit" style={{ margin: 0, color: "var(--muted-foreground)", fontSize: "var(--font-size-sm)" }}>Choose up to 3. {selected.length} selected.</p>
  </div>;
}

export function CustomTags() {
  const [custom, setCustom] = useState<string[]>([]);
  const options = ["Bug", "Feature", "Research", "Documentation", ...custom];
  const [selected, setSelected] = useState<string[]>(["Bug"]);
  const [draft, setDraft] = useState("");
  const addLabel = () => {
    const tag = draft.trim();
    if (!tag || selected.length >= 5) return;
    if (!options.includes(tag)) setCustom(current => [...current, tag]);
    setSelected(current => [...new Set([...current, tag])].slice(0, 5));
    setDraft("");
  };
  return <TagGroup aria-label="Project labels" value={selected} onValueChange={setSelected} max={5} style={{ width: 392, maxWidth: "100%" }}>
      {options.map(tag => <TagGroup.Item key={tag} value={tag} aria-description={custom.includes(tag) ? "Custom label" : undefined}
        onRemove={custom.includes(tag) ? () => {
          setCustom(current => current.filter(item => item !== tag));
          setSelected(current => current.filter(item => item !== tag));
        } : undefined} removeLabel={`Remove custom label ${tag}`}>{tag}</TagGroup.Item>)}
      <TagGroup.Input aria-label="Add a project label" placeholder="Add a label…" value={draft} onChange={event => setDraft(event.target.value)} disabled={selected.length >= 5} onSubmit={addLabel} submitLabel="Add project label" />
  </TagGroup>;
}

export function MoreOptions() {
  const [visible, setVisible] = useState(3);
  const options = ["Search", "Files", "Code", "Images", "Voice", "Data"];
  return <TagGroup aria-label="Assistant capabilities" defaultValue={["Search"]} style={{ width: 392, maxWidth: "100%" }}>
    {options.slice(0, visible).map(option => <TagGroup.Item key={option} value={option}>{option}</TagGroup.Item>)}
    {visible < options.length && <Button type="button" variant="outline" size="base" trailingIcon={<ChevronDown />} onClick={() => setVisible(count => Math.min(options.length, count + 3))}>
      {Math.min(3, options.length - visible)} more
    </Button>}
  </TagGroup>;
}

export function LeadingIcons() {
  return <TagGroup aria-label="Topics with leading icons" defaultValue={["research"]}>
    <TagGroup.Item value="research" indicator="plus">Research</TagGroup.Item>
    <TagGroup.Item value="engineering" indicator="plus">Engineering</TagGroup.Item>
    <TagGroup.Item value="writing" indicator="plus">Writing</TagGroup.Item>
  </TagGroup>;
}

export function TrailingIcons() {
  return <TagGroup aria-label="Topics with trailing icons" defaultValue={["research"]}>
    <TagGroup.Item value="research" indicator="plus" indicatorPlacement="trailing">Research</TagGroup.Item>
    <TagGroup.Item value="engineering" indicator="plus" indicatorPlacement="trailing">Engineering</TagGroup.Item>
    <TagGroup.Item value="writing" indicator="plus" indicatorPlacement="trailing">Writing</TagGroup.Item>
  </TagGroup>;
}

export function WithoutIcons() {
  return <TagGroup aria-label="Topics without icons" defaultValue={["research"]}>
    <TagGroup.Item value="research" indicator="none">Research</TagGroup.Item>
    <TagGroup.Item value="engineering" indicator="none">Engineering</TagGroup.Item>
  </TagGroup>;
}

export function DisabledTags() {
  return <TagGroup aria-label="Available interests" defaultValue={["research"]}>
    <TagGroup.Item value="research">Research</TagGroup.Item><TagGroup.Item value="engineering">Engineering</TagGroup.Item><TagGroup.Item value="data" disabled>Data · unavailable</TagGroup.Item>
  </TagGroup>;
}

export function LongTags() {
  return <TagGroup aria-label="Long interests" defaultValue={["strategy"]} style={{ width: 300, maxWidth: "100%" }}>
    <TagGroup.Item value="strategy">Product strategy and discovery</TagGroup.Item><TagGroup.Item value="engineering">Engineering</TagGroup.Item><TagGroup.Item value="workflows">AI-assisted research workflows</TagGroup.Item>
  </TagGroup>;
}
