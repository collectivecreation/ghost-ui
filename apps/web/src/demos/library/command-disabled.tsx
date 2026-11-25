import * as React from "react";
import { Search } from "lucide-react";
import { Command } from "@/components/ui/command";
import { InputGroup } from "@/components/ui/input-group";
import { CommandExample } from "./command-example";

const actions = [
  { id: "new", title: "Start a new chat", content: "Start a new chat.", disabled: false },
  { id: "delete", title: "Delete conversation", content: "Delete the current conversation.", disabled: true },
];

/** Disabled actions remain visible and Base UI skips them during navigation. */
export function CommandDisabledDemo() {
  const [query, setQuery] = React.useState("");
  const [selection, setSelection] = React.useState("");
  const results = actions.filter((item) => item.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <div data-demo-id="command-disabled">
    <CommandExample onOpen={() => setQuery("")} title="Choose a saved prompt" triggerLabel="Open saved prompts" selection={selection}>{(close) => <>
      <Command.Root items={results} filter={null} itemToStringValue={(item) => item.title} value={query} onValueChange={(value, event) => { if (event.reason !== "item-press") setQuery(value); }}>
        <Command.Content>
          <Command.Search><InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon><Command.Input aria-label="Search actions" placeholder="Search actions…" value={query} onChange={(event) => setQuery(event.target.value)} /></Command.Search>
          <Command.List aria-label="Actions">{results.map((item) => <Command.Item key={item.id} value={item} disabled={item.disabled} onClick={() => { if (!item.disabled) { setSelection(item.title); close(); } }}><Command.ItemLabel>{item.title}</Command.ItemLabel></Command.Item>)}<Command.Empty>No actions match your search.</Command.Empty></Command.List>
        </Command.Content>
      </Command.Root>
    </>}</CommandExample>
  </div>;
}

export default CommandDisabledDemo;
