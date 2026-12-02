import componentAliases from "../lib/component-aliases.json";
import { useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Command } from "@/components/ui/command";
import { InputGroup } from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import { Loader } from "@/components/ui/loader";
import { Search } from "lucide-react";
import { COMPONENT_SECTIONS, DOCS, DOC_GROUPS, LIBRARIES } from "../inventory";
import type { SearchHit } from "./search-contract";
import { brandPages } from "../brand/model";
import { PageActionIcon } from "./page-action-icons";
import "./command-discovery.css";
import pageSummaries from "./page-summaries.generated.json";

import { catalogOverviews, canonicalCatalogHref, componentPath, guidePath } from "../lib/catalog-paths";
import { discoveryRank } from "./discovery-rank";
import { SITE_DESCRIPTION } from "../site";

interface Result { id: string; label: string; url: string; group: string; description?: string; aliases?: readonly string[]; }
const descriptions: Record<string, string> = pageSummaries;
const catalog: Result[] = [
  { id: "home", label: "Homepage", url: "/", group: "Quick access", description: SITE_DESCRIPTION },
  ...catalogOverviews.map(page => ({ id: page.path, label: page.label, url: page.path, group: "Quick access" })),
  ...brandPages.map(page => ({ id: `brand-${page.path}`, label: page.label, url: page.path, group: "Brand" })),
  ...DOCS.map(item => ({ id: `doc-${item.slug}`, label: item.label, url: guidePath(item.slug), group: "Documentation", description: descriptions[`/docs/${item.slug}`] })),
  ...COMPONENT_SECTIONS.flatMap(section => section.entries.map(item => ({ aliases: (componentAliases as Record<string, string[]>)[item.slug], id: `component-${item.slug}`, label: item.label, url: componentPath(item.slug), group: section.heading, description: descriptions[`/components/${item.slug}`] }))),
];

function groupResults(items: Result[]) {
  const groups = new Map<string, Result[]>();
  for (const item of items) groups.set(item.group, [...(groups.get(item.group) ?? []), item]);
  return [...groups].map(([value, groupItems]) => ({ value, items: groupItems, description: COMPONENT_SECTIONS.find(section => section.heading === value)?.blurb }));
}

export function SiteCommand({ open, onOpenChange, finalFocus }: { open: boolean; onOpenChange: (open: boolean) => void; finalFocus?: ComponentProps<typeof Command.Popup>["finalFocus"] }) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<{ query: string; items: Result[]; status: "loading" | "ready" | "error" }>({ query: "", items: [], status: "ready" });
  const searchQuery = query.trim();
  const searching = open && searchQuery.length > 0;
  const loading = searching && (search.query !== searchQuery || search.status === "loading");
  const error = searching && search.query === searchQuery && search.status === "error";
  useEffect(() => {
    if (!open || !searchQuery) { setSearch({ query: "", items: [], status: "ready" }); return; }
    setSearch({ query: searchQuery, items: [], status: "loading" });
    const controller = new AbortController();
    let current = true;
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`, { signal: controller.signal })
        .then(response => { if (!response.ok) throw new Error("Search unavailable"); return response.json(); })
        .then((data: { results: SearchHit[] }) => {
          if (!current) return;
          const items = data.results.filter(hit => /^\/(?:docs|components|ai-elements|libraries|articles)\//.test(hit.url)).map(hit => ({ id: `hit-${hit.id}`, label: hit.title, url: canonicalCatalogHref(hit.url), group: "Page matches", description: hit.excerpt }));
          setSearch({ query: searchQuery, items, status: "ready" });
        }).catch(() => { if (current) setSearch({ query: searchQuery, items: [], status: "error" }); });
    }, 200);
    return () => { current = false; clearTimeout(timer); controller.abort(); };
  }, [open, searchQuery]);
  const results = useMemo(() => {
    const text = searchQuery.toLocaleLowerCase();
    const defaultItems: Result[] = [
      ...catalog.filter(item => item.url === "/"),
      ...catalog.filter(item => item.url === "/docs/installation"),
      ...DOC_GROUPS.filter(group => group.id === "getting-started" || group.id === "guides")
        .flatMap(group => group.entries.filter(entry => entry.slug !== "installation").map(entry => catalog.find(item => item.url === guidePath(entry.slug))!)),
      catalog.find(item => item.url === guidePath("libraries"))!,
      ...LIBRARIES.map(library => catalog.find(item => item.url === guidePath(library.overview))!),
      ...COMPONENT_SECTIONS.flatMap(section => section.entries.map(item => catalog.find(result => result.url === componentPath(item.slug))!)),
    ].filter(item => item.url !== pathname);
    const direct = !text ? defaultItems : catalog.filter(item => `${item.label} ${item.url} ${item.aliases?.join(" ") ?? ""}`.toLocaleLowerCase().includes(text));
    if (text) direct.sort((a, b) => discoveryRank(a, text) - discoveryRank(b, text));
    const apiHits = search.query === searchQuery ? search.items : [];
    const hitsByPage = new Map(apiHits.map(item => [item.url.split(/[?#]/)[0], item.description]));
    const enriched = direct.map(item => ({ ...item, description: item.description ?? hitsByPage.get(item.url.split(/[?#]/)[0]) }));
    const seen = new Set(enriched.map(item => item.url.split(/[?#]/)[0]));
    return [...enriched, ...apiHits.filter(item => {
      const page = item.url.split(/[?#]/)[0];
      if (seen.has(page)) return false;
      seen.add(page);
      return true;
    })];
  }, [pathname, search, searchQuery]);
  const groups = useMemo(() => groupResults(results), [results]);
  function select(item: Result) { onOpenChange(false); void navigate({ to: item.url }); }
  return <Command.Dialog open={open} onOpenChange={onOpenChange} onOpenChangeComplete={next => {
    if (!next) { setQuery(""); return; }
    const input = inputRef.current;
    const drawer = input?.closest(".ui-drawer");
    if (!input || !drawer) return;
    const active = input.ownerDocument.activeElement;
    if (active === drawer || !drawer.contains(active)) input.focus({ preventScroll: true });
  }}>
    <Command.Portal><Command.Backdrop /><Command.Viewport><Command.Popup className="website-command-discovery" finalFocus={finalFocus}
      initialFocus={() => {
        const input = inputRef.current;
        // Start on the panel so input focus cannot shift the viewport during the slide.
        return input?.closest<HTMLElement>(".ui-drawer") ?? input ?? true;
      }}
    >
      <Command.Title className="ui-sr-only">Search docs and components</Command.Title>
      <Command.Root items={groups} filter={null} value={query} onValueChange={(value, event) => { if (event.reason !== "item-press") setQuery(value); }} itemToStringValue={(item: Result) => item.label}>
        <Command.Content>
          <Command.Search><InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon><Command.Input ref={inputRef} autoComplete="off" aria-label="Search docs and components" placeholder="Search docs and components…" /><Kbd>Esc</Kbd></Command.Search>
          <Command.List aria-label="Search results" aria-busy={loading || undefined}>
            {groups.map(group => <Command.Group key={group.value} items={group.items}>
              <Command.GroupLabel><span>{group.value}</span>{group.description && <span className="website-command-group-description">{group.description}</span>}</Command.GroupLabel>
              <Command.Collection>{(item: Result) => {
                return <Command.Item key={item.id} value={item} onClick={() => select(item)}><PageActionIcon href={item.url} className="website-command-page-icon" /><Command.ItemLabel>{item.label}{item.description && <Command.ItemDescription>{item.description}</Command.ItemDescription>}</Command.ItemLabel></Command.Item>;
              }}</Command.Collection>
            </Command.Group>)}
            {!loading && !error && results.length === 0 && <Command.Empty><Search aria-hidden="true" /><span>No results found.</span><span>Try a different search term.</span></Command.Empty>}
          </Command.List>
          <Command.Status variant={results.length ? "row" : "panel"}>{loading ? <><Loader size="sm" /><span>Searching pages…</span></> : error ? "Page search is unavailable. Name matches still work." : null}</Command.Status>
          <Command.Footer><span><Kbd keyName="Enter" />Go to page</span></Command.Footer>
        </Command.Content>
      </Command.Root>
    </Command.Popup></Command.Viewport></Command.Portal>
  </Command.Dialog>;
}
