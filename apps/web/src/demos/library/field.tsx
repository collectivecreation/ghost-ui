import { useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Field, type FieldPlacement } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup } from "@/components/ui/input-group";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export default function Demo({ placement = "top" }: { placement?: FieldPlacement }) {
  return <div style={{ width: 360, maxWidth: "100%" }}>
    <Field.Root placement={placement}>
      <Field.Label>Assistant name</Field.Label>
      <Input defaultValue="Research partner" />
      <Field.Description>Visible to everyone in this workspace.</Field.Description>
    </Field.Root>
  </div>;
}

export function Thumbnail() {
  return <div style={{ width: "min(100%, 312px)" }}>
    <Field.Root>
      <Field.Label>Assistant name</Field.Label>
      <Input defaultValue="Research partner" />
    </Field.Root>
  </div>;
}

export function SubtleExample() {
  return <Field.Root variant="subtle" style={{ width: 360, maxWidth: "100%" }}>
    <Field.Label>Project name</Field.Label>
    <Input defaultValue="Research notes" />
  </Field.Root>;
}

export function TitleExample() {
  const [value, setValue] = useState("Weekly review");
  return <Field.Root style={{ width: 360, maxWidth: "100%" }}>
    <Field.Label>Title</Field.Label>
    <Input value={value} onValueChange={setValue} />
  </Field.Root>;
}

export function RequiredExample() {
  return <div style={{ width: 360, maxWidth: "100%" }}>
    <Field.Root>
      <Field.Label required>Assistant name</Field.Label>
      <Input required defaultValue="Research partner" />
    </Field.Root>
  </div>;
}

export function OptionalExample() {
  return <div style={{ width: 360, maxWidth: "100%" }}>
    <Field.Root>
      <Field.Label optional>Assistant name</Field.Label>
      <Input defaultValue="Research partner" />
    </Field.Root>
  </div>;
}

export function DisabledExample() {
  return <div style={{ width: 360, maxWidth: "100%" }}>
    <Field.Root disabled>
      <Field.Label>Assistant name</Field.Label>
      <Input defaultValue="Research partner" />
    </Field.Root>
  </div>;
}

export function ValidationExample() {
  return <div style={{ width: 360, maxWidth: "100%" }}>
    <Field.Root validationMode="onBlur">
      <Field.Label required>Assistant name</Field.Label>
      <Input required defaultValue="Research partner" />
      <Field.Error match="valueMissing">Enter an assistant name.</Field.Error>
    </Field.Root>
  </div>;
}

export function LeftExample() {
  return <div style={{ width: 440, maxWidth: "100%" }}>
    <Field.Root placement="left">
      <Field.Label>Assistant name</Field.Label>
      <Input defaultValue="Research partner" />
    </Field.Root>
  </div>;
}

export function IftaExample() {
  return <div style={{ width: 360, maxWidth: "100%" }}>
    <Field.Root placement="ifta">
      <Field.Label>Assistant name</Field.Label>
      <Input defaultValue="Research partner" />
    </Field.Root>
  </div>;
}

export function IftaEmptyExample() {
  return <Field.Root placement="ifta" style={{ width: 360, maxWidth: "100%" }}><Field.Label>Assistant name</Field.Label><Input placeholder="Name your assistant" /></Field.Root>;
}

export function IftaAddonExample() {
  return <Field.Root placement="ifta" style={{ width: 360, maxWidth: "100%" }}><Field.Label>Workspace URL</Field.Label><InputGroup.Root><InputGroup.Control defaultValue="research" /><InputGroup.Addon>.ghost.ai</InputGroup.Addon></InputGroup.Root></Field.Root>;
}

export function IftaInvalidExample() {
  const [invalid, setInvalid] = useState(true);
  return <Field.Root placement="ifta" invalid={invalid} style={{ width: 360, maxWidth: "100%" }}><Field.Label>Assistant name</Field.Label><Input defaultValue="Research partner" onChange={() => setInvalid(false)} />{invalid && <Field.Error match>This assistant name is already in use.</Field.Error>}</Field.Root>;
}

export function IftaDisabledExample() {
  return <Field.Root placement="ifta" disabled style={{ width: 360, maxWidth: "100%" }}><Field.Label>Assistant name</Field.Label><Input defaultValue="Research partner" /></Field.Root>;
}

export function IftaDisabledSubtleExample() {
  return <Field.Root placement="ifta" variant="subtle" disabled style={{ width: 360, maxWidth: "100%" }}><Field.Label>Assistant name</Field.Label><Input defaultValue="Research partner" /></Field.Root>;
}

export function ReadOnlyExample() {
  return <Field.Root placement="ifta" style={{ width: 360, maxWidth: "100%" }}><Field.Label>Assistant name</Field.Label><Input defaultValue="Research partner" readOnly /></Field.Root>;
}

export function PlaceholderExample() {
  return <div style={{ width: 360, maxWidth: "100%" }}>
    <Field.Root placement="placeholder">
      <Field.Label>Search sources</Field.Label>
      <Input type="search" placeholder="Search sources" />
    </Field.Root>
  </div>;
}

export function TextareaExample() {
  return <div style={{ width: 360, maxWidth: "100%" }}>
    <Field.Root>
      <Field.Label>System instructions</Field.Label>
      <Field.Control render={<Textarea rows={3} style={{ minHeight: 100 }} defaultValue="Summarize the sources. Keep unresolved questions visible." />} />
    </Field.Root>
  </div>;
}

export function SelectExample() {
  const triggerId = useId();
  const choices = [
    { value: "short", label: "Short" },
    { value: "standard", label: "Standard" },
    { value: "detailed", label: "Detailed" },
  ];
  return <div style={{ width: 360, maxWidth: "100%" }}>
    <Field.Root>
      <Field.Label nativeLabel={false} render={<span />}>Response length</Field.Label>
      <Select.Root items={choices} defaultValue="standard">
        <Select.Trigger id={triggerId}>
          <Select.Value />
          <Select.Icon><ChevronDown size={14} aria-hidden="true" /></Select.Icon>
        </Select.Trigger>
        <Select.Portal><Select.Positioner><Select.Popup aria-label="Response lengths">
          {choices.map((choice) => <Select.Item key={choice.value} value={choice.value}>
            <Select.ItemText>{choice.label}</Select.ItemText>
            <Select.ItemIndicator><Check size={14} aria-hidden="true" /></Select.ItemIndicator>
          </Select.Item>)}
        </Select.Popup></Select.Positioner></Select.Portal>
      </Select.Root>
    </Field.Root>
  </div>;
}

export function ExternalValidationExample() {
  const [name, setName] = useState("Research partner");
  const [collision, setCollision] = useState(true);
  return <div style={{ width: 360, maxWidth: "100%" }}>
    <Field.Root invalid={collision}>
      <Field.Label>Assistant name</Field.Label>
      <Input value={name} onChange={(event) => { setName(event.currentTarget.value); setCollision(false); }} onBlur={() => setCollision(name.trim() === "Research partner")} />
      {collision ? <Field.Error match>This assistant name is already in use.</Field.Error> : null}
    </Field.Root>
  </div>;
}

export function FullWidthExample() {
  return <div style={{ display: "flex", width: "100%", maxWidth: 620 }}>
    <Field.Root fullWidth>
      <Field.Label>Assistant name</Field.Label>
      <Input defaultValue="Research partner" />
    </Field.Root>
  </div>;
}
