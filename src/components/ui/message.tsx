"use client";

import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useLayoutEffect,
  useMemo,
  useId,
  useRef,
  useState,
  useContext,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import { useRender } from "@base-ui/react/use-render";
import type { ChatActor, MessageStatus } from "./chat-model";
import { Toolbar } from "./toolbar";
import { Button } from "./button";
import { ChevronDown, ChevronUp } from "lucide-react";
import "./message.css";

export type MessageGroupPosition = "single" | "first" | "middle" | "last";
export type MessageAppearance =
  | "solid"
  | "subtle"
  | "subtle-alt"
  | "muted"
  | "tinted"
  | "outline"
  | "plain"
  | "critical";
export type MessageAlign = "start" | "end" | "center";
export type MessageReactionSide = "top" | "bottom";
export type MessageReactionAlign = "start" | "end";

interface MessageGroupContextValue {
  groupPosition: MessageGroupPosition;
  presentation?: MessagePresentation;
}

export interface MessagePresentation {
  self?: boolean;
  align?: MessageAlign;
  appearance?: MessageAppearance;
  hideIdentity?: boolean;
  senderId?: string;
  senderKind?: "human" | "agent";
  actionsReveal?: boolean;
  metadataAtRest?: boolean;
}

const MessageAlignmentContext = createContext<MessageAlign | null>(null);
const MessageToolbarContext = createContext(false);

interface MessageExpansionContextValue {
  id: string;
  canExpand: boolean;
  expanded: boolean;
  expandedState: RefObject<boolean>;
  setExpanded: (expanded: boolean) => void;
  hasOverflow: boolean;
  setHasOverflow: (overflow: boolean) => void;
  expandedSize: number;
  setExpandedSize: (size: number) => void;
  pointerMotion: boolean;
  setPointerMotion: (enabled: boolean) => void;
  content: React.RefObject<HTMLElement | null>;
  trigger: React.RefObject<HTMLButtonElement | null>;
}
const MessageExpansionContext = createContext<MessageExpansionContextValue | null>(null);

/** Internal composition seam for controls that join the canonical Toolbar. */
export function useMessageToolbar(): boolean {
  return useContext(MessageToolbarContext);
}

export function useMessageAlignment(): MessageAlign | undefined {
  return useContext(MessageAlignmentContext) ?? undefined;
}

const MessageGroupContext = createContext<MessageGroupContextValue | null>(
  null,
);

export interface MessageGroupProviderProps {
  groupPosition: MessageGroupPosition;
  presentation?: MessagePresentation;
  children?: ReactNode;
}

/** Supplies a derived group position without coupling Message to Conversation. */
export function MessageGroupProvider({
  groupPosition,
  presentation,
  children,
}: MessageGroupProviderProps) {
  return (
    <MessageGroupContext.Provider value={{ groupPosition, presentation }}>
      {children}
    </MessageGroupContext.Provider>
  );
}

export function useMessageGroup(): MessageGroupPosition | undefined {
  return useContext(MessageGroupContext)?.groupPosition;
}

export interface MessageGroupProps extends ComponentPropsWithoutRef<"div"> {
  children?: ReactNode;
}

/** Groups adjacent messages from the same sender and alignment. */
export function MessageGroup({
  className,
  children,
  ...props
}: MessageGroupProps) {
  const items = Children.toArray(children);
  const positions = items.map((item, index) => {
    if (!isMessageElement(item)) return "single" as const;
    const previous = items[index - 1];
    const next = items[index + 1];
    const samePrevious =
      isMessageElement(previous) && sameSender(previous.props, item.props);
    const sameNext =
      isMessageElement(next) && sameSender(next.props, item.props);
    if (!samePrevious && sameNext) return "first" as const;
    if (samePrevious && sameNext) return "middle" as const;
    if (samePrevious) return "last" as const;
    return "single" as const;
  });

  return (
    <div
      className={["ui-message-group", className].filter(Boolean).join(" ")}
      {...props}
    >
      {items.map((item, index) => (
        <MessageGroupProvider
          key={isValidElement(item) ? (item.key ?? index) : index}
          groupPosition={positions[index]}
        >
          {item}
        </MessageGroupProvider>
      ))}
    </div>
  );
}

function sameSender(a: MessageProps, b: MessageProps) {
  const alignment = (message: MessageProps) =>
    message.align ??
    (message.actor === "assistant" || message.actor === "system" || (message.actor === "user" && message.self === false)
      ? "start"
      : message.actor === "user"
        ? "end"
        : "start");
  return (
    a.actor === b.actor &&
    Boolean(a.senderId && b.senderId) &&
    a.senderId === b.senderId &&
    alignment(a) === alignment(b)
  );
}

function isMessageElement(node: ReactNode): node is ReactElement<MessageProps> {
  return isValidElement<MessageProps>(node) && node.type === Message;
}

export interface MessageProps extends ComponentPropsWithoutRef<"article"> {
  actor: ChatActor;
  /** Marks a user-authored message as the current user's own message. */
  self?: boolean;
  senderId?: string;
  status?: MessageStatus;
  groupPosition?: MessageGroupPosition;
  align?: MessageAlign;
  /** Keep message commands hidden until the message is hovered, focused, tapped, or opened. */
  actionsReveal?: boolean;
  /** Keep caller-supplied time, receipt, and citation metadata visible at rest. */
  metadataAtRest?: boolean;
  label?: string;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  children?: ReactNode;
}

export const Message = forwardRef<HTMLElement, MessageProps>(function Message(
  {
    actor,
    self: explicitSelf,
    senderId,
    status = "complete",
    groupPosition: explicitGroupPosition,
    align: explicitAlign,
    actionsReveal: explicitActionsReveal,
    metadataAtRest: explicitMetadataAtRest,
    label,
    expanded: controlledExpanded,
    defaultExpanded = false,
    onExpandedChange,
    className,
    children,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    onClick,
    ...props
  },
  ref,
) {
  const [interacted, setInteracted] = useState(false);
  const expansionId = useId();
  const [uncontrolledExpanded, setUncontrolledExpanded] = useState(defaultExpanded);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [expandedSize, setExpandedSize] = useState(0);
  const [pointerMotion, setPointerMotion] = useState(false);
  const expansionContent = useRef<HTMLElement>(null);
  const expansionTrigger = useRef<HTMLButtonElement>(null);
  const expanded = controlledExpanded ?? uncontrolledExpanded;
  const expandedState = useRef(expanded);
  expandedState.current = expanded;
  const setExpanded = useCallback((next: boolean) => {
    if (controlledExpanded === undefined) setUncontrolledExpanded(next);
    onExpandedChange?.(next);
  }, [controlledExpanded, onExpandedChange]);
  const groupContext = useContext(MessageGroupContext);
  const presentation = groupContext?.presentation;
  const senderKind = presentation?.senderKind ?? (actor === "user" ? "human" : actor === "assistant" ? "agent" : "system");
  const expansion = useMemo(() => ({ id: expansionId, canExpand: senderKind === "human", expanded, expandedState, setExpanded, hasOverflow, setHasOverflow, expandedSize, setExpandedSize, pointerMotion, setPointerMotion, content: expansionContent, trigger: expansionTrigger }), [expansionId, senderKind, expanded, setExpanded, hasOverflow, expandedSize, pointerMotion]);
  const groupPosition = explicitGroupPosition ?? groupContext?.groupPosition ?? "single";
  const resolvedSenderId = senderId ?? presentation?.senderId;
  const self = explicitSelf ?? presentation?.self ?? (actor === "user");
  const align = explicitAlign ?? presentation?.align ??
    (actor === "assistant" || actor === "system" || (actor === "user" && self !== true) ? "start" : "end");
  const resolvedActionsReveal = explicitActionsReveal ?? presentation?.actionsReveal ?? actor === "user";
  const resolvedMetadataAtRest = explicitMetadataAtRest ?? presentation?.metadataAtRest ?? (actor !== "user" || !self);
  const resolvedPresentation = {
    ...presentation,
    self,
    align,
    senderId: resolvedSenderId,
    actionsReveal: resolvedActionsReveal,
    metadataAtRest: resolvedMetadataAtRest,
    ...(senderKind !== "system" ? { senderKind } : {}),
    ...(actor === "user" && explicitSelf !== undefined ? { appearance: explicitSelf ? "subtle" as const : "subtle-alt" as const } : {}),
  };
  const classes = ["ui-message", className].filter(Boolean).join(" ");
  const fallbackLabel = `${actor[0].toUpperCase()}${actor.slice(1)} message`;

  return (
    <article
      ref={ref}
      className={classes}
      data-actor={actor}
      data-sender-kind={senderKind}
      data-self={actor === "user" && self !== undefined ? self : undefined}
      data-sender-id={resolvedSenderId}
      data-status={status}
      data-group-position={groupPosition}
      data-align={align}
      data-actions-reveal={resolvedActionsReveal || undefined}
      data-metadata-at-rest={String(resolvedMetadataAtRest)}
      data-interacted={interacted || undefined}
      aria-busy={status === "streaming" || undefined}
      aria-label={
        ariaLabelledBy ? undefined : (ariaLabel ?? label ?? fallbackLabel)
      }
      aria-labelledby={ariaLabelledBy}
      onClick={(event) => {
        if (!(event.target instanceof Element) || !event.target.closest("button,a,input,textarea,select,[role=button]")) setInteracted(true);
        onClick?.(event);
      }}
      {...props}
    >
      <MessageAlignmentContext.Provider value={align}>
        <MessageExpansionContext.Provider value={expansion}>
        <MessagePresentationContext.Provider value={resolvedPresentation}>
        <MessageActorContext.Provider value={actor}>
          {children}
        </MessageActorContext.Provider>
        </MessagePresentationContext.Provider>
        </MessageExpansionContext.Provider>
      </MessageAlignmentContext.Provider>
    </article>
  );
});

export interface MessageBodyProps extends ComponentPropsWithoutRef<"div"> {
  appearance?: MessageAppearance;
  actor?: ChatActor;
  children?: ReactNode;
}

const defaultAppearance: Record<ChatActor, MessageAppearance> = {
  assistant: "plain",
  user: "subtle",
  system: "plain",
};

export const MessageBody = forwardRef<HTMLDivElement, MessageBodyProps>(
  function MessageBody(
    { appearance, actor: explicitActor, className, children, ...props },
    ref,
  ) {
    const contextActor = useContext(MessageActorContext);
    const actor = explicitActor ?? contextActor ?? "assistant";
    const presentation = useContext(MessagePresentationContext);
    const resolvedAppearance = appearance ?? (explicitActor && explicitActor !== contextActor ? defaultAppearance[actor] : presentation?.appearance) ??
      (actor === "user" && presentation?.self === false ? "subtle-alt" : defaultAppearance[actor]);
    const classes = ["ui-message-body", "ui-radius-container", className].filter(Boolean).join(" ");
    return (
      <div
        ref={ref}
        className={classes}
        data-slot="message-body"
        data-actor={actor}
        data-appearance={resolvedAppearance}
        data-appearance-explicit={appearance !== undefined}
        {...props}
      >
        {children}
      </div>
    );
  },
);

const MessageActorContext = createContext<ChatActor | null>(null);
const MessagePresentationContext = createContext<MessagePresentation | null>(null);

/** Internal composition context for parts rendered inside a Message. */
export function useMessageActor(): ChatActor | undefined {
  return useContext(MessageActorContext) ?? undefined;
}

export interface MessagePartProps extends ComponentPropsWithoutRef<"div"> {
  children?: ReactNode;
}

function createMessagePart(slot: string, displayName: string) {
  const Part = forwardRef<HTMLDivElement, MessagePartProps>(
    function MessagePart({ className, children, ...props }, ref) {
      const classes = [`ui-message-${slot}`, className]
        .filter(Boolean)
        .join(" ");
      return (
        <div
          ref={ref}
          className={classes}
          data-slot={`message-${slot}`}
          {...props}
        >
          {children}
        </div>
      );
    },
  );
  Part.displayName = displayName;
  return Part;
}

function createIdentityPart(slot: "header" | "avatar", displayName: string) {
  const Part = forwardRef<HTMLDivElement, MessagePartProps>(function IdentityPart(
    { className, children, hidden, ...props }, ref,
  ) {
    const presentation = useContext(MessagePresentationContext);
    return <div ref={ref} className={[`ui-message-${slot}`, className].filter(Boolean).join(" ")} data-slot={`message-${slot}`} data-sender-kind={slot === "header" ? presentation?.senderKind : undefined} hidden={hidden ?? presentation?.hideIdentity} {...props}>{children}</div>;
  });
  Part.displayName = displayName;
  return Part;
}
export interface MessageHeaderProps extends useRender.ComponentProps<"div"> {}
export const MessageHeader = forwardRef<HTMLElement, MessageHeaderProps>(function MessageHeader(
  { className, children, hidden, render, style, ...props }, ref,
) {
  const presentation = useContext(MessagePresentationContext);
  const isHidden = hidden ?? presentation?.hideIdentity ?? (isValidElement<{ hidden?: boolean }>(render) ? render.props.hidden : undefined);
  const classes = ["ui-message-header", className].filter(Boolean).join(" ");
  return useRender({
    defaultTagName: "div", render, ref,
    props: { ...props, className: classes, style, "data-slot": "message-header", "data-sender-kind": presentation?.senderKind, hidden: isHidden, children },
  });
});
MessageHeader.displayName = "MessageHeader";
export const MessageAvatar = createIdentityPart("avatar", "MessageAvatar");

export interface MessageContentProps extends MessagePartProps {
  maxLines?: number;
}
export const MessageContent = forwardRef<HTMLDivElement, MessageContentProps>(function MessageContent(
  { maxLines, className, children, style, id, onTransitionEnd, ...props }, ref,
) {
  const expansion = useContext(MessageExpansionContext);
  const generatedId = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<(() => void) | null>(null);
  const validLimit = expansion?.canExpand && Number.isFinite(maxLines) && maxLines! > 0 ? Math.floor(maxLines!) : undefined;
  const setRef = useCallback((node: HTMLDivElement | null) => {
    const previous = contentRef.current;
    contentRef.current = node;
    if (expansion && previous && expansion.content.current === previous) {
      expansion.content.current = null;
      expansion.setHasOverflow(false);
    }
    if (expansion && node && validLimit) expansion.content.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }, [expansion?.content, expansion?.setHasOverflow, ref, validLimit]);
  useLayoutEffect(() => {
    const node = contentRef.current;
    if (!node || !expansion?.canExpand || !Number.isFinite(maxLines) || maxLines! < 1) return;
    let active = true;
    const clippedTabIndexes = new Map<HTMLElement, string | null>();
    const restoreTabIndexes = () => {
      for (const [element, tabIndex] of clippedTabIndexes) {
        if (element.getAttribute("tabindex") === "-1") {
          if (tabIndex === null) element.removeAttribute("tabindex");
          else element.setAttribute("tabindex", tabIndex);
        }
      }
      clippedTabIndexes.clear();
    };
    const measure = () => {
      if (!active) return;
      const lineHeight = Number.parseFloat(node.ownerDocument.defaultView?.getComputedStyle(node).lineHeight ?? "") || 22;
      const limitHeight = Number.isFinite(lineHeight) ? lineHeight * Math.floor(maxLines!) : 0;
      expansion.setHasOverflow(limitHeight > 0 && node.scrollHeight > limitHeight + 1);
      expansion.setExpandedSize(node.scrollHeight);
      if (expansion.expandedState.current) {
        restoreTabIndexes();
        return;
      }
      const contentBottom = node.getBoundingClientRect().top + (expansion.expandedState.current ? node.scrollHeight : limitHeight);
      for (const [element, tabIndex] of clippedTabIndexes) {
        if (!element.isConnected || element.getBoundingClientRect().top < contentBottom) {
          if (element.getAttribute("tabindex") === "-1") {
            if (tabIndex === null) element.removeAttribute("tabindex");
            else element.setAttribute("tabindex", tabIndex);
          }
          clippedTabIndexes.delete(element);
        }
      }
      for (const element of node.querySelectorAll<HTMLElement>('a[href],area[href],button,input,select,textarea,iframe,object,embed,[tabindex],[contenteditable="true"]')) {
        if (element.getBoundingClientRect().top < contentBottom || clippedTabIndexes.has(element)) continue;
        clippedTabIndexes.set(element, element.getAttribute("tabindex"));
        element.setAttribute("tabindex", "-1");
      }
    };
    measureRef.current = measure;
    measure();
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    observer?.observe(node);
    const mutationObserver = new MutationObserver(measure);
    mutationObserver.observe(node, { childList: true, subtree: true, characterData: true });
    const revealHiddenFocus = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !node.contains(target) || expansion.expandedState.current) return;
      const lineHeight = Number.parseFloat(node.ownerDocument.defaultView?.getComputedStyle(node).lineHeight ?? "") || 22;
      const limitHeight = Number.isFinite(lineHeight) ? lineHeight * Math.floor(maxLines!) : 0;
      const contentBottom = node.getBoundingClientRect().top + limitHeight;
      if (target.getBoundingClientRect().top >= contentBottom) expansion.trigger.current?.focus();
    };
    node.addEventListener("focusin", revealHiddenFocus);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => { active = false; measureRef.current = null; restoreTabIndexes(); observer?.disconnect(); mutationObserver.disconnect(); node.removeEventListener("focusin", revealHiddenFocus); window.removeEventListener("resize", measure); };
  }, [expansion?.canExpand, expansion?.expandedState, expansion?.setExpandedSize, expansion?.setHasOverflow, maxLines]);
  useLayoutEffect(() => { measureRef.current?.(); }, [expansion?.expanded]);
  useLayoutEffect(() => {
    const node = contentRef.current;
    if (!node || !expansion?.pointerMotion) return;
    const duration = node.ownerDocument.defaultView?.getComputedStyle(node).transitionDuration ?? "0s";
    if (!duration.split(",").some(value => Number.parseFloat(value) > 0)) expansion.setPointerMotion(false);
  }, [expansion?.expanded, expansion?.pointerMotion, expansion?.setPointerMotion]);
  const clampStyle = validLimit ? { maxBlockSize: expansion?.expanded ? `${expansion.expandedSize}px` : `calc(${validLimit} * 1lh)`, overflow: "hidden" } : undefined;
  return <div id={id ?? (validLimit ? expansion?.id : generatedId)} ref={setRef} className={["ui-message-content", className].filter(Boolean).join(" ")} data-slot="message-content" data-pointer-motion={expansion?.pointerMotion || undefined} onTransitionEnd={(event) => { onTransitionEnd?.(event); if (event.target === event.currentTarget && ["max-block-size", "max-height"].includes(event.propertyName)) expansion?.setPointerMotion(false); }} style={clampStyle ? { ...style, ...clampStyle } : style} {...props}>{children}</div>;
});
MessageContent.displayName = "MessageContent";

export const MessageExpandButton = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof Button>>(function MessageExpandButton(
  { onClick, onPointerDown, onKeyDown, children, className, ...props }, ref,
) {
  const expansion = useContext(MessageExpansionContext);
  const setRef = useCallback((node: HTMLButtonElement | null) => {
    if (expansion) expansion.trigger.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }, [expansion?.trigger, ref]);
  if (!expansion?.canExpand || !expansion.hasOverflow) return null;
  const collapse = () => {
    const content = expansion.content.current;
    if (expansion.expanded && content?.contains(document.activeElement)) expansion.trigger.current?.focus();
    expansion.setExpanded(!expansion.expanded);
  };
  return <Button ref={setRef} type="button" size="xs" variant="text" className={["ui-message-expand-button", className].filter(Boolean).join(" ")} trailingIcon={expansion.expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />} aria-expanded={expansion.expanded} aria-controls={expansion.content.current?.id ?? expansion.id} onPointerDown={(event) => { onPointerDown?.(event); if (!event.defaultPrevented) expansion.setPointerMotion(true); }} onKeyDown={(event) => { onKeyDown?.(event); expansion.setPointerMotion(false); }} onClick={(event) => { onClick?.(event); if (!event.defaultPrevented) collapse(); }} {...props}>{children ?? (expansion.expanded ? "Show less" : "Show more")}</Button>;
});
export const MessageAttachments = createMessagePart(
  "attachments",
  "MessageAttachments",
);
export const MessageFooter = createMessagePart("footer", "MessageFooter");

export interface MessageMetaProps extends Omit<MessagePartProps, "asChild"> {
  /** Inline delivery footprint appended to the final text line inside MessageBody. */
  placement?: "footer" | "inline";
}
export const MessageMeta = forwardRef<HTMLElement, MessageMetaProps>(function MessageMeta({ className, children, placement = "footer", ...props }, ref) {
  const presentation = useContext(MessagePresentationContext);
  const reveal = presentation?.metadataAtRest === false;
  const shared = { className: ["ui-message-meta", className].filter(Boolean).join(" "), "data-slot": "message-meta", "data-placement": placement, "data-context-reveal": reveal || undefined, ...props };
  return placement === "inline"
    ? <span ref={ref as React.Ref<HTMLSpanElement>} {...shared}>{children}</span>
    : <div ref={ref as React.Ref<HTMLDivElement>} {...shared}>{children}</div>;
});
MessageMeta.displayName = "MessageMeta";

export type MessageToolbarProps = ComponentPropsWithoutRef<typeof Toolbar.Root>;

/** Message placement only; Toolbar owns navigation and its composed controls. */
export const MessageToolbar = forwardRef<HTMLDivElement, MessageToolbarProps>(
  function MessageToolbar({ className, children, ...props }, ref) {
    return (
      <MessageToolbarContext.Provider value={true}>
        <Toolbar.Root
          aria-label="Message toolbar"
          {...props}
          ref={ref}
          data-slot="message-toolbar"
          className={typeof className === "function"
            ? state => ["ui-message-toolbar", className(state)].filter(Boolean).join(" ")
            : ["ui-message-toolbar", className].filter(Boolean).join(" ")}
        >
          {children}
        </Toolbar.Root>
      </MessageToolbarContext.Provider>
    );
  },
);

export interface MessageReactionsProps extends ComponentPropsWithoutRef<"div"> {
  side?: MessageReactionSide;
  align?: MessageReactionAlign;
  children?: ReactNode;
}

export const MessageReactions = forwardRef<
  HTMLDivElement,
  MessageReactionsProps
>(function MessageReactions(
  { side = "bottom", align: explicitAlign, className, children, ...props },
  ref,
) {
  const messageAlign = useContext(MessageAlignmentContext);
  const align = explicitAlign ?? (messageAlign === "start" ? "start" : "end");
  const classes = ["ui-message-reactions", className].filter(Boolean).join(" ");
  return (
    <div
      ref={ref}
      className={classes}
      data-slot="message-reactions"
      data-side={side}
      data-align={align}
      {...props}
    >
      {children}
    </div>
  );
});
