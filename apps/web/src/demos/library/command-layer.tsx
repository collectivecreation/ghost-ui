import * as React from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command } from "@/components/ui/command";
import { InputGroup } from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import { CommandExample } from "./command-example";

type Prompt = { id: string; title: string; content: string };
const prompts: Prompt[] = [
  { id: "meeting", title: "Meeting recap", content: "Turn these meeting notes into a short recap. Start with the decision. Then list action items with an owner and due date.\n\nKeep unresolved questions separate. Do not invent details." },
  { id: "weekly", title: "Weekly update", content: "Write a weekly update with progress, next steps, and any blockers." },
  { id: "rewrite", title: "Rewrite clearly", content: "Rewrite this draft in clear, direct language. Keep the meaning and important details." },
];

export function CommandLayerDemo() {
  const [query, setQuery] = React.useState("");
  const [selection, setSelection] = React.useState("");
  const results = prompts.filter((prompt) => !query.trim() || prompt.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <div data-demo-id="command-layer" style={{ width: "100%" }}>
    <CommandExample onOpen={() => setQuery("")} title="Choose a saved prompt" triggerLabel="Open prompt layer" selection={selection} variant="layer">{(close) => <>
      <Command.Root items={results} filter={null} itemToStringValue={(prompt) => prompt.title} value={query} onValueChange={(value, details) => { if (details.reason !== "item-press") setQuery(value); }}>
        <Command.Content>
          <Command.Search><InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon><Command.Input aria-label="Search saved prompts" placeholder="Search prompts…" value={query} onChange={(event) => setQuery(event.target.value)} /><Command.Close render={<Button type="button" variant="ghost" size="xs" aria-label="Close command panel" />}><Kbd>Esc</Kbd></Command.Close></Command.Search>
          <Command.List aria-label="Saved prompts">
            {results.map((prompt) => <Command.Item key={prompt.id} value={prompt} onClick={() => { setSelection(prompt.title); close(); }}><Command.ItemLabel>{prompt.title}</Command.ItemLabel></Command.Item>)}
            <Command.Empty>No saved prompts match your search.</Command.Empty>
          </Command.List>
        </Command.Content>
        <Command.Footer><span><Kbd keyName="ArrowUp" /><Kbd keyName="ArrowDown" />Navigate</span><span><Kbd keyName="Enter" />Select</span></Command.Footer>
      </Command.Root>
    </>}</CommandExample>
  </div>;
}

export default CommandLayerDemo;
