import { InputGroup } from "@/components/ui/input-group";
import { Field } from "@/components/ui/field";
import * as React from "react";
import { RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Autocomplete } from "@/components/ui/autocomplete";
import { DemoFrame, MOVIES } from "./autocomplete-shared";

export default function AsyncSearchDemo() {
  const inputId = React.useId();
  const [query, setQuery] = React.useState("");
  const [items, setItems] = React.useState<string[]>(MOVIES);
  const [status, setStatus] = React.useState<"idle" | "loading" | "empty" | "error">("idle");
  const requestId = React.useRef(0);
  const search = (nextQuery: string) => {
    const currentRequest = ++requestId.current;
    const normalized = nextQuery.trim().toLowerCase();
    if (!normalized) {
      setItems(MOVIES);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    setItems([]);
    window.setTimeout(() => {
      if (currentRequest !== requestId.current) return;
      if (normalized === "error") { setStatus("error"); return; }
      const nextItems = MOVIES.filter((movie) => movie.toLowerCase().includes(normalized));
      setItems(nextItems); setStatus(nextItems.length > 0 ? "idle" : "empty");
    }, normalized === "slow" ? 700 : 300);
  };
  React.useEffect(() => () => { requestId.current += 1; }, []);
  return (
    <DemoFrame>
      <Field.Label htmlFor={inputId}>Search movies</Field.Label>
      <Autocomplete.Root items={items} value={query} onValueChange={(nextQuery) => { setQuery(nextQuery); search(nextQuery); }} openOnInputClick>
        <Autocomplete.InputGroup><Autocomplete.Input id={inputId} placeholder="Try Moon or error…" /><InputGroup.Addon><Autocomplete.Clear aria-label="Clear movie search"><X size={14} aria-hidden="true" /></Autocomplete.Clear></InputGroup.Addon></Autocomplete.InputGroup>
        <Autocomplete.Portal><Autocomplete.Positioner><Autocomplete.Popup aria-label="Movie suggestions">
          <Autocomplete.Status>
            {status === "loading" && "Searching movies…"}
            {status === "error" && <><span role="alert">Search failed. Try again.</span><Button size="xs" type="button" leadingIcon={<RotateCcw size={13} aria-hidden="true" />} onClick={() => search(query)}>Retry</Button></>}
          </Autocomplete.Status>
          <Autocomplete.List>{(item: string) => <Autocomplete.Item key={item} value={item}>{item}</Autocomplete.Item>}</Autocomplete.List>
          <Autocomplete.Empty>{status === "empty" && "No movies found for that search."}</Autocomplete.Empty>
        </Autocomplete.Popup></Autocomplete.Positioner></Autocomplete.Portal>
      </Autocomplete.Root>
    </DemoFrame>
  );
}
