import * as React from "react";
import { Search } from "lucide-react";
import { Kbd } from "@/components/ui/kbd";
import { Command } from "@/components/ui/command";
import { InputGroup } from "@/components/ui/input-group";
import { CommandExample } from "./command-example";

type Action = { id: string; title: string; content: string; shortcut?: string; group: "Saved prompts" | "Actions" };
type ActionGroup = { value: Action["group"]; items: Action[] };
const actions: Action[] = [
  { id: "recap", title: "Meeting recap", content: "Turn the notes into a meeting recap.", group: "Saved prompts" },
  { id: "weekly", title: "Weekly update", content: "Write a concise weekly update.", group: "Saved prompts" },
  { id: "rewrite", title: "Rewrite clearly", content: "Rewrite the draft in clear language.", group: "Saved prompts" },
  { id: "new", shortcut: "N", title: "Start a new chat", content: "Start a new chat.", group: "Actions" },
];

/** Groups related actions; the command list owns arrow and Enter navigation. */
export function CommandGroupsDemo() {
  const [query, setQuery] = React.useState("");
  const [selection, setSelection] = React.useState("");
  const results = actions.filter((item) => !query.trim() || item.title.toLowerCase().includes(query.trim().toLowerCase()));
  const groups: ActionGroup[] = (["Saved prompts", "Actions"] as const).map((value) => ({ value, items: results.filter((item) => item.group === value) })).filter((group) => group.items.length > 0);
  return <div data-demo-id="command-groups">
    <CommandExample onOpen={() => setQuery("")} title="Choose a saved prompt" triggerLabel="Open saved prompts" selection={selection}>{(close) => <>
      <Command.Root items={groups} filter={null} itemToStringValue={(item: Action) => item.title} value={query} onValueChange={(value, event) => { if (event.reason !== "item-press") setQuery(value); }}>
        <Command.Content>
          <Command.Search><InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon><Command.Input aria-label="Search actions" placeholder="Search prompts and actions…" value={query} onChange={(event) => setQuery(event.target.value)} /></Command.Search>
          <Command.List aria-label="Prompts and actions">
            {groups.map((group) => <React.Fragment key={group.value}>{group.value === "Actions" ? <Command.Separator /> : null}<Command.Group items={group.items}><Command.GroupLabel>{group.value}</Command.GroupLabel><Command.Collection>{(item: Action) => <Command.Item key={item.id} value={item} onClick={() => { setSelection(item.title); close(); }}><Command.ItemLabel>{item.title}</Command.ItemLabel>{item.shortcut ? <Command.Shortcut><Kbd>⌘</Kbd><Kbd>{item.shortcut}</Kbd></Command.Shortcut> : null}</Command.Item>}</Command.Collection></Command.Group></React.Fragment>)}
            <Command.Empty>No prompts or actions match your search.</Command.Empty>
          </Command.List>
        </Command.Content>
      </Command.Root>
    </>}</CommandExample>
  </div>;
}

export default CommandGroupsDemo;
