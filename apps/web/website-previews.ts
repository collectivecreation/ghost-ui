import type { Node, ObjectExpression, Program, Property, SimpleCallExpression, SimpleLiteral } from "estree";
import {headingFragment} from "./src/docs/doc-navigation.ts";

type Heading = { id: string; label: string; depth?: number };
type PreviewRecord = { props: ObjectExpression; legacyId: string; id: string; label: string; heading: Heading; headingId: string };

function nameOf(node: Node | undefined) {
  if (node?.type === "Identifier" || node?.type === "PrivateIdentifier") return node.name;
  if (node?.type === "MemberExpression") {
    const property = node.property;
    return property.type === "Identifier" || property.type === "PrivateIdentifier" ? property.name : undefined;
  }
}

function valueOf(node: Node | undefined) {
  return node?.type === "Literal" ? node.value : undefined;
}

function isNode(value: unknown): value is Node {
  return typeof value === "object" && value !== null && "type" in value && typeof value.type === "string";
}

// Expose the same compiled Preview props to the showcase without rendering a second MDX tree.
export default function websitePreviews() {
  return (tree: Program, file: { path?: string }) => {
    if (
      !String(file.path ?? "")
        .replaceAll("\\", "/")
        .includes("/content/components/")
    )
      return;
    const body = tree.body.find(
      (node) =>
        node.type === "FunctionDeclaration" &&
        node.id?.name === "_createMdxContent",
    );
    if (body?.type !== "FunctionDeclaration") return;
    const records: PreviewRecord[] = [];
    const used = new Set<string>();
    const headingIds = new Set<string>();
    let heading: Heading = { id: "preview", label: "Preview" };
    const literal = (value: SimpleLiteral["value"]): SimpleLiteral => ({ type: "Literal", value });
    const property = (name: string, value: Property["value"]): Property => ({
      type: "Property",
      kind: "init",
      key: { type: "Identifier", name },
      value,
      method: false,
      shorthand: false,
      computed: false,
    });
    const prop = (props: Node | undefined, name: string) =>
      props?.type === "ObjectExpression" ? props.properties.find(
        (node): node is Property =>
          node.type === "Property" &&
          (node.key.type === "Identifier" || node.key.type === "PrivateIdentifier"
            ? node.key.name
            : valueOf(node.key)) === name,
      )?.value : undefined;
    const stringProp = (props: Node | undefined, name: string) => {
      const value = valueOf(prop(props, name));
      if (value === undefined || value === null) return undefined;
      if (typeof value !== "string") throw new Error(`Website Preview requires a string ${name}: ${file.path}`);
      return value;
    };
    const text = (node: Node | null | undefined): string => {
      if (!node) return "";
      if (node.type === "Literal")
        return typeof node.value === "string" ? node.value : "";
      if (node.type === "ArrayExpression")
        return node.elements.map(text).join("");
      if (node.type === "CallExpression")
        return text(prop(node.arguments[1], "children"));
      return "";
    };
    const slug = (value: string) =>
      value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    const accordionLabels = [
      "Single",
      "Inline indicators",
      "Multiple",
      "Controlled",
      "Long titles",
      "Inline long titles",
      "Disabled item",
      "No hover background",
    ];
    function visit(node: Node | null | undefined, nestedFunction = false) {
      if (!node) return;
      const nested = nestedFunction || /Function/.test(node.type);
      if (node.type === "CallExpression") {
        const tag = node.arguments?.[0];
        // A preview-only tab group becomes ordinary examples in the shared reader.
        if (tag?.type === "MemberExpression" && nameOf(tag) === "Root") {
          const group = tag.object.type === "Identifier" ? tag.object.name : undefined;
          const children = prop(node.arguments[1], "children");
          const calls =
            children?.type === "ArrayExpression" ? children.elements : [];
          const isPart = (child: Node | null, part: string): child is SimpleCallExpression => {
            const partTag = child?.type === "CallExpression" ? child.arguments[0] : undefined;
            return partTag?.type === "MemberExpression" && partTag.object.type === "Identifier"
              && partTag.object.name === group && nameOf(partTag) === part;
          };
          const panels = calls.filter((child): child is SimpleCallExpression => isPart(child, "Panel"));
          const list = calls.find((child): child is SimpleCallExpression => isPart(child, "List"));
          const tabs = prop(list?.arguments[1], "children");
          const entries = tabs?.type === "ArrayExpression" ? tabs.elements : [];
          const previews = panels.map((panel) =>
            prop(panel.arguments[1], "children"),
          );
          if (
            group &&
            list &&
            panels.length &&
            calls.every(
              (child) =>
                child?.type === "Literal" ||
                isPart(child, "Panel") ||
                isPart(child, "List"),
            ) &&
            previews.every(
              (preview): preview is SimpleCallExpression =>
                preview?.type === "CallExpression" && nameOf(preview.arguments[0]) === "Preview",
            )
          ) {
            previews.forEach((preview, index) => {
              const value = valueOf(prop(panels[index].arguments[1], "value"));
              const tab = entries.find(
                (child): child is SimpleCallExpression =>
                  isPart(child, "Tab") &&
                  valueOf(prop(child.arguments[1], "value")) === value,
              );
              const label = text(prop(tab?.arguments[1], "children"));
              const previewProps = preview.arguments[1];
              if (label && previewProps?.type === "ObjectExpression" && !prop(previewProps, "exampleLabel"))
                previewProps.properties.push(
                  property("exampleLabel", literal(label)),
                  property("exampleHeadingDepth", literal(Math.min(6, (heading.depth ?? 2) + 1))),
                );
            });
            node.arguments[0] = literal("div");
            node.arguments[1] = {
              type: "ObjectExpression",
              properties: [
                property("children", {
                  type: "ArrayExpression",
                  elements: previews,
                }),
              ],
            };
          }
        }
        const name = nameOf(tag);
        const props = node.arguments?.[1];
        if (name && /^h[1-6]$/.test(name)) {
          const label = text(prop(props, "children"));
          heading = { id: headingFragment(stringProp(props, "id") ?? slug(label)), label, depth: Number(name.slice(1)) };
          headingIds.add(heading.id);
          if (props?.type === "ObjectExpression" && !prop(props, "id")) props.properties.push(property("id", literal(heading.id)));
        }
        if (name === "Preview") {
          if (nested || props?.type !== "ObjectExpression")
            throw new Error(
              `Website Preview must have static document placement: ${file.path}`,
            );
          const filename = valueOf(prop(props, "filename"));
          const base = `example-${slug(typeof filename === "string" ? filename.replace(/\.[^.]+$/, "") : String(records.length + 1))}`;
          let id = base;
          for (let suffix = 2; used.has(id); suffix += 1)
            id = `${base}-${suffix}`;
          used.add(id);
          const component = (String(file.path).split("/").pop() ?? "").replace(/\.mdx$/, "");
          const fromFilename =
            typeof filename === "string"
              ? filename
                  .replace(/\.[^.]+$/, "")
                  .replace(new RegExp(`^${component}-`), "")
                  .replace(/^example-/, "")
                  .replace(/-\d+$/, "")
                  .replaceAll("-", " ")
              : "";
          const label =
            stringProp(props, "exampleLabel") ??
            (String(file.path).endsWith("/accordion.mdx")
              ? accordionLabels[records.length]
              : undefined) ??
            (fromFilename.toLowerCase() === "preview"
              ? !/^(preview|examples)$/i.test(heading.label)
                ? heading.label
                : records.length === 0
                  ? "Default"
                  : `Example ${records.length + 1}`
              : fromFilename
                ? fromFilename[0].toUpperCase() + fromFilename.slice(1)
                : `${heading.label} · ${records.length + 1}`);
          records.push({
            props,
            legacyId: id,
            id,
            label,
            heading,
            headingId: heading.id,
          });
          return;
        }
      }
      for (const [key, child] of Object.entries(node)) {
        if (key === "position" || key === "loc") continue;
        if (Array.isArray(child)) {
          for (const entry of child) if (isNode(entry)) visit(entry, nested);
        } else if (isNode(child)) visit(child, nested);
      }
    }
    // Walk the returned JSX only; the factory retains the original local/import scope.
    const returned = body.body.body.find(
      (node) => node.type === "ReturnStatement",
    );
    if (!returned) return;
    visit(returned.argument);
    if (records.length === 0) return;
    used.clear();
    for (const id of headingIds) used.add(id);
    for (const record of records) {
      const { props, heading } = record;
      const single = records.filter(other => other.heading === heading).length === 1;
      const explicit = stringProp(props, "exampleLabel");
      const merge = headingIds.has(heading.id) && single &&
        !/^examples$/i.test(heading.label) &&
        (!explicit || explicit.trim().toLowerCase() === heading.label.trim().toLowerCase());
      record.label = merge && !/^preview$/i.test(heading.label) ? heading.label : record.label;
      const base = slug(record.label) || "preview";
      let id = merge ? heading.id : base;
      for (let suffix = 2; !merge && used.has(id); suffix += 1) id = `${base}-${suffix}`;
      used.add(id);
      record.id = id;
      // Keep historical filename fragments as aliases, never as visible titles.
      props.properties = props.properties.filter(node => !["exampleId", "exampleLabel", "exampleHeadingDepth", "exampleLabelHidden"].includes(node.type === "Property" ? (nameOf(node.key) ?? "") : ""));
      props.properties.push(
        property("exampleId", literal(id)),
        property("exampleLegacyId", literal(record.legacyId)),
        property("exampleLabel", literal(record.label)),
        property("exampleHeadingDepth", literal(Math.min(6, (heading.depth ?? 2) + 1))),
        property("exampleLabelHidden", literal(merge)),
      );
    }
    const factory = structuredClone(body);
    factory.id.name = "websiteExamples";
    factory.params = [
      {
        type: "AssignmentPattern",
        left: { type: "Identifier", name: "props" },
        right: { type: "ObjectExpression", properties: [] },
      },
    ];
    const factoryReturn = factory.body.body.find((node) => node.type === "ReturnStatement");
    if (!factoryReturn) return;
    factoryReturn.argument =
      {
        type: "ArrayExpression",
        elements: records.map((record) => ({
          type: "ObjectExpression",
          properties: [
            { type: "SpreadElement", argument: record.props },
            property("id", literal(record.id)),
            property("label", literal(record.label)),
            property("headingId", literal(record.headingId)),
          ],
        })),
      };
    const exportsReturn = tree.body.find(
      (node) =>
        node.type === "ReturnStatement" &&
        node.argument?.type === "ObjectExpression",
    );
    if (exportsReturn?.type === "ReturnStatement" && exportsReturn.argument?.type === "ObjectExpression") {
      tree.body.splice(tree.body.indexOf(exportsReturn), 0, factory);
      exportsReturn.argument.properties.push(
        property("websiteExamples", {
          type: "Identifier",
          name: "websiteExamples",
        }),
      );
    } else
      tree.body.push({
        type: "ExportNamedDeclaration",
        declaration: factory,
        specifiers: [],
        source: null,
        attributes: [],
      });
  };
}
