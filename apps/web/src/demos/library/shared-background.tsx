import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SharedBackground } from "@/components/ui/shared-background";

const ROWS = [
  { id: "inbox", title: "Inbox" },
  { id: "drafts", title: "Drafts" },
  { id: "sent", title: "Sent" },
  { id: "archive", title: "Archive" },
];

export default function Demo({ presentation = "surface" }: { presentation?: "surface" | "line" | "line-combined" }) {
  const [current, setCurrent] = useState<(typeof ROWS)[number]["id"]>("inbox");

  return (
    <SharedBackground as="ul" aria-label="Mail folders" presentation={presentation} surface="secondary-hover" inset={0} style={{ width: "calc(3 * var(--space-12))", maxWidth: "100%" }}>
      {ROWS.map((row) => (
        <li key={row.id}>
          <Button
            type="button"
            variant="ghost"
            aria-pressed={current === row.id}
            data-active={current === row.id ? "" : undefined}
            onClick={() => setCurrent(row.id)}
            style={{
              justifyContent: "flex-start",
              width: "100%",
              minWidth: 0,
              textAlign: "start",
            }}
          >
            {row.title}
          </Button>
        </li>
      ))}
    </SharedBackground>
  );
}

export function HorizontalRowsExample() {
  const [current, setCurrent] = useState("Overview");
  return <SharedBackground as="ul" orientation="horizontal" aria-label="Project sections" inset={0} style={{ display: "flex", gap: 4, width: "100%", overflowX: "auto" }}>
    {["Overview", "Activity", "Research notes and findings", "Files"].map(label => <li key={label} style={{ display: "flex", maxWidth: 132, flex: "0 0 auto" }}>
      <Button variant="ghost" aria-pressed={current === label} data-active={current === label ? "" : undefined} onClick={() => setCurrent(label)} style={{ whiteSpace: "normal", lineHeight: "20px", height: "auto", minHeight: 44, paddingBlock: "var(--space-3)", alignSelf: "stretch" }}>{label}</Button>
    </li>)}
  </SharedBackground>;
}

export function NestedTargetsExample() {
  const listStyle = { listStyle: "none", margin: 0, padding: 0 } as const;
  const labelStyle = { paddingInline: "var(--space-3)", fontSize: "var(--font-size-caption)" };
  const [current, setCurrent] = useState("Inbox");
  return <SharedBackground as="ul" aria-label="Mail folders" targetSelector="[data-folder-row]" inset={0} style={{ width: "calc(3 * var(--space-12))", maxWidth: "100%" }}>
    <li><span className="ui-hint" style={labelStyle}>Favorites</span><ul style={listStyle}>
      {["Inbox", "Drafts"].map(label => <li key={label}><Button data-folder-row variant="ghost" aria-pressed={current === label} data-active={current === label ? "" : undefined} onClick={() => setCurrent(label)} style={{ width: "100%", justifyContent: "flex-start" }}>{label}</Button></li>)}
    </ul></li>
    <li><span className="ui-hint" style={labelStyle}>Folders</span><ul style={listStyle}>
      <li><Button data-folder-row variant="ghost" disabled style={{ width: "100%", justifyContent: "flex-start" }}>Shared archive</Button></li>
      <li><Button data-folder-row variant="ghost" aria-pressed={current === "Sent"} data-active={current === "Sent" ? "" : undefined} onClick={() => setCurrent("Sent")} style={{ width: "100%", justifyContent: "flex-start" }}>Sent</Button></li>
    </ul></li>
  </SharedBackground>;
}
