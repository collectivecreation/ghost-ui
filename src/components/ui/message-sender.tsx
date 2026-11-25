import type { ReactNode } from "react";
import { Avatar } from "./avatar";
import "./message-sender.css";

export interface MessageSenderProps {
  name?: string;
  kind?: "human" | "agent" | "unknown";
  avatarUrl?: string;
  seed?: string;
  size?: "xs" | "sm";
  providerLabel?: string;
  providerMark?: ReactNode;
  /** Hide the visible name when a MessageHeader already supplies it. */
  showName?: boolean;
  className?: string;
}

/** Compact, caller-owned identity for a human, AI agent, or unverified sender. */
export function MessageSender({ name, kind = "human", avatarUrl, seed, size = "sm", providerLabel, providerMark, showName = true, className }: MessageSenderProps) {
  const hasName = Boolean(name?.trim());
  const identityKind = kind === "unknown" || (kind === "human" && !hasName) ? "unknown" : kind;
  const displayName = hasName ? name!.trim() : identityKind === "agent" ? "Agent" : "Unknown sender";
  const initials = displayName.split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join("").toUpperCase();
  return (
    <span className={["ui-message-sender", `ui-message-sender--${identityKind}`, className].filter(Boolean).join(" ")}>
      {providerMark && identityKind !== "unknown" ? <Avatar.Wrap>
        <Avatar.Root className={`ui-avatar--${size}`} aria-hidden="true">
          {avatarUrl ? <Avatar.Image src={avatarUrl} alt="" /> : null}
          <Avatar.Fallback><span className="ui-message-sender-mark">{providerMark}</span></Avatar.Fallback>
        </Avatar.Root>
        {identityKind === "agent" ? <Avatar.Status tone="ai" indicator="icon" /> : null}
      </Avatar.Wrap> : <Avatar name={displayName} initials={initials} kind={identityKind} src={avatarUrl} seed={seed ?? name?.trim()} size={size} aria-hidden="true" />}
      <span className={showName ? "ui-message-sender-name" : "ui-sr-only"}>{displayName}</span>
      {identityKind === "agent" ? <span className="ui-sr-only">AI agent</span> : null}
      {identityKind === "unknown" && hasName ? <span className="ui-sr-only">Unknown identity</span> : null}
      {providerLabel ? <span className="ui-sr-only">{providerLabel}</span> : null}
    </span>
  );
}
