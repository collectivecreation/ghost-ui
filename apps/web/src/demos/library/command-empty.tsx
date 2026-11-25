import { CommandExample } from "./command-example";
import * as React from "react";
import { Search } from "lucide-react";
import { Command } from "@/components/ui/command";
import { InputGroup } from "@/components/ui/input-group";

const items = [{ id: "recap", title: "Meeting recap" }, { id: "weekly", title: "Weekly update" }];

/** A no-results state from filtering a non-empty collection. */
export function CommandEmptyDemo() {
  const [query, setQuery] = React.useState("travel plan");
  const results = items.filter((item) => item.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <div data-demo-id="command-empty"><CommandExample onOpen={() => setQuery("")} title="Search saved prompts" triggerLabel="Open saved prompts">{() => <>
    <Command.Root items={results} filter={null} itemToStringValue={(item) => item.title} value={query} onValueChange={(value, event) => { if (event.reason !== "item-press") setQuery(value); }}>
      <Command.Content>
        <Command.Search><InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon><Command.Input aria-label="Search saved prompts" value={query} onChange={(event) => setQuery(event.target.value)} /></Command.Search>
        <Command.List aria-label="Saved prompts">{results.map((item) => <Command.Item key={item.id} value={item}><Command.ItemLabel>{item.title}</Command.ItemLabel></Command.Item>)}<Command.Empty>No prompts match “{query}”.</Command.Empty></Command.List>
      </Command.Content>
    </Command.Root>
  </>}</CommandExample></div>;
}

export default CommandEmptyDemo;
