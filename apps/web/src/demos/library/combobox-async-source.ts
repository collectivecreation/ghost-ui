import { useEffect, useRef, useState } from "react";

const people = ["Alex Rivera", "Jordan Lee", "Morgan Chen", "Priya Shah", "Sam Taylor", "Taylor Kim"];

type SearchState = { status: "idle" | "loading" | "ready" | "error"; results: string[] };

/** Local delayed fixture. The sequence guard ignores results from older queries. */
export function usePeopleSearch(query: string) {
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<SearchState>({ status: "idle", results: [] });
  const sequence = useRef(0);

  useEffect(() => {
    const current = ++sequence.current;
    const term = query.trim().toLowerCase();
    if (!term) { setState({ status: "idle", results: [] }); return; }
    setState((previous) => ({ status: "loading", results: previous.results }));
    const timer = window.setTimeout(() => {
      if (current !== sequence.current) return;
      if (term === "error" && retry === 0) setState({ status: "error", results: [] });
      else setState({ status: "ready", results: people.filter((person) => person.toLowerCase().includes(term)) });
    }, 350);
    return () => { ++sequence.current; window.clearTimeout(timer); };
  }, [query, retry]);

  return { ...state, retry: () => setRetry((value) => value + 1) };
}
