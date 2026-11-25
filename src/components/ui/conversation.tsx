"use client";

import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ComponentRef,
  type ReactNode,
} from "react";
import { Button } from "./button";
import type { ChatAuthor, ChatMessage } from "./chat-model";
import { MessageGroupProvider, type MessagePresentation } from "./message";
import { deriveConversationGroups, type ConversationGroupPosition } from "./conversation-grouping";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "./message-scroller";
import "./conversation.css";

interface ConversationConfig {
  groupWindowMs: number;
  getGroupKey?: (message: ChatMessage) => string | null;
  currentUserId?: string;
  participants?: readonly ConversationParticipant[];
}

export interface ConversationParticipant extends ChatAuthor { id: string; kind: "human" | "agent"; }
const ConversationConfigContext = createContext<ConversationConfig>({ groupWindowMs: 300000 });

export interface ConversationProps extends ComponentPropsWithoutRef<"section"> {
  label?: string;
  follow?: "when-at-end" | "never";
  initialPosition?: "start" | "end";
  groupWindowMs?: number;
  getGroupKey?: (message: ChatMessage) => string | null;
  currentUserId?: string;
  participants?: readonly ConversationParticipant[];
  live?: boolean;
  announcement?: string;
  children?: ReactNode;
}

export interface ConversationContentProps extends ComponentPropsWithoutRef<"div"> {
  children?: ReactNode;
}

export interface ConversationItemProps extends ComponentPropsWithoutRef<"div"> {
  id: string;
  message?: ChatMessage;
  anchor?: boolean;
  children?: ReactNode;
  /** Internal derived position. Explicit Message.groupPosition still wins. */
  _groupPosition?: ConversationGroupPosition;
}

export interface ConversationEmptyProps extends ComponentPropsWithoutRef<"div"> {
  children?: ReactNode;
}

export interface ConversationStatusProps extends ComponentPropsWithoutRef<"div"> {
  children?: ReactNode;
}

const ConversationItem = forwardRef<HTMLDivElement, ConversationItemProps>(function ConversationItem(
  { id, message, anchor = false, _groupPosition, className, children, ...props },
  ref,
) {
  const config = useContext(ConversationConfigContext);
  const position = _groupPosition ?? "single";
  const author = message?.author;
  const senderId = author?.id;
  const participant = senderId ? config.participants?.find((item) => item.id === senderId) : undefined;
  const knownSelf = Boolean(senderId && config.currentUserId && senderId === config.currentUserId);
  const roster = config.participants;
  const ids = roster?.map((item) => item.id);
  const currentParticipant = roster?.find((item) => item.id === config.currentUserId);
  const completeRoster = Boolean(config.currentUserId?.trim() && senderId?.trim() && currentParticipant?.kind === "human" && roster?.length && roster.every((item) => Boolean(item.id.trim()) && (item.kind === "human" || item.kind === "agent")) && new Set(ids).size === ids?.length && ids?.includes(config.currentUserId) && ids.includes(senderId));
  const knownCurrentUserContext = Boolean(senderId && config.currentUserId);
  const humanCount = completeRoster ? roster!.filter((item) => item.kind === "human").length : undefined;
  const agentCount = completeRoster ? roster!.filter((item) => item.kind === "agent").length : undefined;
  const total = humanCount !== undefined && agentCount !== undefined ? humanCount + agentCount : undefined;
  const oneToOne = total === 2 && humanCount === 1 && agentCount === 1;
  const twoHumans = total === 2 && humanCount === 2 && agentCount === 0;
  const kind = author?.kind ?? participant?.kind ?? (message?.actor === "assistant" ? "agent" : message?.actor === "user" ? "human" : undefined);
  const presentation: MessagePresentation = {
    ...(senderId ? { senderId, author } : {}),
    ...(kind ? { senderKind: kind } : {}),
    ...(knownCurrentUserContext ? { self: knownSelf, align: knownSelf ? "end" : "start" as const } : {}),
    ...(kind === "agent" ? { appearance: "plain" } : knownSelf ? { appearance: "subtle" } : knownCurrentUserContext && kind === "human" ? { appearance: "subtle-alt" } : {}),
    ...(completeRoster && (oneToOne || twoHumans || knownSelf) ? { hideIdentity: true } : {}),
    ...(completeRoster ? { actionsReveal: !(oneToOne && kind === "agent") } : {}),
    ...(completeRoster ? { metadataAtRest: !(oneToOne && kind === "human") } : {}),
  };
  return (
    <MessageGroupProvider groupPosition={position} presentation={presentation}>
      <MessageScrollerItem
        ref={ref}
        messageId={id}
        scrollAnchor={anchor}
        id={id}
        className={["ui-conversation-item", className].filter(Boolean).join(" ")}
        data-group-position={position}
        {...props}
      >
        {children}
      </MessageScrollerItem>
    </MessageGroupProvider>
  );
});

const ConversationContent = forwardRef<HTMLDivElement, ConversationContentProps>(function ConversationContent(
  { className, children, ...props },
  ref,
) {
  const config = useContext(ConversationConfigContext);
  const childArray = Children.toArray(children);
  const descriptors = childArray.map((child) => {
    if (!isValidElement<ConversationItemProps>(child) || child.type !== ConversationItem) return { id: "", message: undefined };
    return { id: child.props.id, message: child.props.message };
  });
  const groups = useMemo(() => deriveConversationGroups(descriptors, config), [config, descriptors]);
  const mappedChildren = childArray.map((child, index) => {
    if (!isValidElement<ConversationItemProps>(child) || child.type !== ConversationItem) return child;
    const position = groups.get(child.props.id) ?? "single";
    return <ConversationItem key={child.key ?? `${child.props.id}-${index}`} {...child.props} _groupPosition={position} />;
  });
  return (
    <MessageScrollerContent ref={ref} className={["ui-conversation-content", className].filter(Boolean).join(" ")} {...props}>
      {mappedChildren}
    </MessageScrollerContent>
  );
});

const ConversationEmpty = forwardRef<HTMLDivElement, ConversationEmptyProps>(function ConversationEmpty(
  { className, children, ...props },
  ref,
) {
  return <div ref={ref} className={["ui-conversation-empty", className].filter(Boolean).join(" ")} {...props}>{children}</div>;
});

const ConversationStatus = forwardRef<HTMLDivElement, ConversationStatusProps>(function ConversationStatus(
  { className, children, ...props },
  ref,
) {
  return <div ref={ref} className={["ui-conversation-status", className].filter(Boolean).join(" ")} role="status" aria-live="off" {...props}>{children}</div>;
});

const ConversationScrollButton = forwardRef<ComponentRef<typeof Button>, ComponentPropsWithoutRef<typeof Button>>(function ConversationScrollButton(
  { className, children, ...props },
  ref,
) {
  return (
    <MessageScrollerButton
      ref={ref}
      type="button"
      size="icon-sm"
      dataSlot="button"
      className={["ui-conversation-scroll-button", className].filter(Boolean).join(" ")}
      aria-label="Jump to latest"
      {...props}
    >
      {children}
    </MessageScrollerButton>
  );
});

const Conversation = forwardRef<HTMLElement, ConversationProps>(function Conversation(
  {
    label = "Conversation",
    follow = "when-at-end",
    initialPosition = "end",
    groupWindowMs = 300000,
    getGroupKey,
    currentUserId,
    participants,
    live = false,
    announcement,
    className,
    children,
    ...props
  },
  ref,
) {
  const [announcementText, setAnnouncementText] = useState("");
  const previousAnnouncement = useRef<string | undefined>(announcement);
  const config = useMemo(() => ({ groupWindowMs, getGroupKey, currentUserId, participants }), [currentUserId, getGroupKey, groupWindowMs, participants]);

  useEffect(() => {
    if (announcement !== previousAnnouncement.current) {
      previousAnnouncement.current = announcement;
      setAnnouncementText(announcement ?? "");
    }
  }, [announcement]);

  return (
    <MessageScrollerProvider autoScroll={follow === "when-at-end"} defaultScrollPosition={initialPosition} scrollPreviousItemPeek={0}>
      <ConversationConfigContext.Provider value={config}>
        <section
          ref={ref}
          className={["ui-conversation", className].filter(Boolean).join(" ")}
          data-live={live ? "true" : undefined}
          data-follow={follow}
          data-initial-position={initialPosition}
          aria-label={props["aria-label"] ?? label}
          {...props}
        >
          <MessageScroller className="ui-conversation-scroller">
            <MessageScrollerViewport className="ui-conversation-viewport" role="log" label={`${label} messages`}>
              {children}
            </MessageScrollerViewport>
          </MessageScroller>
          <div className="ui-conversation-announcement" role="status" aria-live="polite" aria-atomic="true">{announcementText}</div>
        </section>
      </ConversationConfigContext.Provider>
    </MessageScrollerProvider>
  );
});

export { Conversation, ConversationContent, ConversationItem, ConversationEmpty, ConversationStatus, ConversationScrollButton };
