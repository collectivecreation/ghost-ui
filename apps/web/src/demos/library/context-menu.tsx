import { useState } from "react";
import { ArrowRight, Check, ChevronRight, Copy, Download, FileText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContextMenu } from "@/components/ui/context-menu";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Link } from "@/components/ui/link";

type Example = "basic" | "groups" | "submenu" | "icons" | "checkbox" | "radio" | "destructive" | "long" | "mixed" | "fallback";

function download() {
  const url = URL.createObjectURL(new Blob(["Example content\n"], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "example.txt";
  link.click();
  queueMicrotask(() => URL.revokeObjectURL(url));
}

export default function Demo({ example = "basic" }: { example?: Example }) {
  const [details, setDetails] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [sort, setSort] = useState("Name");
  const [destination, setDestination] = useState("Research");
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState("");
  async function copy() {
    try { await navigator.clipboard.writeText("Example content"); setError(""); }
    catch { setError("Could not copy. Clipboard access is unavailable."); }
  }
  const basic = <>
    <ContextMenu.Item onClick={copy}>Copy text</ContextMenu.Item>
    <ContextMenu.Item onClick={download}>Download</ContextMenu.Item>
  </>;
  const content = example === "groups" ? <>
    <ContextMenu.Group><ContextMenu.GroupLabel>Actions</ContextMenu.GroupLabel>
      <ContextMenu.Item onClick={copy}>Copy text</ContextMenu.Item>
      <ContextMenu.Item onClick={download}>Download</ContextMenu.Item>
    </ContextMenu.Group>
    <ContextMenu.Separator />
    <ContextMenu.Group><ContextMenu.GroupLabel>Documentation</ContextMenu.GroupLabel>
      <ContextMenu.LinkItem href="#" onClick={event => event.preventDefault()} onAuxClick={event => event.preventDefault()} closeOnClick render={<Link variant="plain" icon={false} underline="none" />}>
        <span>Button</span><ArrowRight data-menu-trailing aria-hidden="true" />
      </ContextMenu.LinkItem>
      <ContextMenu.LinkItem href="#" onClick={event => event.preventDefault()} onAuxClick={event => event.preventDefault()} closeOnClick render={<Link variant="plain" icon={false} underline="none" />}>
        <span>Drawer</span><ArrowRight data-menu-trailing aria-hidden="true" />
      </ContextMenu.LinkItem>
    </ContextMenu.Group>
  </> : example === "submenu" ? <>
    <ContextMenu.Item onClick={copy}>Copy text</ContextMenu.Item>
    <ContextMenu.SubmenuRoot>
      <ContextMenu.SubmenuTrigger><span>Move to</span><ChevronRight aria-hidden="true" /></ContextMenu.SubmenuTrigger>
      <ContextMenu.Portal><ContextMenu.Positioner><ContextMenu.Popup aria-label="Move destination">
        <ContextMenu.RadioGroup value={destination} onValueChange={setDestination}>
          <ContextMenu.GroupLabel>Projects</ContextMenu.GroupLabel>
          {["Product", "Research", "Archive"].map(value => <ContextMenu.RadioItem key={value} value={value}>
            <span>{value}</span><ContextMenu.RadioItemIndicator><Check aria-hidden="true" /></ContextMenu.RadioItemIndicator>
          </ContextMenu.RadioItem>)}
        </ContextMenu.RadioGroup>
      </ContextMenu.Popup></ContextMenu.Positioner></ContextMenu.Portal>
    </ContextMenu.SubmenuRoot>
    <ContextMenu.Separator /><ContextMenu.Item onClick={download}>Download</ContextMenu.Item>
  </> : example === "checkbox" ? <ContextMenu.Group>
    <ContextMenu.GroupLabel>Show</ContextMenu.GroupLabel>
    <ContextMenu.CheckboxItem checked={details} onCheckedChange={setDetails}><span>File details</span><ContextMenu.CheckboxItemIndicator><Check aria-hidden="true" /></ContextMenu.CheckboxItemIndicator></ContextMenu.CheckboxItem>
    <ContextMenu.CheckboxItem checked={hidden} onCheckedChange={setHidden}><span>Hidden files</span><ContextMenu.CheckboxItemIndicator><Check aria-hidden="true" /></ContextMenu.CheckboxItemIndicator></ContextMenu.CheckboxItem>
  </ContextMenu.Group> : example === "radio" ? <ContextMenu.RadioGroup value={sort} onValueChange={setSort}>
    {["Name", "Last modified", "File type"].map(value => <ContextMenu.RadioItem key={value} value={value}><span>{value}</span><ContextMenu.RadioItemIndicator><Check aria-hidden="true" /></ContextMenu.RadioItemIndicator></ContextMenu.RadioItem>)}
  </ContextMenu.RadioGroup> : example === "icons" ? <>
    <ContextMenu.Item aria-keyshortcuts="Meta+c" onKeyDown={event => {
      if (event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.repeat && !event.nativeEvent.isComposing && event.key.toLowerCase() === "c") { event.preventDefault(); void copy(); }
    }} onClick={copy}><span>Copy text</span><Copy data-menu-trailing aria-hidden="true" /><KbdGroup style={{ marginInlineStart: 0 }}><Kbd variant="plain" keyName="Command" /><Kbd variant="plain">C</Kbd></KbdGroup></ContextMenu.Item>
    <ContextMenu.Item onClick={download}><span>Download</span><Download data-menu-trailing aria-hidden="true" /></ContextMenu.Item>
  </> : example === "destructive" ? <>
    <ContextMenu.Item disabled>Publish</ContextMenu.Item><ContextMenu.Separator />
    <ContextMenu.Item data-variant={deleted ? undefined : "destructive"} onClick={() => setDeleted(!deleted)}>
      <Trash2 aria-hidden="true" />{deleted ? "Restore entry" : "Delete entry"}
    </ContextMenu.Item>
  </> : example === "long" ? <>
    <ContextMenu.Item onClick={copy}>Copy the example content to paste into a document or message in another app</ContextMenu.Item>
    <ContextMenu.Item onClick={download}>Download a local plain-text copy of the example content for later reference</ContextMenu.Item>
  </> : example === "mixed" ? <>
    <ContextMenu.Item onClick={copy}>Copy summary</ContextMenu.Item>
    <ContextMenu.Item onClick={download}><FileText aria-hidden="true" /><span>Download source notes</span></ContextMenu.Item>
    <ContextMenu.LinkItem href="#" onClick={event => event.preventDefault()} onAuxClick={event => event.preventDefault()} closeOnClick render={<Link variant="plain" icon={false} underline="none" />}>
      <span>Open archive</span><ArrowRight data-menu-trailing aria-hidden="true" />
    </ContextMenu.LinkItem>
  </> : basic;
  return <div style={{ width: "100%", minWidth: 0 }}>
    <ContextMenu.Root><ContextMenu.Trigger tabIndex={0}>Right click anywhere in this area</ContextMenu.Trigger>
      <ContextMenu.Portal><ContextMenu.Positioner><ContextMenu.Popup aria-label="Context actions">{content}</ContextMenu.Popup></ContextMenu.Positioner></ContextMenu.Portal>
    </ContextMenu.Root>
    {example === "fallback" && <div style={{ display: "flex", justifyContent: "center", marginBlockStart: "var(--space-4)" }}>
      <DropdownMenu.Root><DropdownMenu.Trigger render={<Button variant="outline" />}>Actions</DropdownMenu.Trigger>
      <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup aria-label="Visible actions">
        <DropdownMenu.Item onClick={copy}>Copy text</DropdownMenu.Item><DropdownMenu.Item onClick={download}>Download</DropdownMenu.Item>
      </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
