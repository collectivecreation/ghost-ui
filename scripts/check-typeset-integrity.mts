#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { resolve, join } from "node:path";
const root = resolve(import.meta.dirname, "..");
const source = await readFile(join(root, "design-system/typeset.css"), "utf8");
for (const token of ["--typeset-size", "--typeset-leading", "--typeset-flow", ".typeset", ".typeset-docs", ".typeset-scroll", "not-typeset"]) {
  if (!source.includes(token)) throw new Error(`Typeset contract is missing ${token}`);
}
if (/--(?:ghost|g)-/.test(source)) throw new Error("Legacy Typeset aliases are not allowed");
const pkg = JSON.parse(await readFile(join(root, "packages/ghost-ui/package.json"), "utf8"));
if (pkg.exports["./typeset.css"] !== "./dist/typeset.css") throw new Error("Package typeset export is missing");
const dist = await readFile(join(root, "packages/ghost-ui/dist/typeset.css"), "utf8");
if (dist !== source) throw new Error("Package Typeset CSS drifted from canonical source");
for (const file of ["public/registry.json", "design/ghost-ui/public/r/registry.json"]) {
  const index = JSON.parse(await readFile(join(root, file), "utf8"));
  const items = (index as {items: {name: string; type: string; registryDependencies?: string[]}[]}).items.filter((item) => item.name === "ghost-typeset");
  if (items.length !== 1 || items[0].type !== "registry:style") throw new Error(`${file} must contain one registry:style ghost-typeset item`);
  if (!items[0].registryDependencies?.includes("ghost-tokens")) throw new Error(`${file} Typeset must depend on ghost-tokens`);
}
const payload = JSON.parse(await readFile(join(root, "public/ghost-typeset.json"), "utf8")) as {files: {content: string}[]};
if (payload.files[0].content !== source) throw new Error("Registry Typeset CSS drifted from canonical source");
console.log("Typeset integrity: PASS");
