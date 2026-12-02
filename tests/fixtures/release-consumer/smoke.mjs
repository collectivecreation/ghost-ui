import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch();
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
  assert.deepEqual(errors, []);
  await message.screenshot({ path: process.argv[3] });
} finally {
  await browser.close();
}
