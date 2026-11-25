import * as React from "react";
import { Search } from "lucide-react";
import { Command } from "@/components/ui/command";
import { InputGroup } from "@/components/ui/input-group";
import { CommandExample } from "./command-example";

type Action = { id: string; label: string; content: string };
const actions: Action[] = [
  { id: "recap", label: "Meeting recap", content: "Turn these notes into a concise meeting recap." },
  { id: "weekly", label: "Weekly update", content: "Write a clear weekly update with progress and next steps." },
  { id: "rewrite", label: "Rewrite clearly", content: "Rewrite this draft in direct language and preserve its meaning." },
];

/** Inline picker for inserting a saved instruction into the current draft. */
export function CommandInlineDemo() {
  const [query, setQuery] = React.useState("");
  const [selection, setSelection] = React.useState("");
  const results = actions.filter((item) => !query.trim() || item.label.toLowerCase().includes(query.trim().toLowerCase()));
  return <div data-demo-id="command-inline">
    <CommandExample onOpen={() => setQuery("")} title="Choose an action" triggerLabel="Open actions" selection={selection}>{(close) => <>
      <Command.Root items={results} filter={null} itemToStringValue={(item) => item.label} value={query} onValueChange={(value, event) => { if (event.reason !== "item-press") setQuery(value); }}>
        <Command.Content>
          <Command.Search><InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon><Command.Input aria-label="Search actions" placeholder="Search actions…" value={query} onChange={(event) => setQuery(event.target.value)} /></Command.Search>
          <Command.List aria-label="Actions">
            {results.map((item) => <Command.Item key={item.id} value={item} onClick={() => { setSelection(item.label); close(); }}><Command.ItemLabel>{item.label}</Command.ItemLabel></Command.Item>)}
            <Command.Empty>No actions match your search.</Command.Empty>
          </Command.List>
        </Command.Content>
      </Command.Root>
    </>}</CommandExample>
  </div>;
}

export default CommandInlineDemo;
