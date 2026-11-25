import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Menubar } from "@/components/ui/menubar";
import { Separator } from "@/components/ui/separator";

function Menu({ label, children }: { label: string; children: ReactNode }) {
  return <DropdownMenu.Root>
    <DropdownMenu.Trigger render={<Button variant="ghost" />}>{label}</DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Positioner>
        <DropdownMenu.Popup aria-label={`${label} options`}>{children}</DropdownMenu.Popup>
      </DropdownMenu.Positioner>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>;
}

function Choices({ value, onChange, options }: { value: string; onChange: (value: string) => void; options: string[] }) {
  return <DropdownMenu.RadioGroup value={value} onValueChange={onChange}>
    {options.map(option => <DropdownMenu.RadioItem key={option} value={option}>
      <span>{option}</span>
      <DropdownMenu.RadioItemIndicator><Check aria-hidden="true" /></DropdownMenu.RadioItemIndicator>
    </DropdownMenu.RadioItem>)}
  </DropdownMenu.RadioGroup>;
}

export default function Demo() {
  const [tone, setTone] = useState("Professional");
  const [format, setFormat] = useState("Paragraphs");
  const [language, setLanguage] = useState("English");

  return <Menubar aria-label="AI response preferences">
    <Menu label="Tone"><Choices value={tone} onChange={setTone} options={["Professional", "Casual"]} /></Menu>
    <Menu label="Format"><Choices value={format} onChange={setFormat} options={["Paragraphs", "Bullet points"]} /></Menu>
    <Separator orientation="vertical" aria-hidden="true" />
    <Menu label="Language"><Choices value={language} onChange={setLanguage} options={["English", "Indonesian"]} /></Menu>
  </Menubar>;
}
