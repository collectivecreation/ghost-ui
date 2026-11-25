import { CommandExample } from "./command-example";
import { Search } from "lucide-react";
import { Command } from "@/components/ui/command";
import { InputGroup } from "@/components/ui/input-group";

/** An empty collection differs from a search that filters out existing items. */
export function CommandEmptyCollectionDemo() {
  return <div data-demo-id="command-empty-collection"><CommandExample title="Search saved prompts" triggerLabel="Open saved prompts">{() => <>
    <Command.Root items={[]}>
      <Command.Content>
        <Command.Search><InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon><Command.Input aria-label="Search saved prompts" placeholder="Search prompts…" /></Command.Search>
        <Command.List aria-label="Saved prompts"><Command.Empty>No saved prompts yet. Add one to use it here.</Command.Empty></Command.List>
      </Command.Content>
    </Command.Root>
  </>}</CommandExample></div>;
}

export default CommandEmptyCollectionDemo;
