import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

type RecipeEntry = { filename: string; source: string; relativeTo: string };
type RecipeSources = { files: Map<string, Uint8Array>; imports: Set<string> };
const text = new TextEncoder();

export function collectTypedRecipeSources(root: string, entries: readonly RecipeEntry[]): RecipeSources {
  const files = new Map<string, Uint8Array>();
  const imports = new Set<string>();
  const included = new Set<string>();
  const demoRoot = path.join(root, 'apps/web/src');
  const sourceRoot = path.join(root, 'src');
  const privateUi = new Set(['components/ui/avatar-starters', 'components/ui/internal/astroid']);
  const resolveSource = (base: string) => (
    [base, base + '.ts', base + '.tsx', base + '.json', path.join(base, 'index.ts'), path.join(base, 'index.tsx')]
      .find(file => fs.statSync(file, { throwIfNoEntry: false })?.isFile())
  );

  function copy(file: string): string {
    const relative = path.relative(root, file);
    const target = path.posix.join('example-files', ...relative.split(path.sep));
    if (included.has(target)) return target;
    included.add(target);
    if (/\.[cm]?tsx?$/.test(file)) {
      files.set(target, text.encode(rewrite(fs.readFileSync(file, 'utf8'), file, target)));
    } else {
      files.set(target, fs.readFileSync(file));
    }
    return target;
  }

  function rewrite(source: string, origin: string, target: string): string {
    const edits: { start: number; end: number; value: string }[] = [];
    for (const imported of ts.preProcessFile(source, true, true).importedFiles) {
      const specifier = imported.fileName;
      const clean = specifier.replace(/\?raw$/, '');
      const suffix = specifier.slice(clean.length);
      const base = clean.startsWith('@web/') ? path.resolve(demoRoot, clean.slice(5))
        : clean.startsWith('@/') ? path.resolve(sourceRoot, clean.slice(2))
        : clean.startsWith('.') ? path.resolve(path.dirname(origin), clean)
        : undefined;
      if (!base) {
        if (path.isAbsolute(clean)) throw Error('Unexpected absolute example import: ' + specifier);
        imports.add(specifier);
        continue;
      }
      const sourcePath = path.relative(sourceRoot, base).split(path.sep).join('/');
      let replacement: string;
      if (!suffix && /^(components\/ui|lib)\//.test(sourcePath) && !privateUi.has(sourcePath)) {
        replacement = '@/' + sourcePath.replace(/\.[cm]?tsx?$/, '');
        imports.add(replacement);
      } else {
        const file = resolveSource(base);
        if (!file || !(file.startsWith(demoRoot + path.sep) || file.startsWith(sourceRoot + path.sep))) {
          throw Error('Example import is outside the portable source roots: ' + specifier + ' in ' + origin);
        }
        if (/\.(?:[cm]?js|jsx)$/.test(file)) throw Error('Example source requires TypeScript: ' + file);
        const local = path.posix.relative(path.posix.dirname(target), copy(file)).replace(/\.[cm]?tsx?$/, '');
        replacement = (local.startsWith('.') ? local : './' + local) + suffix;
      }
      if (replacement === specifier) continue;
      const start = imported.pos + 1;
      const end = start + specifier.length;
      if (source.slice(start, end) !== specifier) throw Error('Could not locate example import: ' + specifier);
      edits.push({ start, end, value: replacement });
    }
    for (const { start, end, value } of edits.reverse()) source = source.slice(0, start) + value + source.slice(end);
    return source;
  }

  for (const entry of entries) {
    const filename = entry.filename;
    if (!/^[\w-]+\.tsx$/.test(filename) || files.has(filename)) throw Error('Invalid or duplicate TSX entry: ' + filename);
    files.set(filename, text.encode(rewrite(entry.source, entry.relativeTo, filename)));
  }
  return { files, imports };
}

export function typedRecipeConfig(paths: Record<string, string[]> = { '@/*': ['./src/*'] }) {
  return {
    compilerOptions: {
      target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx',
      strict: true, allowJs: false, noEmit: true, skipLibCheck: true,
      resolveJsonModule: true, types: ['vite/client'], paths,
    },
    include: ['*.tsx', 'example-files/**/*.ts', 'example-files/**/*.tsx'],
  };
}

export function checkTypedRecipeSources(root: string, directory: string, files: ReadonlyMap<string, Uint8Array>): void {
  const sources = new Map([...files].map(([relative, bytes]) => [path.join(directory, relative), bytes]));
  const config = ts.parseJsonConfigFileContent(
    typedRecipeConfig({ '@/*': [path.join(root, 'src/*')] }),
    ts.sys,
    directory,
  );
  const host = ts.createCompilerHost(config.options);
  const readFile = host.readFile.bind(host);
  const fileExists = host.fileExists.bind(host);
  const directoryExists = host.directoryExists?.bind(host);
  const folders = new Set<string>();
  for (const file of sources.keys()) {
    for (let dir = path.dirname(file); dir.startsWith(directory); dir = path.dirname(dir)) folders.add(dir);
  }
  host.readFile = file => sources.has(file) ? Buffer.from(sources.get(file)!).toString('utf8') : readFile(file);
  host.fileExists = file => sources.has(file) || fileExists(file);
  host.directoryExists = dir => folders.has(dir) || directoryExists?.(dir) === true;
  const program = ts.createProgram([...sources.keys()].filter(file => /\.[cm]?tsx?$/.test(file)), config.options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length) {
    throw Error(ts.formatDiagnostics(diagnostics.slice(0, 12), {
      getCurrentDirectory: () => directory, getCanonicalFileName: file => file, getNewLine: () => '\n',
    }));
  }
}
