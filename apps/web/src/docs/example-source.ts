/** Select one self-contained function example from a named-import demo module. */
export function exampleSource(source: string, name: string): string {
  if (!/^[A-Za-z_$][\w$]*$/.test(name)) throw new Error("Invalid example name");
  const [header, ...examples] = source.split(/(?=^export (?:default )?function )/m);
  const example = examples.find((part) =>
    new RegExp(`^export (?:default )?function ${name}\\(`).test(part),
  );
  if (!example) throw new Error(`Missing self-contained example: ${name}`);
  const imports = header.replace(
    /import\s*\{([^}]+)\}\s*from\s*(["'][^"']+["']);/g,
    (_, bindings: string, path: string) => {
      const used = bindings.split(",").map((binding) => binding.trim()).filter((binding) => {
        const local = binding.replace(/^type\s+/, "").split(/\s+as\s+/).at(-1)!;
        return new RegExp(`\\b${local}\\b`).test(example);
      });
      return used.length ? `import { ${used.join(", ")} } from ${path};` : "";
    },
  ).trim().replace(/\n{3,}/g, "\n\n");
  return `${imports}\n\n${example.trim().replace(/^export (?:default )?function /, "export default function ")}\n`;
}

/** Keep module helpers and data while selecting the displayed component as default. */
export function exampleModuleSource(source: string, name: string): string {
  if (!/^[A-Za-z_$][\w$]*$/.test(name)) throw new Error("Invalid example name");
  if (!new RegExp(`^export (?:default )?function ${name}\\(`, "m").test(source)) throw new Error(`Missing example: ${name}`);
  const module = source
    .replace(/^export default (?=function [A-Za-z_$])/m, "export ")
    .replace(/^export default [A-Za-z_$][\w$]*;?\s*$/m, "");
  if (/^export default /m.test(module)) throw new Error("Use a named component for a module example");
  return `${module.trim()}\n\nexport default ${name};\n`;
}
