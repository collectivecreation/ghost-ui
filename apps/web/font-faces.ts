import { resolve } from "node:path";
import type { Plugin } from "postcss";

/** Keep registry CSS self-contained; the docs app registers fonts in its global sheet. */
export function appFontFaces(globalStylesheet: string): Plugin {
  const owner = resolve(globalStylesheet);
  return {
    postcssPlugin: "app-font-faces",
    OnceExit(styles, { result }) {
      const from = result.opts.from?.split("?")[0];
      if (!from || resolve(from) === owner) return;
      styles.walkAtRules("font-face", (face) => { face.remove(); });
    },
  };
}
