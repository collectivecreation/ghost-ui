import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const response = await page.goto(process.argv[2]);
  assert.ok(response?.ok(), "The built consumer app must load");
  const message = page.locator(".ui-message");
  await message.waitFor({ state: "visible" });
  assert.match(await message.innerText(), /Staging passed the retry check\./);
  assert.equal(await message.evaluate(node => getComputedStyle(node).containerName), "ui-message");
  await message.screenshot({ path: process.argv[3] });

  const voice = page.getByRole("group", { name: "Voice preview Speaking", exact: true });
  const art = voice.locator(".ui-voice-indicator__art");
  await voice.locator('.ui-voice-indicator__art[data-renderer="webgl"] canvas').waitFor({ state: "visible" });
  assert.equal(await art.evaluate(node => getComputedStyle(node).width), "48px");
  await voice.screenshot({ path: `${process.argv[4]}-webgl.png` });

  await page.addInitScript(() => Object.defineProperty(window, "WebGL2RenderingContext", { value: undefined }));
  await page.reload();
  const fallback = voice.locator('.ui-voice-indicator__art[data-load-state="unavailable"] svg');
  await fallback.waitFor({ state: "visible" });
  assert.equal(await fallback.evaluate(node => getComputedStyle(node).opacity), "1");
  assert.equal(await art.locator("canvas").count(), 0);
  await voice.screenshot({ path: `${process.argv[4]}-fallback.png` });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
