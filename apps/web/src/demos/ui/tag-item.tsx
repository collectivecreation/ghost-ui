import { useState } from "react";
import { TagItem } from "@/components/ui/tag-item";

export default function TagItemPreview() {
  return <TagItem.Selectable value="research">Research</TagItem.Selectable>;
}

export function Thumbnail() {
  return <TagItem.Selectable value="research">Research</TagItem.Selectable>;
}

export function Outline() {
  return <TagItem.Selectable variant="outline" value="research">Research</TagItem.Selectable>;
}

function SurfaceDemo({ variant }: { variant: "subtle" | "underline" }) {
  const [visible, setVisible] = useState(true);
  return <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
    <TagItem.Selectable variant={variant} value="research" defaultChecked>Research</TagItem.Selectable>
    <TagItem.Selectable variant={variant} value="design">Design</TagItem.Selectable>
    {visible && <TagItem variant={variant} removeVisibility="always">Draft<TagItem.Remove aria-label="Remove Draft" onClick={() => setVisible(false)} /></TagItem>}
  </div>;
}

export function Subtle() { return <SurfaceDemo variant="subtle" />; }
export function BottomBorder() { return <SurfaceDemo variant="underline" />; }

export function BaseSize() {
  const [removed, setRemoved] = useState<string[]>([]);
  return <div style={{ display: "grid", gap: 12 }}>
    {(["xs", "sm", "base"] as const).map(size => <div key={size} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
      <TagItem.Selectable size={size} value={`research-${size}`}>Research</TagItem.Selectable>
      <TagItem.Selectable size={size} variant="outline" value={`product-${size}`}>Product</TagItem.Selectable>
      {!removed.includes(size) && <TagItem.Selectable size={size} value={`draft-${size}`} removeVisibility="always" removeLabel={`Remove ${size} draft`} onRemove={() => setRemoved(current => [...current, size])}>Draft</TagItem.Selectable>}
    </div>)}
  </div>;
}

export function IconPositions() {
  return <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
    <TagItem.Selectable size="base" variant="outline" value="research">Research</TagItem.Selectable>
    <TagItem.Selectable size="base" variant="outline" value="product" indicatorPlacement="trailing">Product</TagItem.Selectable>
  </div>;
}

export function WithoutIcons() {
  return <TagItem.Selectable size="base" variant="outline" value="research" indicator="none">Research</TagItem.Selectable>;
}

export function SelectedCheck() {
  return <TagItem.Selectable size="base" variant="outline" value="research" indicator="check" defaultChecked>Research</TagItem.Selectable>;
}

export function Controlled() {
  const [checked, setChecked] = useState(false);
  return <TagItem.Selectable checked={checked} onCheckedChange={setChecked} value="research">Research</TagItem.Selectable>;
}

export function RoleComparison() {
  const [draft, setDraft] = useState("");
  const [entered, setEntered] = useState("");
  const [removable, setRemovable] = useState(true);
  return <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, maxWidth: 560 }}>
    <TagItem variant="outline">Research</TagItem>
    <TagItem.Selectable value="design" defaultChecked variant="outline">Design</TagItem.Selectable>
    {removable && <TagItem variant="outline" removeVisibility="always">Draft<TagItem.Remove aria-label="Remove Draft" onClick={() => setRemovable(false)} /></TagItem>}
    <TagItem.Action disabled={removable} onClick={() => setRemovable(true)}>Restore draft</TagItem.Action>
    <TagItem.Input aria-label="Add a label" placeholder="Add label…" value={draft} onChange={event => setDraft(event.target.value)} onSubmit={() => { setEntered(draft.trim()); setDraft(""); }} />
    {entered && <TagItem variant="outline">{entered}</TagItem>}
  </div>;
}

export function Removable() {
  const [tags, setTags] = useState(["Research", "Product"]);
  return <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
    {tags.map(tag => <TagItem key={tag} size="base" variant="outline" removeVisibility="always">
      {tag}<TagItem.Remove aria-label={`Remove ${tag}`} onClick={() => setTags(current => current.filter(value => value !== tag))} />
    </TagItem>)}
  </div>;
}

export function SelectableRemoval() {
  const [tags, setTags] = useState(["Research", "Product"]);
  return <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
    {tags.map(tag => <TagItem.Selectable key={tag} value={tag} size="base" variant="outline"
      onRemove={() => setTags(current => current.filter(value => value !== tag))}>{tag}</TagItem.Selectable>)}
  </div>;
}

export function CustomEntry() {
  const [tags, setTags] = useState(["Research"]);
  const [draft, setDraft] = useState("");
  const addTag = () => {
    const tag = draft.trim();
    if (!tag) return;
    setTags(current => current.includes(tag) ? current : [...current, tag]);
    setDraft("");
  };
  return <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
    {tags.map(tag => <TagItem.Selectable key={tag} value={tag} variant="outline" defaultChecked
      onRemove={() => setTags(current => current.filter(value => value !== tag))}>{tag}</TagItem.Selectable>)}
    <TagItem.Input aria-label="Add a tag" placeholder="Add a tag…" value={draft} onChange={event => setDraft(event.target.value)} onSubmit={addTag} submitLabel="Add tag" />
  </div>;
}
