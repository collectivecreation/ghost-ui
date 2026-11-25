"use client";

import "./foundation.css";
import * as React from "react";

/**
 * Internal adapter shared by Ghost components that compose Base UI behavior.
 * It owns no public component names and is not a registry item.
 */
type RenderProp<C extends React.ElementType> = React.ComponentProps<C> extends { render?: infer Render } ? Render : never;

export function styled<C extends React.ElementType>(Component: C, classes: string, defaultRender?: RenderProp<C>): C {
  const Part = React.forwardRef<unknown, Record<string, unknown>>(
    function StyledPart(props, ref) {
      const { className, ...rest } = props;
      if (defaultRender !== undefined && rest.render === undefined) rest.render = defaultRender;
      const merged =
        typeof className === "function"
          ? (state: unknown) => [classes, className(state)].filter(Boolean).join(" ")
          : [classes, className].filter(Boolean).join(" ");
      return React.createElement(Component as React.ElementType, {
        ...rest,
        ref,
        className: merged,
      });
    },
  );
  Part.displayName = `Styled(${typeof Component === "string" ? Component : ((Component as { displayName?: string }).displayName ?? "BasePart")})`;
  return Part as unknown as C;
}

/** Track clipped options without changing the list's rendering or scroll owner. */
export function scrollFadeStyled<C extends React.ElementType>(Component: C, classes: string): C {
  const List = styled(Component, classes);
  const Part = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(function ScrollFadeList(props, ref) {
    const [node, setNode] = React.useState<HTMLElement | null>(null);
    const setRef = React.useCallback((element: HTMLElement | null) => {
      setNode(element);
      if (typeof ref === "function") return ref(element);
      if (ref) ref.current = element;
    }, [ref]);
    React.useLayoutEffect(() => {
      if (!node) return;
      const update = () => {
        node.toggleAttribute("data-scroll-fade-start", node.scrollTop > 1);
        node.toggleAttribute("data-scroll-fade-end", node.scrollHeight - node.clientHeight - node.scrollTop > 1);
      };
      update();
      node.addEventListener("scroll", update, { passive: true });
      const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
      resize?.observe(node);
      const changes = new MutationObserver(update);
      changes.observe(node, { childList: true, subtree: true, characterData: true });
      return () => {
        node.removeEventListener("scroll", update);
        resize?.disconnect();
        changes.disconnect();
      };
    }, [node]);
    return React.createElement(List as React.ElementType, { ...props, ref: setRef });
  });
  return Part as unknown as C;
}

function hasFeedbackContent(children: React.ReactNode): boolean | undefined {
  if (children == null || typeof children === "boolean" || children === "") return false;
  if (Array.isArray(children)) {
    const content = children.map(hasFeedbackContent);
    return content.includes(true) ? true : content.includes(undefined) ? undefined : false;
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(children)) {
    if (children.type === React.Fragment) return hasFeedbackContent(children.props.children);
    return typeof children.type === "string" ? true : undefined;
  }
  return typeof children === "string" || typeof children === "number" || typeof children === "bigint" ? true : undefined;
}

/** Shared content geometry; Base UI retains the live region and ref. */
export function renderListFeedback({ children, ...props }: React.ComponentPropsWithRef<"div">) {
  // Opaque components retain DOM-based emptiness detection: they may render null.
  const content = hasFeedbackContent(children);
  return <div {...props} data-list-feedback-empty={content === undefined ? undefined : String(!content)}><div className="ui-list-feedback-content">{children}</div></div>;
}

export type ChoiceVariant = "default" | "interactive";

/** Rows and controls inherit the group style unless explicitly overridden. */
export function choiceStyled<C extends React.ElementType>(Component: C, classes: string, defaultVariant?: ChoiceVariant) {
  type Props = React.ComponentPropsWithoutRef<C> & { variant?: ChoiceVariant };
  const Part = styled(Component, classes);
  const Choice = React.forwardRef<React.ComponentRef<C>, Props>(function Choice({ variant = defaultVariant, ...props }, ref) {
    return React.createElement(Part as React.ElementType, { ...props, ref, "data-choice-variant": variant });
  });
  Choice.displayName = `Choice(${classes})`;
  return Choice;
}

/**
 * Menu rows need a real element around their label: CSS cannot see text nodes, so a
 * bare `<Icon />Label` row would be indistinguishable from a trailing `Label<Icon />`.
 * Wrapping the label keeps `svg:first-child` an honest "leading icon" signal.
 * Text is grouped into runs so rich labels (`Add <strong>node</strong>`) stay one
 * flex item instead of gaining a gap between every text segment.
 */
const INLINE_TAGS = new Set(["a", "abbr", "b", "bdi", "bdo", "br", "cite", "code", "data", "del", "dfn", "em", "i", "ins", "kbd", "label", "mark", "q", "s", "samp", "small", "span", "strong", "sub", "sup", "time", "u", "var", "wbr"]);
const SLOT_CLASSES = ["ui-kbd", "ui-kbd-group", "ui-menu-item-text", "ui-menu-item-icon", "ui-menu-item-indicator", "ui-select-item-indicator"];

function isTextNode(node: React.ReactNode): node is string | number {
  return typeof node === "string" || typeof node === "number";
}

function isSlotPart(node: React.ReactNode) {
  if (!React.isValidElement<{ className?: unknown; "data-menu-trailing"?: unknown; "data-submenu-icon"?: unknown }>(node)) return false;
  if (node.type === "svg" || node.type === "img") return true;
  const { className, ...data } = node.props;
  return (typeof className === "string" && className.split(/\s+/).some(name => SLOT_CLASSES.includes(name)))
    || data["data-menu-trailing"] !== undefined
    || data["data-submenu-icon"] !== undefined;
}

function isInlineElement(node: React.ReactNode) {
  return React.isValidElement(node) && typeof node.type === "string" && INLINE_TAGS.has(node.type);
}

function flattenChildren(children: React.ReactNode): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  React.Children.forEach(children, (child) => {
    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment) {
      nodes.push(...flattenChildren(child.props.children));
    } else {
      nodes.push(child);
    }
  });
  return nodes;
}

function wrapItemText(children: React.ReactNode): React.ReactNode {
  const output: React.ReactNode[] = [];
  let run: React.ReactNode[] = [];
  const flush = () => {
    if (!run.length) return;
    output.push(run.some(isTextNode)
      ? <span key={`label-${output.length}`} className="ui-menu-item-text">{run}</span>
      : run);
    run = [];
  };
  for (const node of flattenChildren(children)) {
    if (isSlotPart(node)) { flush(); output.push(node); continue; }
    if (isTextNode(node)) {
      // Whitespace between elements is JSX formatting, not label content.
      if (typeof node === "string" && !node.trim() && !run.length) continue;
      run.push(node);
      continue;
    }
    if (isInlineElement(node)) { run.push(node); continue; }
    flush();
    output.push(node);
  }
  flush();
  return output;
}

export function menuItemStyled<C extends React.ElementType>(Component: C, classes: string): C {
  const Part = styled(Component, classes);
  const LabelledPart = React.forwardRef<unknown, Record<string, unknown>>(
    function MenuItemPart({ children, ...props }, ref) {
      return React.createElement(Part as React.ElementType, { ...props, ref }, wrapItemText(children as React.ReactNode));
    },
  );
  LabelledPart.displayName = `MenuItem(${classes})`;
  return LabelledPart as unknown as C;
}
