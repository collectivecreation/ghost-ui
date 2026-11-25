import * as React from "react";
import { Search } from "lucide-react";
import { Command } from "@/components/ui/command";
import { InputGroup } from "@/components/ui/input-group";
import { Loader } from "@/components/ui/loader";
import { CommandExample } from "./command-example";
import { SAVED_PROMPTS } from "./command-data";

export default function AsyncCommandDemo() {
  const [query, setQuery] = React.useState("");
  const [selection, setSelection] = React.useState("");
  const [response, setResponse] = React.useState({ query: "", items: SAVED_PROMPTS });
  const search = query.trim().toLowerCase();
  const pending = response.query !== search;
  const items = pending ? [] : response.items;
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setResponse({ query: search, items: SAVED_PROMPTS.filter((prompt) => prompt.title.toLowerCase().includes(search)) });
    }, search ? 400 : 0);
    return () => window.clearTimeout(timer);
  }, [search]);

  return <div style={{ display: "grid", gap: "var(--space-4)", width: "min(100%, 640px)" }}>
    <CommandExample onOpen={() => setQuery("")} title="Choose a saved prompt" triggerLabel="Open saved prompts" selection={selection}>{(close) => <>
      <Command.Root items={items} filter={null} value={query} onValueChange={(value, details) => { if (details.reason !== "item-press") setQuery(value); }} itemToStringValue={(prompt) => prompt.title}>
        <Command.Search>
          <InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon>
          <Command.Input aria-label="Search saved prompts asynchronously" placeholder="Search prompts…" />
        </Command.Search>
        <Command.List aria-label="Matching prompts" aria-busy={pending || undefined}>
          {items.map((prompt) => <Command.Item key={prompt.id} value={prompt} disabled={prompt.disabled} onClick={() => { setSelection(prompt.title); close(); }}><Command.ItemLabel>{prompt.title}</Command.ItemLabel></Command.Item>)}
          <Command.Status>{pending ? <><Loader size="sm" /><span>Searching prompts…</span></> : null}</Command.Status>
          {!pending && items.length === 0 ? <Command.Empty>No prompts match your search.</Command.Empty> : null}
        </Command.List>
      </Command.Root>
    </>}</CommandExample>
  </div>;
}
