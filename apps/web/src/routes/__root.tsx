import {
  HeadContent,
  Scripts,
  createRootRoute,
  useRouterState,
} from "@tanstack/react-router";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Menu, Moon, Search, Sun, X } from "lucide-react";
import { DocsSearch } from "../docs/DocsSearch";
import { ToastDemoProvider } from "../demos/library/toast-provider";
import { SiteCommand } from "../docs/SiteCommand";
import "../web.css";
import skipLinkCss from "../website/skip-link.css?raw";
import sansFont from "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2?url";
import {BrandHomeLink} from "../brand/Mascot";
import { WebsiteShell } from "../website/WebsiteShell";
import { trackPage } from "../website/analytics";
import { NotFoundPage } from "../website/NotFoundPage";

const THEME_KEY = "ui-theme";
const THEME_BOOT = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;}else if(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches){document.documentElement.dataset.theme='dark';}}catch(e){}})();`;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      {
        name: "description",
        content: "Ghost UI component gallery and documentation.",
      },
      { title: "Ghost UI gallery" },
    ],
    links: [
      {rel: "preload", href: sansFont, as: "font", type: "font/woff2", crossOrigin: "anonymous"},
      {rel: "icon", type: "image/svg+xml", href: "/favicon.svg"},
      {rel: "icon", sizes: "32x32", href: "/favicon.ico"},
      {rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png"},
      {rel: "manifest", href: "/manifest.webmanifest"},
    ],
  }),
  notFoundComponent: NotFoundPage,
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Hide the unfocused skip link before linked stylesheets load. */}
        <style>{skipLinkCss}</style>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <WebsiteVersionShell>{children}</WebsiteVersionShell>
        <Scripts />
      </body>
    </html>
  );
}

function WebsiteVersionShell({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: state => state.matches.at(-1)?.pathname ?? state.location.pathname });
  const resolved = useRouterState({ select: state => state.status === "idle" && !state.isLoading });
  useEffect(() => {
    if (!resolved) return;
    const frame = requestAnimationFrame(() => trackPage(path.replace(/\/$/, "") || "/", document.title));
    return () => cancelAnimationFrame(frame);
  }, [path, resolved]);
  // Internal design tools retain their studio shell; brand pages use the public site shell.
  return path.startsWith("/design") ? <SiteShell>{children}</SiteShell> : <WebsiteShell>{children}</WebsiteShell>;
}

// Shell chrome mirrors the design Sidebar/MobileHeader: the sidebar owns the
// brand, nav, footer, and theme control; there is no global topbar. Theme
// persistence (localStorage + prefers-color-scheme) is preserved app-ahead
// behavior — the studio control is session-only.
function SiteShell({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [menuOpen, setMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    setTheme(
      document.documentElement.dataset.theme === "dark" ? "dark" : "light",
    );
  }, []);

  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function toggleTheme() {
    // Suppress transitions around the flip so the repaint lands
    // instantly: flag the root, swap, force a reflow, drop the flag on
    // the next frame (web.css kills transitions under the flag).
    const next = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    root.setAttribute("data-web-theme-flip", "");
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private browsing keeps the in-memory choice only.
    }
    void root.offsetWidth;
    requestAnimationFrame(() => {
      root.removeAttribute("data-web-theme-flip");
    });
    setTheme(next);
  }

  const dark = theme === "dark";
  return (
    <>
      <a className="web-skip" href="#main">
        Skip to content
      </a>
      <aside className="web-sidebar">
        <div className="web-sidebar-head">
          <BrandHomeLink />
          <IconButton variant="ghost" size="icon-sm" aria-label="Search docs and components" icon={<Search size={16} />} onClick={() => setCommandOpen(true)} />
        </div>
        <nav aria-label="Gallery and documentation">
          <DocsSearch onNavigate={() => setMenuOpen(false)} />
        </nav>
        <footer>
          <span>Quiet by design.</span>
          <IconButton variant="ghost" size="icon-sm" aria-pressed={dark} aria-label={dark ? "Use light theme" : "Use dark theme"} icon={dark ? <Sun size={16} /> : <Moon size={16} />} onClick={toggleTheme} />
        </footer>
      </aside>
      <header className="web-mobilebar">
        <BrandHomeLink />
        <div className="web-mobile-actions">
          <IconButton variant="ghost" size="icon-sm" aria-label="Search docs and components" icon={<Search size={16} />} onClick={() => setCommandOpen(true)} />
          <IconButton variant="ghost" size="icon-sm" aria-pressed={dark} aria-label={dark ? "Use light theme" : "Use dark theme"} icon={dark ? <Sun size={16} /> : <Moon size={16} />} onClick={toggleTheme} />
          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger
              render={<IconButton variant="ghost" size="icon-sm" aria-label="Open navigation" icon={<Menu size={18} />} />}
            />
            <Dialog.Portal>
              <Dialog.Backdrop className="ui-backdrop" />
              <Dialog.Popup className="web-mobile-menu" aria-label="Site navigation">
                <Dialog.Title className="ui-sr-only">
                  Documentation navigation
                </Dialog.Title>
                <div className="web-mobile-menu-head">
                  <span className="web-brand" aria-hidden="true">
                    ghost<span className="web-brand-ui">ui</span>
                  </span>
                  <Dialog.Close render={<IconButton variant="ghost" size="icon-sm" aria-label="Close navigation" icon={<X size={18} />} />} />
                </div>
                <nav aria-label="Mobile documentation">
                  <DocsSearch componentPreviews={false} onNavigate={() => setMenuOpen(false)} />
                </nav>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </header>
      <main className="web-main" id="main" tabIndex={-1}>
        <ToastDemoProvider>{children}</ToastDemoProvider>
      </main>
      <SiteCommand open={commandOpen} onOpenChange={setCommandOpen} />
    </>
  );
}
