import { useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { LayerCard } from "@/components/ui/layer-card";
import { Tabs } from "@/components/ui/tabs";
import { Table } from "@/components/ui/table";
import { AnnotationFigure, AnnotationPart, AnnotationGap } from "./theme-annotations";
import "./theme-reference.css";

const palettes = ["neutral", "teal", "indigo", "fuchsia"] as const;
const paletteAnnotations = [
  { id: "text", label: "Text", token: "--foreground", detail: "Readable interface text.", sample: "--foreground", sampleText: "Aa", sampleKind: "ink" },
  { id: "description", label: "Description", token: "--muted-foreground", detail: "Supporting text.", sample: "--muted-foreground", sampleText: "Aa", sampleKind: "ink" },
  { id: "action", label: "Action", token: "--primary", detail: "Primary action color.", sample: "--primary", sampleKind: "fill" },
  { id: "secondary", label: "Secondary panel", token: "--secondary", detail: "Supporting panel surface.", sample: "--secondary", sampleKind: "fill" },
] as const;

export default function ThemeExample() {
  const [palette, setPalette] = useState<(typeof palettes)[number]>("neutral");
  return <AnnotationFigure items={[...paletteAnnotations]} className="theme-reference__palette" data-demo-palette={palette} style={{ "--demo-primary": palette === "neutral" ? "var(--primary)" : `var(--color-${palette}-600)`, "--demo-secondary": palette === "neutral" ? "var(--secondary)" : `var(--color-${palette}-200)`, "--demo-secondary-foreground": palette === "neutral" ? "var(--muted-foreground)" : "var(--color-neutral-700)" } as CSSProperties} controls={
    <Tabs.Root className="theme-reference__palette-tabs" variant="segmented" value={palette} onValueChange={value => setPalette(value as typeof palette)}>
      <Tabs.List aria-label="Palette">{palettes.map(value => <Tabs.Tab key={value} value={value}><span className="theme-reference__palette-swatch" aria-hidden="true" style={{ background: `var(--color-${value}-500)` }} />{value[0].toUpperCase() + value.slice(1)}</Tabs.Tab>)}</Tabs.List>
    </Tabs.Root>
  }>
      <div className="theme-reference__color-canvas" data-not-typeset>
        <LayerCard className="theme-reference__color-card" variant="basic" primarySurface="card" secondaryPlacement="bottom">
          <LayerCard.Primary className="theme-reference__color-primary">
            <AnnotationPart id="text"><h3>Title</h3></AnnotationPart>
            <AnnotationPart id="description"><p>Description</p></AnnotationPart>
            <AnnotationPart id="action"><Button variant="solid" className="theme-reference__action">Action</Button></AnnotationPart>
          </LayerCard.Primary>
          <LayerCard.Secondary className="theme-reference__color-secondary"><AnnotationPart id="secondary">Secondary label</AnnotationPart></LayerCard.Secondary>
        </LayerCard>
      </div>
  </AnnotationFigure>;
}

const surfaceAnnotations = [
  { id: "page", label: "Page", token: "--background-primary", detail: "Main page surface.", sample: "--background-primary", sampleKind: "fill" },
  { id: "quiet", label: "Quiet surface", token: "--background-primary-subtle", detail: "Quiet supporting surface.", sample: "--background-primary-subtle", sampleKind: "fill" },
  { id: "group", label: "Group surface", token: "--secondary", detail: "Grouped content surface.", sample: "--secondary", sampleKind: "fill" },
] as const;
export function BackgroundExample() {
  return <AnnotationFigure items={[...surfaceAnnotations]} className="theme-reference__surface-chart">
    <div className="theme-reference__surface-canvas" data-not-typeset>
      <AnnotationPart id="page" className="theme-reference__page">Page
        <AnnotationPart id="quiet" className="theme-reference__quiet">Quiet surface
          <AnnotationPart id="group" className="theme-reference__group">Group surface</AnnotationPart>
        </AnnotationPart>
      </AnnotationPart>
    </div>
  </AnnotationFigure>;
}

function SpacingField({ id, helper, hotspots = false }: { id: string; helper?: boolean; hotspots?: boolean }) {
  return <div className="theme-reference__field"><label htmlFor={id}>Field label</label><AnnotationGap id="label-input" token="--field-label-gap" hotspot={hotspots}/><Input id={id} variant="subtle" defaultValue="Input value" aria-describedby={helper ? `${id}-helper` : undefined} />{helper && <><AnnotationGap id="input-helper" token="--field-label-gap"/><span id={`${id}-helper`} className="theme-reference__helper">Input helper text</span></>}</div>;
}

const spacingAnnotations = [
  { id: "title-description", value: "8 px", label: "Title → description", token: "--gap-heading-desc", detail: "8 px separates the title and its description." },
  { id: "header-set", value: "24 px", label: "Header → set", token: "--gap-section", detail: "24 px separates the header and first set." },
  { id: "set-field", value: "6 px", label: "Set label → Field label", token: "--field-label-gap", detail: "6 px separates the set label and field label." },
  { id: "label-input", value: "6 px", label: "Field label → input", token: "--field-label-gap", detail: "6 px separates the field label and input." },
  { id: "input-helper", value: "6 px", label: "Input → helper", token: "--field-label-gap", detail: "6 px separates the input and helper text." },
  { id: "between-fields", value: "16 px", label: "Between fields", token: "--space-4", detail: "16 px separates the two fields in a set." },
  { id: "between-sets", value: "24 px", label: "Between sets", token: "--gap-section", detail: "24 px separates the two sets." },
  { id: "field-submit", value: "24 px", label: "Field → submit button", token: "--gap-section", detail: "24 px separates the last field and submit button." },
] as const;
export function SpacingExample() {
  return <AnnotationFigure items={[...spacingAnnotations]} className="theme-reference__spacing">
    <div className="theme-reference__form" data-not-typeset>
      <h3>Title</h3>
      <AnnotationGap id="title-description" token="--gap-heading-desc" />
      <p>Description</p>
      <AnnotationGap id="header-set" token="--gap-section" />
      <fieldset><legend>Set label</legend><AnnotationGap id="set-field" token="--field-label-gap"/><SpacingField id="spacing-input-one" helper hotspots />
        <AnnotationGap id="between-fields" token="--space-4"/><SpacingField id="spacing-input-two"/>
      </fieldset><AnnotationGap id="between-sets" token="--gap-section"/><fieldset><legend>Set label</legend><AnnotationGap id="set-field" token="--field-label-gap" hotspot={false}/><SpacingField id="spacing-input-three"/></fieldset>
      <AnnotationGap id="field-submit" token="--gap-section"/>
      <Button type="button" variant="solid">Submit</Button>
    </div>
  </AnnotationFigure>;
}

const radii = [["Small", "--radius-sm", 6], ["Medium", "--radius-md", 8], ["Large", "--radius-lg", 12], ["Extra large", "--radius-xl", 16]] as const;
export function ShapeExample() {
  return <div className="theme-reference theme-reference__shape">
    <section aria-label="Radius scale" className="theme-reference__radius-scale" data-not-typeset>
      <Table variant="ghost" layout="wrap" className="theme-reference__table" tableProps={{ "aria-label": "Radius scale" }}>
        <Table.Header><Table.Row><Table.Head widthMode="fill">Radius</Table.Head><Table.Head widthMode="fill">Value</Table.Head><Table.Head widthMode="fill">Example</Table.Head></Table.Row></Table.Header>
        <Table.Body>{radii.map(([label, token, size]) => <Table.Row key={token}>
          <Table.Head scope="row" widthMode="fill">{label}<code>{token}</code></Table.Head><Table.Cell widthMode="fill">{size} px</Table.Cell>
          <Table.Cell widthMode="fill"><span className="theme-reference__radius-tile" style={{ borderRadius: `var(${token})` }} /></Table.Cell>
        </Table.Row>)}</Table.Body>
      </Table>
    </section>

  </div>;
}

export function TypeExample() {
  const rows = [["Title", "20px"], ["Heading", "16px"], ["Description", "14px"], ["Label", "12px"], ["Input helper text", "10px"]] as const;
  return <div className="theme-reference theme-reference__type" data-not-typeset>
    <Table variant="ghost" layout="wrap" className="theme-reference__table theme-reference__type-table" tableProps={{ "aria-label": "Type and motion reference" }}>
      <Table.Header><Table.Row><Table.Head widthMode="fill">Style</Table.Head><Table.Head widthMode="fill">Size / weight</Table.Head><Table.Head widthMode="fill">Example</Table.Head></Table.Row></Table.Header>
      <Table.Body>{rows.map(([label, size]) => <Table.Row key={label}>
        <Table.Head scope="row" widthMode="fill">{label}</Table.Head><Table.Cell widthMode="fill" className="theme-reference__type-metadata">{size} / 400</Table.Cell><Table.Cell widthMode="fill"><span style={{ fontSize: size }}>{label}</span></Table.Cell>
      </Table.Row>)}</Table.Body>
    </Table>
  </div>;
}

export function StatesExample() {
  const states = ["Default", "Focus", "Error", "Disabled"] as const;
  return <div className="theme-reference theme-reference__states" data-not-typeset>
    <Table variant="ghost" layout="wrap" className="theme-reference__table" tableProps={{ "aria-label": "Focus and states" }}>
      <Table.Header><Table.Row><Table.Head widthMode="fill">State</Table.Head><Table.Head widthMode="fill">Example</Table.Head></Table.Row></Table.Header>
      <Table.Body>{states.map((state, index) => <Table.Row key={state}>
        <Table.Head scope="row" widthMode="fill"><span className="theme-reference__state-name">{state}</span></Table.Head><Table.Cell widthMode="fill">
          <Field.Root className="theme-reference__state-field" invalid={state === "Error" || undefined} disabled={state === "Disabled" || undefined}>
            <Field.Control id={`state-${index}`} aria-label={`${state} input`} defaultValue="Input value"/>
            {state === "Error" && <Field.Error match>Error message</Field.Error>}
          </Field.Root>
        </Table.Cell>
      </Table.Row>)}</Table.Body>
    </Table>
  </div>;
}
