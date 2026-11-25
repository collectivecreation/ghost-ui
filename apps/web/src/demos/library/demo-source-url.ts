import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const serverOrigin = () => "";
const browserOrigin = () => window.location.origin;

/** Resolve sample documents on the host that serves the demo, after hydration. */
export function useDemoSourceUrl(filename: string) {
  return useDemoAssetUrl(`/examples/${filename}`);
}

/** Resolve a local demo asset on either the docs host or the installed fixture. */
export function useDemoAssetUrl(path: string) {
  const origin = useSyncExternalStore(subscribe, browserOrigin, serverOrigin);
  return origin ? new URL(path, origin).href : undefined;
}
