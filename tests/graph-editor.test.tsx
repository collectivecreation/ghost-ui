import test, { after } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import type { GraphValue } from "../src/components/ui/graph-types";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost/",
  pretendToBeVisual: true,
});
for (const key of [
  "window",
  "self",
  "document",
  "HTMLElement",
  "HTMLInputElement",
  "HTMLButtonElement",
  "Element",
  "Node",
  "NodeFilter",
  "DocumentFragment",
  "Document",
  "ShadowRoot",
  "DOMRect",
  "Event",
  "MouseEvent",
  "FocusEvent",
  "KeyboardEvent",
  "MutationObserver",
  "FormData",
  "getComputedStyle",
  "navigator",
  "AbortController",
  "AbortSignal",
]) {
  Object.defineProperty(globalThis, key, {
    value: (dom.window as any)[key],
    configurable: true,
    writable: true,
  });
}
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
(globalThis as any).requestAnimationFrame =
  dom.window.requestAnimationFrame.bind(dom.window);
(globalThis as any).cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(
  dom.window,
);
(globalThis as any).ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
dom.window.matchMedia = (query) =>
  ({
    matches: /hover\s*:\s*hover|pointer\s*:\s*fine/.test(query),
    addEventListener() {},
    removeEventListener() {},
  }) as any;

const React = require("react") as typeof import("react");
const { act } = React;
const { createRoot } =
  require("react-dom/client") as typeof import("react-dom/client");
const { Diagram, applyGraphChange } =
  require("../src/components/ui/diagram") as typeof import("../src/components/ui/diagram");
const { NodeView } = require("../src/components/ui/graph-surface-internal") as {
  NodeView: React.ComponentType<{ data: any }>;
};
const { GraphSurface } = require("../src/components/ui/graph-surface-internal") as typeof import("../src/components/ui/graph-surface-internal");
after(() => dom.window.close());

async function mount(node: React.ReactNode) {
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
async function click(node: Element | null) {
  assert.ok(node);
  await act(async () => {
    if (typeof (node as HTMLElement).click === "function")
      (node as HTMLElement).click();
    else
      node.dispatchEvent(
        new dom.window.MouseEvent("click", { bubbles: true }),
      );
  });
}
function button(text: string) {
  return (
    [...document.querySelectorAll("button")].find(
      (node) => node.textContent?.trim() === text,
    ) ?? null
  );
}
function edgeActions(source: string, target: string) {
  return document.querySelector(
    `[aria-label="Actions for connection from ${source} to ${target}"]`,
  );
}
async function chooseMenuItem(text: string) {
  const menu = document.querySelector(".ui-dropdown-menu-popup");
  assert.ok(menu);
  await click(
    [...menu.querySelectorAll('[role="menuitem"]')].find(
      (item) => item.textContent?.trim() === text,
    ) ?? null,
  );
}
function fill(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(
    dom.window.HTMLInputElement.prototype,
    "value",
  )!.set!.call(input, value);
  input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
}
const organization = {
  nodes: [
    { id: "maya", label: "Maya Chen" },
    { id: "sam", label: "Sam Rivera" },
  ],
  edges: [
    {
      id: "reports",
      source: "maya",
      target: "sam",
      role: "reporting",
      label: "Reports",
    },
  ],
};

test("card actions use the shared menu, and a failed name edit keeps its Popover draft for retry", async () => {
  let reject = true;
  function Example() {
    const [value, setValue] = React.useState<GraphValue>(organization);
    return (
      <Diagram
        value={value}
        editable
        onChange={async (change) => {
          if (reject) {
            reject = false;
            throw Error("Could not save. Try again.");
          }
          setValue((current) => applyGraphChange(current, change));
        }}
      />
    );
  }
  const view = await mount(<Example />);
  try {
    await click(
      view.host.querySelector('[aria-label="Actions for Maya Chen"]'),
    );
    assert.equal(
      view.host.querySelector('.ui-graph-node[data-node-mode="diagram"]')?.getAttribute("data-variant"),
      "outline",
    );
    const menu = document.querySelector(".ui-dropdown-menu-popup");
    assert.ok(menu);
    for (const item of menu.querySelectorAll('[role="menuitem"]'))
      assert.ok(item.querySelector(':scope > svg[aria-hidden="true"]'));
    await click(
      [...menu.querySelectorAll('[role="menuitem"]')].find(
        (item) => item.textContent?.trim() === "Edit details",
      ) ?? null,
    );
    const popup = document.querySelector(".ui-graph-popup")!;
    assert.equal(
      popup.querySelector(".ui-popover-arrow")?.parentElement,
      popup,
    );
    assert.ok(popup.querySelector(".ui-popover-header .ui-popover-title"));
    const input = popup.querySelector(
      '.ui-popover-core input[name="label"]',
    ) as HTMLInputElement;
    await act(async () => fill(input, "Maya Rivera"));
    await click(button("Save"));
    assert.match(popup.textContent ?? "", /Could not save/);
    assert.equal(input.value, "Maya Rivera");
    assert.ok(view.host.querySelector('[aria-label="Actions for Maya Chen"]'));
    await click(button("Save"));
    assert.equal(document.querySelector(".ui-graph-popup"), null);
    assert.ok(
      view.host.querySelector('[aria-label="Actions for Maya Rivera"]'),
    );
  } finally {
    await view.close();
  }
});

test("reconnect shows the person's displayed name and cancel preserves the relationship", async () => {
  let changes = 0;
  const view = await mount(
    <Diagram
      value={organization}
      editable
      onChange={() => {
        changes++;
      }}
    />,
  );
  try {
    await click(
      edgeActions("Maya Chen", "Sam Rivera"),
    );
    await chooseMenuItem("Change end node");
    const popup = document.querySelector(".ui-graph-popup")!;
    assert.ok(popup);
    assert.match(
      popup.querySelector('[aria-label="Connect to"]')?.textContent ?? "",
      /Sam Rivera/,
    );
    assert.equal(
      popup.querySelector(".ui-popover-arrow")?.parentElement,
      popup,
    );
    await click(button("Cancel"));
    assert.equal(changes, 0);
    assert.equal(document.querySelector(".ui-graph-popup"), null);
    assert.ok(
      edgeActions("Maya Chen", "Sam Rivera"),
    );
  } finally {
    await view.close();
  }
});

test("a role-only reporting connection stays unlabeled when selected or edited", async () => {
  const value = {
    nodes: organization.nodes,
    edges: [{ id: "reports", source: "maya", target: "sam", role: "reporting" }],
  };
  const view = await mount(
    <Diagram value={value} editable onChange={() => {}} />,
  );
  try {
    await click(
      view.host.querySelector('[aria-label="Maya Chen to Sam Rivera"]'),
    );
    const edgeLabel = view.host.querySelector(".ui-graph-edge-label");
    assert.ok(edgeLabel);
    assert.equal(edgeLabel.querySelector(".ui-graph-edge-label__text"), null);
    assert.doesNotMatch(edgeLabel.textContent ?? "", /reporting/i);
    assert.equal(document.querySelector(".ui-graph-edge-popup"), null);
    await click(edgeActions("Maya Chen", "Sam Rivera"));
    await chooseMenuItem("Edit connection");
    const popup = document.querySelector(
      '.ui-graph-edge-popup[aria-label="Edit relationship"]',
    );
    assert.ok(popup);
    assert.equal(
      (popup.querySelector('[name="label"]') as HTMLInputElement).value,
      "",
    );
    assert.equal(popup.querySelector(".ui-graph-edge-label__text"), null);
  } finally {
    await view.close();
  }
});

test("canvas creation actions stay scoped to input and output ports", async () => {
  const node = {
    id: "generator",
    label: "Image generation",
    position: { x: 0, y: 0 },
    width: 240,
    height: 160,
    ports: [
      { id: "prompt", label: "Prompt input", direction: "input", accepts: ["text"] },
      { id: "image", label: "Image output", direction: "output", type: "image" },
    ],
  };
  const actions: unknown[][] = [];
  const view = await mount(
    <NodeView
      data={{
        graphNode: node,
        mode: "canvas",
        canMutate: true,
        pending: false,
        onAction: (...args: unknown[]) => actions.push(args),
        actionsOpen: false,
        onActionsOpenChange() {},
        onToggle() {},
      }}
    />,
  );
  try {
    assert.equal(view.host.querySelectorAll(".ui-graph-node__action-zone").length, 0);
    assert.ok(view.host.querySelector('[aria-label="Actions for Prompt input port"]'));
    assert.ok(view.host.querySelector('[aria-label="Actions for Image output port"]'));
    await click(view.host.querySelector('[aria-label="Add node at Prompt input"]'));
    await click(view.host.querySelector('[aria-label="Add node at Image output"]'));
    assert.deepEqual(
      actions.map(([received, action, portId]) => [received, action, portId]),
      [[node, "parent", "prompt"], [node, "canvas", "image"]],
    );
  } finally {
    await view.close();
  }
});

test("canvas port rails share the content region and infer the header glyph from input capability", async () => {
  const node = {
    id: "result",
    label: "Direction A",
    position: { x: 0, y: 0 },
    ports: [{ id: "source", label: "Image source", direction: "input", accepts: ["image"] }],
  };
  const view = await mount(
    <NodeView
      data={{
        graphNode: node,
        mode: "canvas",
        canMutate: false,
        pending: false,
        renderNode: () => <button>Generate</button>,
        onAction() {},
        actionsOpen: false,
        onActionsOpenChange() {},
        onToggle() {},
      }}
    />,
  );
  try {
    const primary = view.host.querySelector(".ui-layer-card__primary");
    assert.ok(primary);
    assert.equal(primary.querySelector(":scope > button")?.textContent, "Generate");
    assert.ok(primary.querySelector(":scope > .ui-graph-node__ports"));
    assert.ok(view.host.querySelector(".ui-graph-node__canvas-heading svg.lucide-image"));
    assert.equal(view.host.querySelector(".ui-graph-node__canvas-heading svg.lucide-type"), null);
  } finally {
    await view.close();
  }
});

test("diagram disclosure omits an empty footer spacer and preserves numeric zero content", async () => {
  const node = { id: "lead", label: "Lead" };
  const common = {
    graphNode: node,
    mode: "diagram" as const,
    canMutate: false,
    pending: false,
    childCount: 1,
    descendantCount: 2,
    collapsed: false,
    canToggle: true,
    onAction() {},
    actionsOpen: false,
    onActionsOpenChange() {},
    onToggle() {},
  };
  const empty = await mount(<NodeView data={{ ...common, renderNodeFooter: () => null }} />);
  try {
    const footer = empty.host.querySelector(".ui-graph-node__footer");
    assert.ok(footer);
    assert.equal(footer.querySelector(".ui-graph-node__footer-content"), null);
    assert.equal(footer.querySelector(":scope > *")?.className, "ui-graph-node__actions nodrag nopan");
    assert.equal(footer.querySelector(".ui-button")?.textContent?.trim(), "2");
  } finally {
    await empty.close();
  }
  const numeric = await mount(<NodeView data={{ ...common, renderNodeFooter: () => 0 }} />);
  try {
    assert.equal(numeric.host.querySelector(".ui-graph-node__footer-content")?.textContent, "0");
    assert.equal(numeric.host.querySelector(".ui-graph-node__footer")?.querySelector(":scope > *")?.className, "ui-graph-node__footer-content");
  } finally {
    await numeric.close();
  }
});

test("the shared empty state creates the first position through a contextual Popover", async () => {
  function Example() {
    const [value, setValue] = React.useState<
      import("../src/components/ui/graph-types").GraphValue
    >({ nodes: [], edges: [] });
    return (
      <Diagram
        value={value}
        editable
        onChange={(change) =>
          setValue((current) => applyGraphChange(current, change))
        }
      />
    );
  }
  const view = await mount(<Example />);
  try {
    assert.ok(view.host.querySelector('.ui-empty-state[data-align="center"]'));
    await click(button("Create first position"));
    const input = document.querySelector(
      '.ui-graph-popup input[name="label"]',
    ) as HTMLInputElement;
    await act(async () => fill(input, "Product lead"));
    await click(button("Create"));
    assert.equal(view.host.querySelector(".ui-empty-state"), null);
    assert.ok(
      view.host.querySelector('[aria-label="Actions for Product lead"]'),
    );
  } finally {
    await view.close();
  }
});

test("a pending save accepts one mutation while disclosure remains usable", async () => {
  let changes = 0;
  let rejectSave!: (error: Error) => void;
  let pending = true;
  const saved = new Promise<void>((_resolve, reject) => {
    rejectSave = reject;
  });
  void saved.catch(() => {});
  const fail = () => {
    if (!pending) return;
    pending = false;
    rejectSave(Error("Save failed. Try again."));
  };
  function Example() {
    const [value, setValue] = React.useState<GraphValue>(organization);
    return (
      <Diagram
        value={value}
        editable
        onChange={async (change) => {
          changes++;
          if (changes === 1) await saved;
          setValue((current) => applyGraphChange(current, change));
        }}
      />
    );
  }
  const view = await mount(<Example />);
  try {
    await click(
      view.host.querySelector('[aria-label="Actions for Sam Rivera"]'),
    );
    await chooseMenuItem("Edit details");
    const popup = document.querySelector(".ui-graph-popup")!;
    const input = popup.querySelector(
      'input[name="label"]',
    ) as HTMLInputElement;
    await act(async () => fill(input, "Sam Rivera Jr."));
    const form = input.closest("form")!;
    await act(async () => {
      form.dispatchEvent(
        new dom.window.Event("submit", { bubbles: true, cancelable: true }),
      );
      form.dispatchEvent(
        new dom.window.Event("submit", { bubbles: true, cancelable: true }),
      );
    });
    assert.equal(changes, 1);
    assert.equal(
      view.host.querySelector(".ui-graph-surface")?.getAttribute("aria-busy"),
      "true",
    );
    assert.equal(input.disabled, true);
    assert.equal((button("Save") as HTMLButtonElement).disabled, true);
    await click(view.host.querySelector('[aria-label="Collapse Maya Chen; 1 descendants"]'));
    assert.ok(view.host.querySelector('[aria-label="Expand Maya Chen; 1 descendants"]'));
    assert.equal(document.querySelector(".ui-graph-popup"), popup);
    await act(async () => fail());
    assert.equal(changes, 1);
    assert.equal(document.querySelector(".ui-graph-popup"), popup);
    assert.equal(input.value, "Sam Rivera Jr.");
    assert.match(popup.textContent ?? "", /Save failed/);
    assert.equal(input.disabled, false);
    await click(button("Save"));
    assert.equal(changes, 2);
    assert.equal(document.querySelector(".ui-graph-popup"), null);
    assert.equal(
      view.host.querySelector(".ui-graph-surface")?.hasAttribute("aria-busy"),
      false,
    );
    await click(view.host.querySelector('[aria-label="Expand Maya Chen; 1 descendants"]'));
    assert.ok(
      view.host.querySelector('[aria-label="Actions for Sam Rivera Jr."]'),
    );
  } finally {
    fail();
    await view.close();
  }
});

test("read-only viewing keeps disclosure and exposes no mutation routes", async () => {
  let changes = 0;
  const view = await mount(
    <Diagram
      value={organization}
      onChange={() => {
        changes++;
      }}
    />,
  );
  try {
    assert.equal(
      view.host.querySelector(
        '[aria-label^="Actions for"], .ui-graph-node__action-zone',
      ),
      null,
    );
    const maya = view.host.querySelector(".ui-graph-focus-node")!;
    await act(async () => {
      maya.dispatchEvent(
        new dom.window.KeyboardEvent("keydown", { key: "F2", bubbles: true }),
      );
      maya.dispatchEvent(
        new dom.window.KeyboardEvent("keydown", {
          key: "F10",
          shiftKey: true,
          bubbles: true,
        }),
      );
    });
    assert.equal(
      document.querySelector(".ui-graph-popup, .ui-dropdown-menu-popup"),
      null,
    );
    await click(view.host.querySelector('[aria-label="Collapse Maya Chen; 1 descendants"]'));
    assert.equal(
      view.host.querySelectorAll(".ui-graph-document-node").length,
      1,
    );
    await click(view.host.querySelector('[aria-label="Expand Maya Chen; 1 descendants"]'));
    assert.equal(
      view.host.querySelectorAll(".ui-graph-document-node").length,
      2,
    );
    assert.equal(changes, 0);
  } finally {
    await view.close();
  }
});

async function choose(label: string, name: string) {
  const trigger = document.querySelector(`[aria-label="${label}"]`);
  assert.ok(trigger, `missing ${label} select`);
  await click(trigger);
  const option = [...document.querySelectorAll('[role="option"]')].find(
    (item) => item.textContent?.includes(name),
  );
  assert.ok(option, `missing ${name} option for ${label}`);
  await click(option);
}

test("reconnect submits the selected ID and retains edge identity, order and metadata", async () => {
  const initial = {
    nodes: [
      ...organization.nodes,
      { id: "jordan/opaque", label: "Jordan Lee" },
    ],
    edges: [
      {
        ...organization.edges[0],
        data: { contract: "retained" },
        line: "dashed" as const,
      },
      {
        id: "association",
        source: "sam",
        target: "jordan/opaque",
        role: "partner",
      },
    ],
  };
  let current: GraphValue = initial;
  let proposed:
    import("../src/components/ui/graph-types").GraphChange | undefined;
  function Example() {
    const [value, setValue] = React.useState<GraphValue>(initial);
    return (
      <Diagram
        value={value}
        editable
        onChange={(change) => {
          proposed = change;
          current = applyGraphChange(current, change);
          setValue(current);
        }}
      />
    );
  }
  const view = await mount(<Example />);
  try {
    await click(
      edgeActions("Maya Chen", "Sam Rivera"),
    );
    await chooseMenuItem("Change end node");
    await choose("Connect to", "Jordan Lee");
    await click(button("Reconnect"));
    assert.deepEqual(proposed, {
      type: "reconnect",
      edgeId: "reports",
      endpoint: "target",
      nodeId: "jordan/opaque",
      portId: undefined,
    });
    assert.deepEqual(
      current.edges.map((edge) => edge.id),
      ["reports", "association"],
    );
    assert.deepEqual(current.edges[0], {
      ...initial.edges[0],
      target: "jordan/opaque",
      targetPort: undefined,
    });
    assert.equal(current.edges[1], initial.edges[1]);
    assert.equal(document.querySelector(".ui-graph-popup"), null);
  } finally {
    await view.close();
  }
});

test("an invalid reconnect retains its original edge and remains editable", async () => {
  const initial = {
    nodes: [...organization.nodes, { id: "robin", label: "Robin Park" }],
    edges: [
      ...organization.edges,
      { id: "sam-robin", source: "sam", target: "robin", role: "reporting" },
    ],
  };
  let changes = 0;
  const view = await mount(
    <Diagram
      value={initial}
      editable
      onChange={() => {
        changes++;
      }}
    />,
  );
  try {
    await click(
      edgeActions("Maya Chen", "Sam Rivera"),
    );
    await chooseMenuItem("Change start node");
    await choose("Connect from", "Robin Park");
    await click(button("Reconnect"));
    assert.equal(changes, 0);
    assert.match(
      document.querySelector('.ui-graph-popup [role="alert"]')?.textContent ??
        "",
      /cycl/i,
    );
    assert.match(
      document.querySelector('[aria-label="Connect from"]')?.textContent ?? "",
      /Robin Park/,
    );
    assert.ok(
      edgeActions("Maya Chen", "Sam Rivera"),
    );
    await click(button("Cancel"));
    assert.equal(document.querySelector(".ui-graph-popup"), null);
    assert.deepEqual(
      initial.edges.map((edge) => [edge.id, edge.source, edge.target]),
      [
        ["reports", "maya", "sam"],
        ["sam-robin", "sam", "robin"],
      ],
    );
  } finally {
    await view.close();
  }
});

test("typed reconnect rejects an incompatible or full port without sending a mutation", async () => {
  const output = {
    id: "out",
    label: "Text",
    direction: "output" as const,
    type: "text",
  };
  const input = {
    id: "in",
    label: "Text input",
    direction: "input" as const,
    accepts: ["text"],
    maxConnections: 1,
  };
  const initial = {
    nodes: [
      { id: "prompt", label: "Creative brief", ports: [output] },
      { id: "other-prompt", label: "Other brief", ports: [output] },
      { id: "generator", label: "Image generation", ports: [input] },
      {
        id: "image",
        label: "Visual reference",
        ports: [{ ...input, label: "Image input", accepts: ["image"] }],
      },
      { id: "full", label: "Full generator", ports: [input] },
    ],
    edges: [
      {
        id: "data-edge",
        label: "Prompt",
        source: "prompt",
        target: "generator",
        sourcePort: "out",
        targetPort: "in",
        role: "data",
      },
      {
        id: "full-edge",
        source: "other-prompt",
        target: "full",
        sourcePort: "out",
        targetPort: "in",
        role: "data",
      },
    ],
  };
  let changes = 0;
  const view = await mount(
    <Diagram
      value={initial}
      editable
      onChange={() => {
        changes++;
      }}
    />,
  );
  try {
    await click(
      edgeActions("Creative brief", "Image generation"),
    );
    await chooseMenuItem("Change end node");
    await choose("Connect to", "Visual reference");
    await click(button("Reconnect"));
    assert.equal(changes, 0);
    assert.equal(
      document.querySelector('.ui-graph-popup [role="alert"]')?.textContent?.trim(),
      "The selected input does not accept this output.",
    );
    assert.ok(
      edgeActions("Creative brief", "Image generation"),
    );
    await choose("Connect to", "Full generator");
    await click(button("Reconnect"));
    assert.equal(changes, 0);
    assert.match(
      document.querySelector('.ui-graph-popup [role="alert"]')?.textContent ??
        "",
      /capacity/,
    );
    await click(button("Cancel"));
    assert.deepEqual(
      initial.edges.map((edge) => [edge.id, edge.target, edge.targetPort]),
      [
        ["data-edge", "generator", "in"],
        ["full-edge", "full", "in"],
      ],
    );
  } finally {
    await view.close();
  }
});

test("removing an edited node from caller data closes its stale editor", async () => {
  let update!: React.Dispatch<React.SetStateAction<typeof organization>>;
  function Example() {
    const [value, setValue] = React.useState(organization);
    update = setValue;
    return <Diagram value={value} editable onChange={() => {}} />;
  }
  const view = await mount(<Example />);
  try {
    await click(
      view.host.querySelector('[aria-label="Actions for Sam Rivera"]'),
    );
    await click(
      [...document.querySelectorAll('[role="menuitem"]')].find(
        (item) => item.textContent?.trim() === "Edit details",
      ) ?? null,
    );
    assert.ok(document.querySelector(".ui-graph-popup"));
    await act(async () =>
      update({ nodes: [organization.nodes[0]], edges: [] }),
    );
    assert.equal(document.querySelector(".ui-graph-popup"), null);
    assert.equal(
      view.host.querySelectorAll(".ui-graph-document-node").length,
      1,
    );
  } finally {
    await view.close();
  }
});

test("mobile node editors use the canonical bottom Drawer with its grip", async () => {
  const previous = dom.window.matchMedia;
  dom.window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) as any;
  let view: Awaited<ReturnType<typeof mount>> | undefined;
  try {
    view = await mount(<Diagram value={{ nodes: [{ id: "root", label: "Team" }], edges: [] }} editable onChange={() => {}} />);
    await click(document.querySelector('[aria-label="Add child of Team"]'));
    const drawer = document.querySelector('.ui-drawer[aria-label="Add child"]');
    assert.ok(drawer);
    assert.equal(drawer.getAttribute("data-swipe-direction"), "down");
    assert.ok(drawer.querySelector('[data-drawer-auto-grip]'));
    assert.ok(drawer.querySelector('form'));
    assert.equal(document.querySelector('.ui-popover[aria-label="Add child"]'), null);
    await click(drawer.querySelector('[aria-label="Close editor"]'));
    assert.equal(document.querySelector('.ui-drawer:not([data-ending-style])[aria-label="Add child"]'), null);
  } finally {
    await view?.close();
    dom.window.matchMedia = previous;
  }
});

test("canvas coordinate fields submit exact signed decimals and reject empty required values", async () => {
  const changes: unknown[] = [];
  let finish: (() => void) | undefined;
  function Viewport({ nodes }: import("../src/components/ui/graph-view-types").GraphViewportProps) {
    return <div>{nodes.map(node => <NodeView key={node.id} data={node.data} />)}</div>;
  }
  const view = await mount(<GraphSurface mode="canvas" viewport={Viewport} editable value={{nodes:[{id:"point",label:"Point"}],edges:[]}} defaultPositions={{point:{x:-12.3456789,y:44.0000123}}} onChange={change => { changes.push(change); return new Promise<void>(resolve => { finish = resolve; }); }} />);
  try {
    await click(view.host.querySelector('[aria-label="Actions for Point"]'));
    await chooseMenuItem("Set position…");
    const form = document.querySelector<HTMLFormElement>('.ui-graph-popup form')!;
    assert.ok(form);
    const fields = [...form.querySelectorAll<HTMLInputElement>('.ui-number-field-input')];
    assert.equal(fields.length, 2);
    assert.deepEqual(fields.map(field => field.labels?.[0]?.textContent), ["Horizontal position", "Vertical position"]);
    assert.equal(fields[0].value, "-12.3456789");
    assert.equal(fields[1].value, "44.0000123");
    await act(async () => fill(fields[0], ""));
    await click(button("Set position"));
    assert.equal(changes.length, 0, "empty coordinate cannot submit");
    await act(async () => { fill(fields[0], "-123.456789"); fill(fields[1], "0.000012345"); });
    await act(async () => fields[1].blur());
    const submitted = new FormData(form);
    assert.deepEqual(submitted.getAll("x"), ["-123.456789"]);
    assert.deepEqual(submitted.getAll("y"), ["0.000012345"]);
    await click(button("Set position"));
    assert.equal(changes.length, 1);
    assert.deepEqual(changes[0], {type:"position",moves:[{nodeId:"point",position:{x:-123.456789,y:0.000012345},from:{x:-12.3456789,y:44.0000123}}]});
    assert.ok(fields.every(field => field.disabled), "pending edit disables both coordinates");
    await act(async () => finish!());
  } finally {
    finish?.();
    await view.close();
  }
});


test("Diagram ports expose native action discovery without pointer hover", async () => {
  const value = {nodes:[{id:"maya",label:"Maya Chen"}],edges:[]};
  const view = await mount(<Diagram value={value} editable onChange={() => {}} />);
  try {
    const trigger = view.host.querySelector<HTMLButtonElement>('[aria-label="Show actions right of Maya Chen"]');
    assert.ok(trigger);
    await click(trigger);
    assert.equal(document.activeElement?.getAttribute("aria-label"),"Add sibling of Maya Chen");
    assert.ok(trigger.closest(".ui-graph-node__action-zone")?.contains(document.activeElement));
  } finally { await view.close(); }
});
