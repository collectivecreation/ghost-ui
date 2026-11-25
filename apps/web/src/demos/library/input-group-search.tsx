import type { CSSProperties } from "react";
import { Search } from "lucide-react";
import { Command } from "@/components/ui/command";
import { InputGroup } from "@/components/ui/input-group";

const pages = ["Research assistant", "Evaluation plan", "Launch checklist"];

function SearchHeader({ style }: { style?: CSSProperties }) {
  return <Command.Root items={pages}>
    <Command.Inline style={{ width: 320, maxWidth: "100%", ...style }}>
      <InputGroup.Search>
        <InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon>
        <Command.Input aria-label="Search pages" placeholder="Search pages…" />
      </InputGroup.Search>
      <Command.List>{(page: string) => <Command.Item key={page} value={page}><Command.ItemLabel>{page}</Command.ItemLabel></Command.Item>}</Command.List>
      <Command.Empty>No pages found.</Command.Empty>
    </Command.Inline>
  </Command.Root>;
}

export default function SearchHeaderDemo() { return <SearchHeader />; }

export function ThemedSearchHeaderDemo() {
  return <SearchHeader style={{ "--search-control-height": "36px", "--search-padding-block": "8px" } as CSSProperties} />;
}
