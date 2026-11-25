import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { ALargeSmall, Type } from "lucide-react";
import {
  LineHeight,
  SquarePaddingHorizontal,
  GapVertical,
} from "./typeset-icons";
import { TooltipHint } from "@/components/ui/tooltip";
import { Collapsible } from "@/components/ui/collapsible";
import { Snippet } from "@/components/ui/snippet";
import { Table } from "@/components/ui/table";
import { Toolbar } from "@/components/ui/toolbar";
import { Button } from "@/components/ui/button";
import { LayerCard } from "@/components/ui/layer-card";
import { Select } from "@/components/ui/select";
import "./theme-reference.css";

const defaults = {
  size: "16",
  leading: "1.7",
  measure: "64",
  flow: "1.35",
  font: "plex",
};
const fonts: Record<string, string> = {
  plex: '"IBM Plex Sans", sans-serif',
  dm: '"DM Sans", sans-serif',
  inter: '"Inter", sans-serif',
  jakarta: '"Plus Jakarta Sans", sans-serif',
};
const fontOptions = [
  ["plex", "IBM Plex Sans"],
  ["dm", "DM Sans"],
  ["inter", "Inter"],
  ["jakarta", "Plus Jakarta Sans"],
] as const;
type Options = readonly (readonly [string, string])[];

function Control({
  id,
  label,
  icon,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  value: string;
  options: Options;
  onChange: (value: string) => void;
}) {
  return (
    <div className="typeset-control" data-fill={label === "Font" || undefined}>
      <Select.Root
        value={value}
        onValueChange={(value) => value && onChange(value)}
      >
        <TooltipHint content={label}>
          <Toolbar.Button
            render={
              <Select.Trigger
                className="typeset-control__select"
                compact={label !== "Font"}
                leadingIcon={icon}
                style={label === "Font" ? { width: "100%" } : undefined}
              />
            }
            id={id}
            aria-label={label}
          >
            <Select.Value>
              {options.find((option) => option[0] === value)?.[1]}
            </Select.Value>
            <Select.Icon className="typeset-control__chevron" />
          </Toolbar.Button>
        </TooltipHint>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              {options.map(([value, text]) => (
                <Select.Item value={value} key={value}>
                  <Select.ItemText>{text}</Select.ItemText>
                  <Select.ItemIndicator />
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}

function ScaleReference({ style }: { style: CSSProperties }) {
  const title = useId();
  return (
    <section className="typeset-reference" aria-labelledby={title}>
      <h3 id={title}>Type scale</h3>
      <p className="typeset-reference__note">
        H5 and H6 share a size. In the docs preset, larger body sizes also clamp
        lower headings to the body size.
      </p>
      <Table
        className="typeset-reference__table"
        layout="wrap"
        density="relaxed"
        tableProps={{
          "aria-label": "Type scale",
          style: { tableLayout: "fixed" },
        }}
        data-not-typeset
      >
        <colgroup>
          <col style={{ width: "50%" }} />
          <col style={{ width: "50%" }} />
        </colgroup>
        <Table.Header>
          <Table.Row hover={false}>
            <Table.Head scope="col">Element</Table.Head>
            <Table.Head scope="col">Preview</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {(
            [
              ["H1", <h1>Heading</h1>],
              ["H2", <h2>Heading</h2>],
              ["H3", <h3>Heading</h3>],
              ["H4", <h4>Heading</h4>],
              ["H5", <h5>Heading</h5>],
              ["H6", <h6>Heading</h6>],
              [
                "Paragraph",
                <p>
                  Paragraph text. A second sentence shows how lines wrap in a
                  reading measure.
                </p>,
              ],
              [
                "Link",
                <p>
                  <a href="#rhythm">Link text</a>
                </p>,
              ],
              [
                "Inline code",
                <p>
                  <code>Inline code</code>
                </p>,
              ],
              [
                "List",
                <ul>
                  <li>List item</li>
                  <li>List item</li>
                </ul>,
              ],
              ["Quote", <blockquote>Quote text.</blockquote>],
            ] as const
          ).map(([label, sample]) => (
            <Table.Row key={label} hover={false}>
              <Table.Head scope="row">{label}</Table.Head>
              <Table.Cell>
                <div
                  className="typeset-reference__sheet typeset typeset-docs"
                  style={style}
                >
                  {sample}
                </div>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    </section>
  );
}

export default function TypesetExample() {
  const [settings, setSettings] = useState(defaults);
  const id = useId();
  const update = (key: keyof typeof defaults, value: string) =>
    setSettings((current) => ({ ...current, [key]: value }));
  const style = {
    "--typeset-size": `${settings.size}px`,
    "--typeset-leading": settings.leading,
    "--typeset-flow": `${settings.flow}em`,
    "--typeset-font-body": fonts[settings.font],
    "--typeset-font-heading": fonts[settings.font],
    "--typeset-font-mono": '"SFMono-Regular", Consolas, monospace',
  } as CSSProperties;
  const css = `/* <article class="typeset typeset-docs reading-copy"> */\n.reading-copy {\n${Object.entries(
    style,
  )
    .map(([key, value]) => `  ${key}: ${value};`)
    .join(
      "\n",
    )}\n  max-width: ${settings.measure}ch; /* caller-owned width */\n}`;
  const control = (
    key: keyof typeof defaults,
    label: string,
    icon: ReactNode,
    options: Options,
  ) => (
    <Control
      id={`${id}-${key}`}
      label={label}
      icon={icon}
      value={settings[key]}
      options={options}
      onChange={(value) => update(key, value)}
    />
  );
  return (
    <div className="typeset-example" data-not-typeset>
      <ScaleReference style={style} />
      <section
        className="typeset-example__section"
        aria-labelledby={`${id}-reading`}
      >
        <h3 id={`${id}-reading`}>Reading style</h3>
        <p>Adjust the reading sample and compare the reference above.</p>
        <LayerCard
          className="typeset-example__card"
          variant="basic"
          primarySurface="card"
          secondaryPlacement="top"
        >
          <LayerCard.Secondary
            className="typeset-example__controls"
            data-not-typeset
          >
            <Toolbar.Root
              className="typeset-controls"
              aria-label="Reading style"
            >
              {control("font", "Font", <Type />, fontOptions)}
              {control(
                "size",
                "Text size",
                <ALargeSmall />,
                ["14", "16", "18", "20"].map((value) => [value, `${value}px`]),
              )}

              {control(
                "leading",
                "Line height",
                <LineHeight />,
                ["1.5", "1.7", "1.75", "1.9"].map((value) => [value, value]),
              )}
              {control(
                "measure",
                "Reading width",
                <SquarePaddingHorizontal />,
                ["48", "56", "64", "72"].map((value) => [value, `${value}ch`]),
              )}
              {control(
                "flow",
                "Block spacing",
                <GapVertical />,
                ["1", "1.25", "1.35", "1.5"].map((value) => [
                  value,
                  `${value}em`,
                ]),
              )}
            </Toolbar.Root>
          </LayerCard.Secondary>
          <LayerCard.Primary className="typeset-example__reader">
            <article
              className="typeset typeset-docs typeset-example__copy"
              style={{ ...style, maxWidth: `${settings.measure}ch` }}
            >
              <h3>Heading</h3>
              <p>
                Paragraph text. Change the text size, line height or reading
                width to compare how several lines fit together. The same values
                apply to the reference above.
              </p>
              <p>
                Paragraph text. Each new block follows the selected spacing.
                Headings, lists, links and code retain their semantic roles
                while the reading rhythm changes.
              </p>
              <ul>
                <li>List item</li>
                <li>List item</li>
              </ul>
              <p>
                <a href="#roles-theme">Link text</a> and{" "}
                <code>inline code</code>.
              </p>
              <blockquote>Quote text.</blockquote>
            </article>
            <div className="typeset-example__reset" data-not-typeset>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSettings(defaults)}
              >
                Reset
              </Button>
            </div>
          </LayerCard.Primary>
        </LayerCard>
        <Collapsible.Root
          className="typeset-example__config"
          variant="inline"
          expandedBackground={false}
          data-not-typeset
        >
          <Collapsible.Trigger>CSS configuration</Collapsible.Trigger>
          <Collapsible.Panel>
            <Snippet value={css} language="css" title="reading-copy.css" />
          </Collapsible.Panel>
        </Collapsible.Root>
      </section>
    </div>
  );
}
