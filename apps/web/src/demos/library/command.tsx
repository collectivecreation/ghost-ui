import * as React from "react";
import { Search } from "lucide-react";
import { Command } from "@/components/ui/command";
import { InputGroup } from "@/components/ui/input-group";
import { SAVED_PROMPTS } from "./command-data";
import { CommandBasicDemo } from "./command-basic";
import { CommandLayerDemo } from "./command-layer";
import { CommandPreviewDemo } from "./command-preview";
import "./command-demo.css";

export { CommandBasicDemo, CommandLayerDemo, CommandPreviewDemo };
export { SAVED_PROMPTS } from "./command-data";
export type { SavedPrompt } from "./command-data";

/** Compact three-row specimen used by the component gallery. */
export function CommandThumbnailDemo() {
  const [query, setQuery] = React.useState("");
  const results = SAVED_PROMPTS.filter((prompt) => !query.trim() || prompt.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <div data-demo-id="command-thumbnail" className="ui-command-thumbnail">
    <Command.Root items={results} filter={null} itemToStringValue={(prompt) => prompt.title} value={query} onValueChange={(value, details) => { if (details.reason !== "item-press") setQuery(value); }}>
      <Command.Search>
        <InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon>
        <Command.Input aria-label="Search saved prompts" placeholder="Search prompts…" value={query} onChange={(event) => setQuery(event.target.value)} />
      </Command.Search>
      <Command.List aria-label="Saved prompts">
        {results.filter((prompt) => !prompt.disabled).slice(0, 3).map((prompt) => <Command.Item key={prompt.id} value={prompt}><Command.ItemLabel>{prompt.title}</Command.ItemLabel></Command.Item>)}
        <Command.Empty>No saved prompts match your search.</Command.Empty>
      </Command.List>
    </Command.Root>
  </div>;
}

/** One main specimen; distinct compositions live in the examples. */
export default function CommandDemo() {
  return <CommandBasicDemo />;
}
