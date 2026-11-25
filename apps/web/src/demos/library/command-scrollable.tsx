import * as React from "react";
import { Search } from "lucide-react";
import { Command } from "@/components/ui/command";
import { InputGroup } from "@/components/ui/input-group";
import { CommandExample } from "./command-example";

const prompts = ["Meeting recap", "Weekly update", "Rewrite clearly", "Project brief", "Release notes", "Customer response", "Research summary", "Decision record", "Interview notes", "Incident review", "Launch checklist", "Product comparison"].map((title, index) => ({ id: String(index), title, content: `Use the ${title.toLowerCase()} prompt with the current draft.` }));

/** Long result sets keep the search row in place while the list scrolls. */
export function CommandScrollableDemo() {
  const [query, setQuery] = React.useState("");
  const [selection, setSelection] = React.useState("");
  const results = prompts.filter((item) => !query.trim() || item.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <div data-demo-id="command-scrollable">
    <CommandExample onOpen={() => setQuery("")} title="Choose a saved prompt" triggerLabel="Open saved prompts" selection={selection}>{(close) => <>
      <Command.Root items={results} filter={null} itemToStringValue={(item) => item.title} value={query} onValueChange={(value, event) => { if (event.reason !== "item-press") setQuery(value); }}>
        <Command.Content>
          <Command.Search><InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon><Command.Input aria-label="Search saved prompts" placeholder="Search prompts…" value={query} onChange={(event) => setQuery(event.target.value)} /></Command.Search>
          <Command.List aria-label="Saved prompts">{results.map((item) => <Command.Item key={item.id} value={item} onClick={() => { setSelection(item.title); close(); }}><Command.ItemLabel>{item.title}</Command.ItemLabel></Command.Item>)}<Command.Empty>No saved prompts match your search.</Command.Empty></Command.List>
        </Command.Content>
      </Command.Root>
    </>}</CommandExample>
  </div>;
}

export default CommandScrollableDemo;
