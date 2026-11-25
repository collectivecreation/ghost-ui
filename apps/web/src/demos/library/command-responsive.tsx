import * as React from "react";
import { Button } from "@/components/ui/button";
import { Command } from "@/components/ui/command";

const prompts = ["Meeting recap", "Weekly update", "Rewrite clearly"];

export default function CommandResponsiveDemo() {
  const [open, setOpen] = React.useState(false);
  const [selection, setSelection] = React.useState("");
  return (
    <Command.Dialog open={open} onOpenChange={setOpen}>
      <Command.Trigger render={<Button variant="outline" />}>
        {selection || "Choose a prompt"}
      </Command.Trigger>
      <Command.Portal>
        <Command.Backdrop />
        <Command.Viewport>
          <Command.Popup>
            <Command.Title className="ui-sr-only">Choose a prompt</Command.Title>
            <Command.Root items={prompts}>
              <Command.Search>
                <Command.Input aria-label="Search prompts" placeholder="Search prompts…" />
                <Command.Close render={<Button variant="ghost" size="sm" />}>Close</Command.Close>
              </Command.Search>
              <Command.List aria-label="Saved prompts">
                <Command.Collection>{(prompt) => (
                  <Command.Item key={prompt} value={prompt} onClick={() => { setSelection(prompt); setOpen(false); }}>
                    <Command.ItemLabel>{prompt}</Command.ItemLabel>
                  </Command.Item>
                )}</Command.Collection>
                <Command.Empty>No prompts match your search.</Command.Empty>
              </Command.List>
            </Command.Root>
          </Command.Popup>
        </Command.Viewport>
      </Command.Portal>
    </Command.Dialog>
  );
}
