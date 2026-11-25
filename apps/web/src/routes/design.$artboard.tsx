// /design/$artboard: single specimen full-size. Annotate here.
// Query: state (default/dark/mobile/empty/error/disabled/overflow),
// theme=light|dark, width=390|700|1100|1440, embed=1 (chromeless for canvas).
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect } from "react";
import { COMPONENT_BY_SLUG } from "../inventory";
import { demos } from "../demos/registry";
import { baseCode } from "../demos/demo-code";
import { demoCss } from "../demos/demo-css";
import { getSpecimen } from "../design/specimens";
import { Preview } from "../docs/Preview";
import { CodeBlock } from "../docs/CodeBlock";

export const Route = createFileRoute("/design/$artboard")({
  // Unknown artboards fail in the loader (SSR 404), mirroring
  // components.$slug.tsx — never a 200 with an empty page.
  loader: async ({ params }) => {
    const { getSpecimen } = await import("../design/specimens");
    const specimen = getSpecimen(params.artboard);
    if (!specimen) throw notFound();
    return { title: specimen.title };
  },
  validateSearch: (search: Record<string, unknown>) => ({
    state: typeof search.state === "string" ? search.state : "default",
    theme: search.theme === "dark" ? "dark" : "light",
    width: [390, 700, 1100, 1440].includes(Number(search.width)) ? Number(search.width) : 0,
    embed: search.embed === 1 || search.embed === "1" ? 1 : 0,
  }),
  head: ({ loaderData }) => {
    return {
      meta: [
        { name: "robots", content: "noindex, nofollow" },
        { title: `${loaderData?.title ?? "Not found"} · Design · Ghost UI` },
      ],
    };
  },
  component: ArtboardPage,
});

function ArtboardPage() {
  const { artboard } = Route.useParams();
  const search = Route.useSearch();
  const specimen = getSpecimen(artboard);
  if (!specimen) throw notFound();

  const dark = search.theme === "dark" || search.state === "dark";
  const narrow = search.width === 390 || search.state === "mobile";
  const width = search.width || (narrow ? 390 : 0);

  // ?embed=1 renders board content only (canvas iframes). The app shell
  // (sidebar/mobilebar) is hidden via body[data-embed] CSS in web.css.
  useEffect(() => {
    if (search.embed) document.body.dataset.embed = "1";
    else delete document.body.dataset.embed;
    return () => {
      delete document.body.dataset.embed;
    };
  }, [search.embed]);

  const demo = specimen.slug ? demos[specimen.slug] : undefined;
  const Demo = demo?.Component;
  const code = (specimen.slug && baseCode[specimen.slug]) || specimen.code;
  const css = specimen.slug ? demoCss[specimen.slug] : undefined;
  const entry = specimen.slug ? COMPONENT_BY_SLUG[specimen.slug] : undefined;

  if (search.embed) {
    return (
      <div className="web-embed" data-theme={dark ? "dark" : undefined}>
        {Demo ? <Demo /> : <p className="web-note">No demo for {specimen.title} yet.</p>}
      </div>
    );
  }

  return (
    <div className="web-design">
      <p className="web-crumb">
        <Link to="/design">Canvas</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{specimen.title}</span>
        {entry ? (
          <>
            <span aria-hidden="true"> · </span>
            <Link to="/components/$slug" params={{ slug: specimen.slug }}>
              Component page
            </Link>
          </>
        ) : null}
      </p>
      <h1>{specimen.title}</h1>
      <p className="web-note">
        {specimen.group} · {specimen.width}×{specimen.height}
        {entry ? (
          <>
            {" · "}Library source: <code>{entry.source}</code>
          </>
        ) : null}
      </p>
      <div className="web-design-states" aria-label="Specimen states">
        <span>State: {search.state}</span>
        <Link
          to="/design/$artboard"
          params={{ artboard }}
          search={{ state: "default", theme: "light", width: 0, embed: 0 }}
        >
          Default
        </Link>
        <Link
          to="/design/$artboard"
          params={{ artboard }}
          search={{ state: "default", theme: "dark", width: 0, embed: 0 }}
        >
          Dark
        </Link>
        <Link
          to="/design/$artboard"
          params={{ artboard }}
          search={{ state: "default", theme: "light", width: 390, embed: 0 }}
        >
          390px
        </Link>
      </div>
      <div
        className="web-design-specimen"
        data-theme={dark ? "dark" : undefined}
        style={width ? { maxWidth: width, marginInline: 0 } : undefined}
      >
        {Demo && code ? (
          <Preview code={code} filename={`${specimen.slug}.tsx`} cssCode={css?.code} cssFilename={css?.filename}>
            <Demo />
          </Preview>
        ) : Demo ? (
          <Demo />
        ) : (
          <p className="web-note">No demo for {specimen.title} yet.</p>
        )}
        {!code && Demo ? (
          <p className="web-note">Usage excerpt ships with the component page.</p>
        ) : null}
        {code && !Demo ? <CodeBlock code={code} language="tsx" filename={`${specimen.slug}.tsx`} /> : null}
      </div>
    </div>
  );
}
