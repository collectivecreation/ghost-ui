import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { spawnSync } from "node:child_process";

test("Select leading icon shares the native trigger and preserves its accessible label", async () => {
  const { outputFiles } = await build({
    stdin: { contents: `
      import React from "react";
      import { renderToStaticMarkup } from "react-dom/server";
      import { JSDOM } from "jsdom";
      import assert from "node:assert/strict";
      import { Select } from "./src/components/ui/select";
      for (const leadingIcon of [undefined, <svg data-example-icon />]) {
        const html = renderToStaticMarkup(<Select.Root defaultValue="16"><Select.Trigger aria-label="Text size" leadingIcon={leadingIcon}><Select.Value>16 px</Select.Value><Select.Icon /></Select.Trigger></Select.Root>);
        const doc = new JSDOM(html).window.document;
        const trigger = doc.querySelector('[role="combobox"]');
        assert.equal(trigger.tagName, "BUTTON");
        assert.equal(trigger.getAttribute("aria-label"), "Text size");
        assert.equal(trigger.hasAttribute("leadingIcon"), false);
        assert.equal(trigger.textContent, "16 px");
        assert.ok(trigger.querySelector(".ui-select-icon"));
        const leading = trigger.querySelector(".ui-select-leading-icon");
        assert.equal(Boolean(leading), Boolean(leadingIcon));
        if (leading) { assert.equal(leading.getAttribute("aria-hidden"), "true"); assert.ok(leading.querySelector("svg")); }
      }
    `, resolveDir: process.cwd(), loader: "tsx" },
    bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic",
    packages: "external", loader: { ".css": "empty" }, logLevel: "silent",
  });
  const result = spawnSync(process.execPath, ["-e", outputFiles[0].text], { encoding: "utf8" });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
});
