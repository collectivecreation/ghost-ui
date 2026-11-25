"use client";

import * as React from "react";
import { Button } from "./button";
import { ChatInputPolicyContext } from "./chat-input-policy";
import "./chat.css";

export type ChatInputPolicy = "allow" | "block";

interface ChatPolicyContextValue {
  inputPolicy: ChatInputPolicy;
  pendingInput: boolean;
  inputMessage: string;
}

const ChatPolicyContext = React.createContext<ChatPolicyContextValue>({
  inputPolicy: "allow",
  pendingInput: false,
  inputMessage: "",
});

export function useChatPolicy(): ChatPolicyContextValue {
  return React.useContext(ChatPolicyContext);
}

export interface ChatProps extends React.ComponentPropsWithoutRef<"section"> {
  label?: string;
  inputPolicy?: ChatInputPolicy;
  pendingInput?: boolean;
  inputMessage?: string;
  children?: React.ReactNode;
}

export const Chat = React.forwardRef<HTMLElement, ChatProps>(function Chat(
  {
    label = "Chat",
    inputPolicy = "allow",
    pendingInput = false,
    inputMessage = "Answer the questions above to continue.",
    className,
    children,
    "aria-label": ariaLabel,
    ...props
  },
  ref,
) {
  const isBlocked = inputPolicy === "block" && pendingInput;
  const descriptionId = `${React.useId().replace(/:/g, "")}-input-policy`;
  const policy = React.useMemo(
    () => ({ inputPolicy, pendingInput, inputMessage }),
    [inputMessage, inputPolicy, pendingInput],
  );
  return (
    <ChatInputPolicyContext.Provider value={{ blocked: isBlocked, descriptionId: isBlocked ? descriptionId : undefined }}>
      <ChatPolicyContext.Provider value={policy}>
        <section
          {...props}
          ref={ref}
          className={["ui-chat ui-radius-container", className].filter(Boolean).join(" ")}
          aria-label={ariaLabel ?? label}
          data-input-policy={inputPolicy}
          data-input-blocked={isBlocked ? "true" : undefined}
        >
          {isBlocked ? <p className="ui-chat-policy-message" id={descriptionId}>{inputMessage}</p> : null}
          {children}
        </section>
      </ChatPolicyContext.Provider>
    </ChatInputPolicyContext.Provider>
  );
});

export interface ChatHeaderProps extends React.ComponentPropsWithoutRef<"header"> {
  children?: React.ReactNode;
}

export const ChatHeader = React.forwardRef<HTMLElement, ChatHeaderProps>(function ChatHeader(
  { className, children, ...props },
  ref,
) {
  return <header {...props} ref={ref} className={["ui-chat-header", className].filter(Boolean).join(" ")}>{children}</header>;
});

export interface ChatContentProps extends React.ComponentPropsWithoutRef<"div"> {
  children?: React.ReactNode;
}

export const ChatContent = React.forwardRef<HTMLDivElement, ChatContentProps>(function ChatContent(
  { className, children, ...props },
  ref,
) {
  return <div {...props} ref={ref} className={["ui-chat-content", className].filter(Boolean).join(" ")}>{children}</div>;
});

export interface ChatFooterProps extends React.ComponentPropsWithoutRef<"footer"> {
  children?: React.ReactNode;
}

export const ChatFooter = React.forwardRef<HTMLElement, ChatFooterProps>(function ChatFooter(
  { className, children, ...props },
  ref,
) {
  return <footer {...props} ref={ref} className={["ui-chat-footer", className].filter(Boolean).join(" ")}>{children}</footer>;
});

export interface ChatStatusProps extends React.ComponentPropsWithoutRef<"div"> {
  kind?: "error" | "connection" | "info";
  message?: React.ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  children?: React.ReactNode;
}

export const ChatStatus = React.forwardRef<HTMLDivElement, ChatStatusProps>(function ChatStatus(
  { kind = "info", message, onRetry, retryLabel = "Retry", className, children, ...props },
  ref,
) {
  const content = children ?? message;
  if (!content && !onRetry) return null;
  return (
    <div
      {...props}
      ref={ref}
      className={["ui-chat-status", `ui-chat-status--${kind}`, className].filter(Boolean).join(" ")}
      data-status-kind={kind}
      role={kind === "error" ? "alert" : "status"}
      aria-live={kind === "error" ? "assertive" : "polite"}
    >
      {content ? <span className="ui-chat-status__message">{content}</span> : null}
      {onRetry ? <Button type="button" variant="ghost" size="sm" onClick={onRetry}>{retryLabel}</Button> : null}
    </div>
  );
});

Chat.displayName = "Chat";
ChatHeader.displayName = "ChatHeader";
ChatContent.displayName = "ChatContent";
ChatFooter.displayName = "ChatFooter";
ChatStatus.displayName = "ChatStatus";
