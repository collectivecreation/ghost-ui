import { createRouter, useRouterState } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

import { PageSkeleton, HomeSkeleton, ComponentLoadingSkeleton } from "./website/LoadingState";

export const getRouter = () => {
  const router = createRouter({
    routeTree,
    context: {},
    defaultPendingComponent: RoutePending,
    defaultPendingMs: 150,
    defaultPendingMinMs: 0,
    scrollRestoration: true,
    // Documentation owns fragment scrolling after its reader pane mounts.
    defaultHashScrollIntoView: false,
    defaultPreload: "intent",
    defaultPreloadDelay: 100,
    defaultPreloadStaleTime: 30_000,
  });
  return router;
};

function RoutePending() {
  const pathname = useRouterState({select:state => state.location.pathname});
  const component = /^\/components\/([^/]+)\/?$/.exec(pathname);
  if (component) return <ComponentLoadingSkeleton slug={component[1]}/>;
  return pathname === "/" ? <HomeSkeleton/> : <PageSkeleton/>;
}
