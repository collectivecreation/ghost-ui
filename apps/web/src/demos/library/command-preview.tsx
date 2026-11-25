import * as React from "react";
import { ArrowLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command } from "@/components/ui/command";
import { Dialog } from "@/components/ui/dialog";
import { InputGroup } from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import { CommandExample } from "./command-example";

type Prompt = { id: string; title: string; content: string };
const prompts: Prompt[] = [
  { id: "meeting", title: "Meeting recap", content: "Turn these meeting notes into a short recap. Start with the decision. Then list action items with an owner and due date. Keep unresolved questions separate. Do not invent details." },
  { id: "weekly", title: "Weekly update", content: "Write a weekly update with progress, next steps, and any blockers. Keep it concise and specific." },
  { id: "rewrite", title: "Rewrite clearly", content: "Rewrite this draft in clear, direct language. Keep the meaning and preserve every important detail." },
];

type Props = { mode?: "split" | "page" };
export function CommandPreviewDemo({ mode = "split" }: Props) {
  const [query, setQuery] = React.useState("");
  const [selection, setSelection] = React.useState("");
  const [highlighted, setHighlighted] = React.useState<Prompt | undefined>(prompts[0]);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const results = prompts.filter((prompt) => !query.trim() || prompt.title.toLowerCase().includes(query.trim().toLowerCase()));
  const activePrompt = results.find((prompt) => prompt.id === highlighted?.id);
  const activate = (prompt: Prompt) => { setHighlighted(prompt); setDetailOpen(true); };

  return <div data-demo-id="command-preview" style={{ width: "100%" }}>
    <CommandExample onOpen={() => { setQuery(""); setHighlighted(prompts[0]); setDetailOpen(false); }} title="Choose a saved prompt" triggerLabel="Open prompt panel" selection={selection} variant={mode === "page" ? "basic" : "preview"}>{(close) => <>
      <Command.Root items={results} filter={null} itemToStringValue={(prompt) => prompt.title} value={query} onValueChange={(value, details) => { if (details.reason !== "item-press") setQuery(value); }} onItemHighlighted={setHighlighted}>
        <Command.Layout mode={mode} detailOpen={detailOpen} onDetailOpenChange={setDetailOpen}>
          <Command.Panel>
            <Command.Search><InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon><Command.Input aria-label="Search prompts" placeholder="Search prompts…" value={query} onChange={(event) => setQuery(event.target.value)} /><Command.Close render={<Button type="button" variant="ghost" size="xs" aria-label="Close command panel" />}><Kbd>Esc</Kbd></Command.Close></Command.Search>
            <Command.Content>
              <Command.List aria-label="Saved prompts">
                {results.map((prompt) => <Command.Item key={prompt.id} value={prompt} onClick={() => activate(prompt)}><Command.ItemLabel>{prompt.title}</Command.ItemLabel></Command.Item>)}
                <Command.Empty>No saved prompts match your search.</Command.Empty>
              </Command.List>
            </Command.Content>
            <Command.Footer><span><Kbd keyName="ArrowUp" /><Kbd keyName="ArrowDown" />Navigate</span><span><Kbd keyName="Enter" />View details</span></Command.Footer>
          </Command.Panel>
          <Command.Preview aria-label="Selected prompt details">
            <div className="ui-command-preview__navigation"><Command.Back type="button"><ArrowLeft aria-hidden="true" />Back</Command.Back></div>
            {activePrompt && <Dialog.Header>
              <div><h2>{activePrompt.title}</h2><div className="ui-command-preview__meta">Saved prompt</div></div>
            </Dialog.Header>}
            <Dialog.Core><p>{activePrompt?.content ?? "Choose a matching prompt to see its details."}</p></Dialog.Core>
            <div className="ui-command-preview__actions"><Button type="button" variant="solid" disabled={!activePrompt} onClick={() => { if (activePrompt) { setSelection(activePrompt.title); close(); } }}>Use prompt</Button></div>
          </Command.Preview>
        </Command.Layout>
      </Command.Root>
    </>}</CommandExample>
  </div>;
}

export default CommandPreviewDemo;
