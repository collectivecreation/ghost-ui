import {useMemo, useState, type ReactNode} from "react";
import {Dot} from "lucide-react";
import {Tabs} from "@/components/ui/tabs";
import {TableOfContents as Outline} from "@/components/ui/table-of-contents";
import type {TableOfContentsItem} from "../docs/TableOfContents";
import {GoshMarker} from "./ReadingGosh";
import {DocumentationPreview, DocumentationPreviewGroup} from "../docs/DocumentationPreview";
import "./contents.css";

type ContentsExample = {id: string; label: string; preview?: ReactNode};

export function outlineLabels(items:TableOfContentsItem[], examples:ContentsExample[], activeExampleId?: string) {
  return items.map(item => {
    const example = examples.find(candidate => candidate.id === item.id);
    return {...item, label: item.label, trailing: example?.preview ? <span className="workspace-gosh-marker"><GoshMarker active={item.id===activeExampleId}/><span className="ui-sr-only">{item.id===activeExampleId?"Current preview":"Preview available"}</span></span> : undefined};
  });
}

export function PageContents({
  items,
  examples,
  current = "On this page",
  sectionId,
  selected,
  chooseTarget,
  sourceContext = false,
  activeExampleId,
}: {
  items: TableOfContentsItem[];
  examples?: ContentsExample[];
  current?: string;
  sectionId?: string;
  selected?: ContentsExample;
  chooseTarget: (id: string) => void;
  sourceContext?: boolean;
  activeExampleId?: string;
}) {
  const [filter, setFilter] = useState(sourceContext ? "examples" : "all");
  // Parent components rebuild the examples array on every render; key the
  // derived outline on stable example ids so identical content keeps its
  // element identity instead of reallocating the tree on every scroll.
  const examplesKey = (examples ?? []).map(example => `${example.id}=${typeof example.label === "string" ? example.label : ""}`).join("\0");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stableExamples = useMemo(() => examples ?? [], [examplesKey]);
  const base = useMemo(
    () => filter === "examples" ? stableExamples.map(example => ({id: example.id, label: example.label, depth: 2})) : items,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filter, items, stableExamples],
  );
  const activeExample = sourceContext || filter === "examples" ? selected?.id : activeExampleId;
  const outlined = useMemo(() => outlineLabels(base, stableExamples, activeExample), [base, stableExamples, activeExample]);
  const panelHeader = useMemo(
    () => stableExamples.length ? <Tabs.Root value={filter} onValueChange={v => setFilter(String(v))} size="sm"><Tabs.List aria-label="Outline filter"><Tabs.Tab value="all">All sections</Tabs.Tab><Tabs.Tab value="examples">Examples · {stableExamples.length}</Tabs.Tab></Tabs.List></Tabs.Root> : undefined,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filter, examplesKey],
  );
  return (
    <DocumentationPreviewGroup>
    <Outline
      items={outlined}
      activeId={sourceContext || filter === "examples" ? selected?.id : sectionId}
      compact="popover"
      responsive={true}
      renderRow={(id, row) => {
        const example = stableExamples.find(candidate => candidate.id === id);
        return example?.preview ? <DocumentationPreview label={`${example.label} preview`} preview={example.preview}>{row}</DocumentationPreview> : row;
      }}
      label=""
      currentLabel={sourceContext ? selected?.label : current}
      leading={sourceContext ? null : <Dot className="website-header-section-divider" />}
      panelHeader={panelHeader}
      searchable
      panelTitle="On this page"
      onNavigate={(id, event) => {
        event?.preventDefault();
        chooseTarget(id);
      }}
    />
    </DocumentationPreviewGroup>
  );
}
