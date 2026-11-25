// Side-effect style imports from the canonical ghost source (e.g.
// `import "./foundation.css"`). The package build drops these from dist JS and
// ships concatenated CSS bundles instead; this shim exists only so the
// declaration build typechecks.
declare module "*.css";
