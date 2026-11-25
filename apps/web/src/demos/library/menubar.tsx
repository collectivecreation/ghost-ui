import { useState, type ReactNode } from "react";
import { Check, ChevronRight, Copy, FilePlus2, Scissors } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Menubar } from "@/components/ui/menubar";

type Example = "gallery" | "icons" | "preferences" | "vertical" | "disabled";

function Menu({ label, children, disabled = false }: { label: string; children?: ReactNode; disabled?: boolean }) {
  return <DropdownMenu.Root disabled={disabled}><DropdownMenu.Trigger render={<Button variant="ghost" />}>{label}</DropdownMenu.Trigger>
    {children && <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup aria-label={`${label} commands`}>{children}</DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>}
  </DropdownMenu.Root>;
}
function Choice({ value }: { value: string }) {
  return <DropdownMenu.RadioItem value={value}><span>{value}</span><DropdownMenu.RadioItemIndicator><Check aria-hidden="true" /></DropdownMenu.RadioItemIndicator></DropdownMenu.RadioItem>;
}
export default function Demo({ example = "gallery" }: { example?: Example }) {
  const [showRuler, setShowRuler] = useState(true);
  const [showGuides, setShowGuides] = useState(false);
  const [size, setSize] = useState("Default");
  const nested = <DropdownMenu.SubmenuRoot><DropdownMenu.SubmenuTrigger>Insert <ChevronRight aria-hidden="true" /></DropdownMenu.SubmenuTrigger>
    <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup aria-label="Insert">
      <DropdownMenu.Item>Table</DropdownMenu.Item><DropdownMenu.Item>Image</DropdownMenu.Item><DropdownMenu.Item>Link</DropdownMenu.Item>
    </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
  </DropdownMenu.SubmenuRoot>;
  const preferences = <><DropdownMenu.Group><DropdownMenu.GroupLabel>Show</DropdownMenu.GroupLabel>
    <DropdownMenu.CheckboxItem checked={showRuler} onCheckedChange={setShowRuler}><span>Ruler</span><DropdownMenu.CheckboxItemIndicator><Check aria-hidden="true" /></DropdownMenu.CheckboxItemIndicator></DropdownMenu.CheckboxItem>
    <DropdownMenu.CheckboxItem checked={showGuides} onCheckedChange={setShowGuides}><span>Guides</span><DropdownMenu.CheckboxItemIndicator><Check aria-hidden="true" /></DropdownMenu.CheckboxItemIndicator></DropdownMenu.CheckboxItem>
  </DropdownMenu.Group><DropdownMenu.Separator /><DropdownMenu.Group><DropdownMenu.GroupLabel>Text size</DropdownMenu.GroupLabel>
    <DropdownMenu.RadioGroup value={size} onValueChange={setSize}>{["Small", "Default", "Large"].map(value => <Choice key={value} value={value} />)}</DropdownMenu.RadioGroup>
  </DropdownMenu.Group></>;
  const shortcuts = <><DropdownMenu.Item><Copy aria-hidden="true" /><span>Copy</span><KbdGroup><Kbd variant="plain" keyName="Command" /><Kbd variant="plain">C</Kbd></KbdGroup></DropdownMenu.Item>
    <DropdownMenu.Item><Scissors aria-hidden="true" /><span>Cut</span><KbdGroup><Kbd variant="plain" keyName="Command" /><Kbd variant="plain">X</Kbd></KbdGroup></DropdownMenu.Item>
    <DropdownMenu.Item><FilePlus2 aria-hidden="true" /><span>New</span><KbdGroup><Kbd variant="plain" keyName="Command" /><Kbd variant="plain">N</Kbd></KbdGroup></DropdownMenu.Item>
  </>;
  const menus: ReactNode = example === "vertical"
    ? <><Menu label="Workspace"><DropdownMenu.Item>Projects</DropdownMenu.Item><DropdownMenu.Item>Templates</DropdownMenu.Item></Menu><Menu label="Members"><DropdownMenu.Item>Directory</DropdownMenu.Item></Menu><Menu label="Settings">{preferences}</Menu></>
    : example === "disabled"
      ? <><Menu label="File" disabled /><Menu label="Edit" disabled /><Menu label="View" disabled /></>
      : <><Menu label="File"><DropdownMenu.Group><DropdownMenu.GroupLabel>Document</DropdownMenu.GroupLabel><DropdownMenu.Item>New</DropdownMenu.Item><DropdownMenu.Item>Open</DropdownMenu.Item></DropdownMenu.Group><DropdownMenu.Separator /><DropdownMenu.Group><DropdownMenu.GroupLabel>Recent</DropdownMenu.GroupLabel><DropdownMenu.Item>Research brief</DropdownMenu.Item><DropdownMenu.Item>Project plan</DropdownMenu.Item></DropdownMenu.Group></Menu><Menu label="Edit">{example === "icons" ? shortcuts : <><DropdownMenu.Item>New document</DropdownMenu.Item>{nested}</>}</Menu><Menu label="View">{preferences}</Menu><Menu label="More">{example === "icons" ? nested : shortcuts}</Menu></>;
  const label = example === "vertical" ? "Workspace commands" : example === "disabled" ? "Unavailable commands" : "Document commands";
  return <Menubar aria-label={label} orientation={example === "vertical" ? "vertical" : "horizontal"} disabled={example === "disabled"}>{menus}</Menubar>;
}
