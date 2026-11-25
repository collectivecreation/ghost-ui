import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import React, { act } from "react";
import type { ReactNode } from "react";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "SVGElement", "Element", "Node", "Event", "MouseEvent", "PointerEvent", "MutationObserver", "navigator", "URL", "getComputedStyle"] as const) {
  Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true, writable: true });
}
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { value: true, configurable: true, writable: true });

let createRoot: typeof import("react-dom/client").createRoot;
let Field: typeof import("../src/components/ui/field").Field;
let Label: typeof import("../src/components/ui/label").Label;
let demos: typeof import("../apps/web/src/demos/library/field");

before(async () => {
  ({ createRoot } = await import("react-dom/client"));
  ({ Field } = await import("../src/components/ui/field"));
  ({ Label } = await import("../src/components/ui/label"));
  demos = await import("../apps/web/src/demos/library/field");
});
after(() => dom.window.close());

async function mount(node: ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(node));
  return {
    host,
    close: async () => {
      await act(async () => root.unmount());
      host.remove();
    },
  };
}

test("native Label forwards association, ref, attributes and display flags with required precedence", async () => {
  const ref = React.createRef<HTMLLabelElement>();
  const view = await mount(<>
    <Label ref={ref} htmlFor="native-control" required optional disabled invalid title="Name label">Assistant name</Label>
    <input id="native-control" />
  </>);
  try {
    const label = view.host.querySelector("label");
    assert.ok(label);
    assert.equal(ref.current, label);
    assert.equal(label.htmlFor, "native-control");
    assert.equal(label.title, "Name label");
    assert.equal(label.classList.contains("ui-form-label"), true);
    assert.equal(label.hasAttribute("data-required"), true);
    assert.equal(label.hasAttribute("data-optional"), false);
    assert.equal(label.hasAttribute("data-disabled"), true);
    assert.equal(label.hasAttribute("data-invalid"), true);
  } finally { await view.close(); }
});

test("Field Label uses Base UI relationships, shared recipe, indicators and root state", async () => {
  const labelRef = React.createRef<HTMLLabelElement>();
  const controlRef = React.createRef<HTMLInputElement>();
  const view = await mount(<Field.Root invalid>
    <Field.Label ref={labelRef} required optional>Assistant name</Field.Label>
    <Field.Control ref={controlRef} />
    <Field.Description>Visible to everyone.</Field.Description>
    <Field.Error match>Name is already in use.</Field.Error>
  </Field.Root>);
  try {
    const label = view.host.querySelector("label");
    const input = view.host.querySelector("input");
    assert.ok(label);
    assert.ok(input);
    assert.equal(labelRef.current, label);
    assert.equal(controlRef.current, input);
    assert.equal(label.htmlFor, input.id);
    assert.equal(label.classList.contains("ui-label"), true);
    assert.equal(label.classList.contains("ui-form-label"), true);
    assert.equal(label.hasAttribute("data-required"), true);
    assert.equal(label.hasAttribute("data-optional"), false);
    assert.equal(input.disabled, false);
    assert.equal(input.hasAttribute("data-invalid"), true, "Field.Control exposes root invalid state");
    assert.equal(label.hasAttribute("data-invalid"), true, "Field.Label exposes root invalid state");
    const hint = view.host.querySelector(".ui-hint");
    const error = view.host.querySelector(".ui-error");
    assert.ok(hint);
    assert.ok(error);
    assert.ok(input.getAttribute("aria-describedby")?.includes(hint.id), view.host.innerHTML);
    assert.ok(input.getAttribute("aria-describedby")?.includes(error.id), view.host.innerHTML);
    assert.equal(error.textContent, "Name is already in use.");
    const root = view.host.querySelector<HTMLElement>(".ui-field");
    assert.ok(root);
    assert.equal(root.hasAttribute("data-disabled"), false);
    assert.equal(root.hasAttribute("data-invalid"), true, "Field.Root owns invalid state");
  } finally { await view.close(); }
});

test("Field Label preserves state-function classes and supports non-native rendered labels", async () => {
  const ref = React.createRef<HTMLSpanElement>();
  const stateClass = (state: { disabled: boolean }) => state.disabled ? "state-disabled" : "state-enabled";
  const view = await mount(<Field.Root disabled className={state => state.disabled ? "root-disabled" : "root-enabled"} style={state => ({ opacity: state.disabled ? 0.5 : 1 })}>
    <Field.Label ref={ref} nativeLabel={false} render={<span />} className={stateClass} optional>Response length</Field.Label>
    <Field.Control />
  </Field.Root>);
  try {
    const label = view.host.querySelector("span.ui-label");
    assert.ok(label);
    assert.equal(ref.current, label);
    assert.equal(label.classList.contains("ui-form-label"), true);
    assert.equal(label.classList.contains("state-disabled"), true);
    assert.equal(label.hasAttribute("data-optional"), true);
    const root = view.host.querySelector<HTMLElement>(".ui-field");
    const input = view.host.querySelector("input");
    assert.ok(root);
    assert.ok(input);
    assert.equal(root.classList.contains("root-disabled"), true);
    assert.equal(root.style.opacity, "0.5");
    assert.equal(view.host.querySelector("label"), null);
    assert.equal(input.disabled, true);
  } finally { await view.close(); }
});

test("Field examples register native controls and preserve placement and full-width options", async () => {
  const view = await mount(<>
    <demos.default />
    <demos.RequiredExample />
    <demos.TextareaExample />
    <demos.FullWidthExample />
  </>);
  try {
    const inputs = [...view.host.querySelectorAll("input")];
    const nameInput = inputs.find(input => input.value === "Research partner");
    assert.ok(nameInput);
    const nameRoot = nameInput.closest(".ui-field");
    assert.ok(nameRoot);
    const nameLabel = nameRoot.querySelector("label");
    assert.ok(nameLabel);
    assert.equal(nameLabel.htmlFor, nameInput.id);
    const description = nameRoot.querySelector(".ui-hint");
    assert.ok(description);
    const describedBy = nameInput.getAttribute("aria-describedby");
    assert.ok(describedBy);
    assert.ok(describedBy.split(" ").includes(description.id));
    const requiredLabel = [...view.host.querySelectorAll("label")].find(label => label.hasAttribute("data-required"));
    assert.ok(requiredLabel);
    assert.equal(view.host.querySelector("input[required]") !== null, true);
    const textarea = view.host.querySelector("textarea");
    assert.ok(textarea);
    assert.equal(textarea.value, "Summarize the sources. Keep unresolved questions visible.");
    const textareaRoot = textarea.closest(".ui-field");
    assert.ok(textareaRoot);
    const textareaLabel = textareaRoot.querySelector("label");
    assert.ok(textareaLabel);
    assert.equal(textareaLabel.htmlFor, textarea.id);
    assert.equal(textarea.style.minHeight, "100px");
    const fullWidth = [...view.host.querySelectorAll<HTMLElement>(".ui-field")].find(root => root.hasAttribute("data-full-width"));
    assert.ok(fullWidth);
    assert.equal(fullWidth.style.width, "100%");
  } finally { await view.close(); }
});

test("Select example names and focuses its trigger from the non-native label", async () => {
  const view = await mount(<demos.SelectExample />);
  try {
    const label = view.host.querySelector("span.ui-form-label");
    const trigger = view.host.querySelector("button.ui-select-trigger");
    assert.ok(label);
    assert.ok(trigger);
    assert.equal(view.host.querySelector("label"), null);
    assert.equal(trigger.getAttribute("aria-labelledby"), label.id);
    assert.notEqual(document.activeElement, trigger);
    await act(async () => label.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
    assert.equal(document.activeElement, trigger, "label activation focuses the registered trigger");
  } finally { await view.close(); }
});

test("native blur validation and caller-owned external error both recover", async () => {
  const validation = await mount(<demos.ValidationExample />);
  try {
    const input = validation.host.querySelector("input");
    assert.ok(input);
    assert.equal(input.required, true);
    assert.equal(validation.host.querySelector(".ui-error"), null);
    await act(async () => input.focus());
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
    assert.ok(setter);
    setter.call(input, "");
    await act(async () => input.dispatchEvent(new window.Event("input", { bubbles: true })));
    await act(async () => input.blur());
    assert.equal(input.validity.valueMissing, true);
    const error = validation.host.querySelector(".ui-error");
    assert.ok(error);
    assert.match(error.textContent ?? "", /Enter an assistant name/);
    assert.equal(input.getAttribute("aria-invalid"), "true");
    const describedBy = input.getAttribute("aria-describedby");
    assert.ok(describedBy);
    assert.ok(describedBy.split(" ").includes(error.id));
    await act(async () => input.focus());
    setter.call(input, "New assistant");
    await act(async () => input.dispatchEvent(new window.Event("input", { bubbles: true })));
    await act(async () => input.blur());
    assert.equal(input.validity.valid, true);
    assert.equal(input.hasAttribute("aria-invalid"), false);
    const endingError = validation.host.querySelector(".ui-error");
    assert.ok(endingError === null || endingError.hasAttribute("data-ending-style"));
  } finally { await validation.close(); }

  const external = await mount(<demos.ExternalValidationExample />);
  try {
    const input = external.host.querySelector("input");
    const error = external.host.querySelector(".ui-error");
    assert.ok(input);
    assert.ok(error);
    assert.match(error.textContent ?? "", /already in use/, error.outerHTML);
    assert.equal(input.getAttribute("aria-invalid"), "true");
    const describedBy = input.getAttribute("aria-describedby");
    assert.ok(describedBy);
    assert.ok(describedBy.split(" ").includes(error.id));
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
    assert.ok(setter);
    setter.call(input, "New assistant");
    await act(async () => input.dispatchEvent(new window.Event("input", { bubbles: true })));
    assert.equal(external.host.querySelector(".ui-error"), null);
    assert.equal(input.hasAttribute("aria-invalid"), false);
    setter.call(input, "Research partner");
    await act(async () => input.dispatchEvent(new window.Event("input", { bubbles: true })));
    await act(async () => input.dispatchEvent(new window.FocusEvent("focusout", { bubbles: true })));
    assert.match(external.host.querySelector(".ui-error")?.textContent ?? "", /already in use/);
  } finally { await external.close(); }
});
