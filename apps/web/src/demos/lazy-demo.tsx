import { lazy, Suspense, type ComponentType } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { PreviewSkeleton } from "../website/LoadingState";

/** Keep the catalogue index cheap; a specimen loads only when it is rendered. */
export function lazyDemo<T, K extends keyof T>(load: () => Promise<T>, name: K) {
  const Component = lazy(() => load().then(module => ({ default: module[name] as ComponentType })));
  return function DeferredDemo() {
    const pending = <PreviewSkeleton />;
    return <ClientOnly fallback={pending}><Suspense fallback={pending}><Component /></Suspense></ClientOnly>;
  };
}
