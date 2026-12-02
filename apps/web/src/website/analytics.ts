import { componentSlugFromPath } from "../lib/catalog-paths.ts";
import { publicPages } from "../lib/public-pages.ts";
import { SITE_ORIGIN } from "../site.ts";

type AnalyticsEvent = {
  event: "view_example" | "view_code" | "view_install" | "copy_code" | "copy_install_command";
  component_slug: string;
  example_id?: string;
};

type DataLayerWindow = Window & { dataLayer?: unknown[] };
const publicPaths = new Set(publicPages.map(({ path }) => path));
let previousPage = "";

let tagManagerStarted = false;

function startTagManager(dataLayer: unknown[]) {
  if (tagManagerStarted) return;
  tagManagerStarted = true;
  // The container owns the consent interface and GA4 destination.
  function consent(..._args: unknown[]) { dataLayer.push(arguments); }
  consent("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtm.js?id=GTM-NX7L5527";
  document.head.appendChild(script);
}

export function trackPage(path: string, title: string) {
  if (window.location.origin !== SITE_ORIGIN) return;
  if (!publicPaths.has(path)) {
    previousPage = "";
    return;
  }
  if (previousPage === path) return;
  const dataLayer = ((window as DataLayerWindow).dataLayer ??= []);
  startTagManager(dataLayer);
  const page_location = SITE_ORIGIN + path;
  const page_referrer = previousPage ? SITE_ORIGIN + previousPage : document.referrer && new URL(document.referrer).origin;
  previousPage = path;
  const component_slug = componentSlugFromPath(path) ?? null;
  dataLayer.push({ event: "ghost_page_view", page_location, page_referrer, page_title: title, component_slug, example_id: null });
  if (component_slug) dataLayer.push({ event: "view_component", component_slug, example_id: null });
}

export function trackComponent(event: AnalyticsEvent) {
  if (window.location.origin !== SITE_ORIGIN) return;
  const path = window.location.pathname.replace(/\/$/, "");
  if (!publicPaths.has(path) || componentSlugFromPath(path) !== event.component_slug) return;
  trackPage(path, document.title);
  ((window as DataLayerWindow).dataLayer ??= []).push({ example_id: null, ...event });
}
