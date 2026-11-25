import manifest from "../../../../src/components/ui/component-manifest.json";

// Artboards use manifest owners. Raw imports display source; they add no styles.
const cssFiles = import.meta.glob<string>("../../../../src/components/ui/*.css", {
  query: "?raw", import: "default", eager: true,
});
const sourceFiles = import.meta.glob<string>("../../../../src/components/ui/*.tsx", {
  query: "?raw", import: "default", eager: true,
});

export const demoCss: Record<string, { code: string; filename: string }> = Object.fromEntries(
  manifest.components.map(component => {
    let paths = "styles" in component ? (component.styles ?? []) : [];
    if (!paths.length) {
      const source = sourceFiles[`../../../../${component.source}`] ?? "";
      paths = [...source.matchAll(/import\s+["']\.\/([^"']+\.css)["']/g)]
        .map(match => `src/components/ui/${match[1]}`);
    }
    if (!paths.length) paths = ["src/components/ui/foundation.css"];
    const code = paths.map(path => cssFiles[`../../../../${path}`] ?? "").join("\n\n");
    const filename = paths.length === 1 ? paths[0].split("/").pop()! : `${component.name}.css`;
    return [component.name, { code, filename }];
  }),
);
