import { lstat, readFile, readdir, realpath } from "node:fs/promises";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import type ts from "typescript";

type DeclarationSource = { fileName: string; content: string };
type DeclarationReference = { value: string; line: number };
type DeclarationOptions = { distDir: string; entries?: string[] };
type Resolution = { error?: string; candidate?: string; actual?: string; path?: string };

const RELATIVE = /^\.\.?\//;

async function filesUnder(root: string): Promise<string[]> {
  const out: string[] = [];
  async function visit(dir: string): Promise<void> {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if ((entry.isFile() || entry.isSymbolicLink()) && /\.d\.(?:c|m)?ts$/.test(path)) out.push(path);
    }
  }
  await visit(root);
  return out;
}

function inside(path: string, root: string): boolean {
  const rel = relative(root, path);
  return rel === "" || (!isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`));
}

async function existing(path: string): Promise<string | null> {
  try {
    const info = await lstat(path);
    return info.isFile() || info.isSymbolicLink() ? path : null;
  } catch {
    return null;
  }
}

function specifiers(ts: typeof import("typescript"), source: DeclarationSource): DeclarationReference[] {
  const file = ts.createSourceFile(source.fileName, source.content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const found: DeclarationReference[] = [];
  function add(node: ts.Node, value: string, pathReference = false): void {
    if (typeof value === "string" && (pathReference || RELATIVE.test(value) || isAbsolute(value) || value.startsWith("@/") || value.startsWith("~/"))) found.push({ value, line: source.content.slice(0, node.getStart(file)).split("\n").length });
  }
  function visit(node: ts.Node): void {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) add(node.moduleSpecifier, node.moduleSpecifier.text);
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) {
      add(node.argument.literal, node.argument.literal.text);
    } else if (ts.isExternalModuleReference(node) && ts.isStringLiteral(node.expression)) {
      add(node.expression, node.expression.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  for (const ref of file.referencedFiles) add(file, ref.fileName, true);
  return found;
}

async function resolveDeclaration(spec: string, from: string, root: string, rootActual: string): Promise<Resolution> {
  const base = resolve(dirname(from), spec);
  if (!inside(base, root)) return { error: "lexical escape" };
  const ext = extname(spec);
  const declarationExt = ext === ".mjs" || ext === ".mts" ? ".d.mts"
    : ext === ".cjs" || ext === ".cts" ? ".d.cts" : ".d.ts";
  const candidates = /\.d\.(?:c|m)?ts$/.test(base) ? [base]
    : [".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".mts", ".cts"].includes(ext)
      ? [base.slice(0, -ext.length) + declarationExt, base]
      : [`${base}.d.ts`, base, join(base, "index.d.ts"), `${base}.js`];
  for (const candidate of candidates) {
    const hit = await existing(candidate);
    if (!hit) continue;
    const actual = await realpath(hit);
    if (!inside(actual, rootActual)) return { error: "symlink escape", candidate: hit, actual };
    if (/\.d\.(?:c|m)?ts$/.test(actual) || /\.(?:c|m)?js$/.test(actual)) return { path: actual };
  }
  return { error: "missing target" };
}

export async function checkDeclarationClosure({ distDir, entries }: DeclarationOptions): Promise<string[]> {
  const root = resolve(distDir);
  const rootActual = await realpath(root);
  const start = entries?.map((entry) => resolve(root, entry)) ?? await filesUnder(root);
  const queue = [...start];
  const seen = new Set<string>();
  const errors: string[] = [];
  const ts = await import("typescript");
  while (queue.length) {
    const requested = queue.shift();
    if (requested === undefined) break;
    if (!inside(requested, rootActual) && !inside(requested, root)) {
      errors.push(`${requested} (lexical escape)`);
      continue;
    }
    let file;
    try { file = await realpath(requested); }
    catch { errors.push(`${relative(root, requested)} (missing target)`); continue; }
    if (!inside(file, rootActual)) {
      errors.push(`${relative(root, requested)} (symlink escape: ${file})`);
      continue;
    }
    if (seen.has(file)) continue;
    seen.add(file);
    const content = await readFile(file, "utf8");
    for (const ref of specifiers(ts, { fileName: file, content })) {
      if (ref.value.startsWith("@/") || ref.value.startsWith("~/")) {
        errors.push(`${relative(root, file)}:${ref.line} ${ref.value} (unresolved source alias)`);
        continue;
      }
      const result = await resolveDeclaration(ref.value, file, rootActual, rootActual);
      if (result.error) {
        errors.push(`${relative(root, file)}:${ref.line} ${ref.value} (${result.error}${result.actual ? `: ${result.actual}` : ""})`);
      } else if (result.path && /\.d\.(?:c|m)?ts$/.test(result.path)) queue.push(result.path);
    }
  }
  return errors;
}

export async function assertDeclarationClosure(options: DeclarationOptions): Promise<true> {
  const errors = await checkDeclarationClosure(options);
  if (errors.length) throw new Error(`Declaration closure failed:\n${errors.join("\n")}`);
  return true;
}
