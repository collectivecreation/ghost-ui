"use client";

import * as React from "react";
import { Avatar as BaseAvatar } from "@base-ui/react/avatar";
import { createLucideIcon, UserRound } from "lucide-react";
import { cn } from '@/lib/utils'
import type { MemberTone } from './member-types'
import { styled } from './base-styled';
import { Astroid } from './internal/astroid';
import { diceAvatarUrl } from './avatar-starters';

/** @license
 * Lucide QuestionMark, https://lucide.dev/icons/question-mark (ISC).
 * Copyright (c) 2026 Lucide Icons and Contributors.
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 */
// Backport the official glyph for the installed Lucide renderer.
const QuestionMark = createLucideIcon("QuestionMark", [
  ["path", { d: "M12 15c0-2.48 5-2.99 5-6.5a5 4.5 0 00-10 0", key: "question" }],
  ["path", { d: "M12 20h.01", key: "dot" }],
]);

export type AvatarStatusTone = "success" | "warning" | "danger" | "neutral" | "primary" | "ai" | "unknown";
export type AvatarStatusPosition = "bottom-right" | "bottom-left" | "top-right" | "top-left";
export interface AvatarStatusProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: AvatarStatusTone;
  color?: string;
  position?: AvatarStatusPosition;
  label?: string;
  indicator?: "dot" | "icon";
  /** Adds a quiet attention ring; useful for live, warning, and failed states. */
  pulse?: boolean;
}
export interface AvatarProps extends React.AriaAttributes { name: string; initials?: string; tone?: MemberTone; className?: string; src?: string; seed?: string; kind?: 'human' | 'agent' | 'unknown'; /** Compact identities: xs is 16px, sm is 24px. */ size?: 'xs' | 'sm'; /** Replaces the automatic AI or unknown badge with caller-owned status. Pass null to omit it. */ status?: AvatarStatusProps | null }

const AvatarWrap = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  function AvatarWrap({ className, ...rest }, ref) {
    return <span ref={ref} className={cn("ui-avatar-wrap", className)} {...rest} />;
  },
);

function AvatarStatus({ tone = "success", color, position = "bottom-right", label, indicator = "dot", pulse = false, className, style, children = tone === "ai" && indicator === "icon" ? <Astroid fill="currentColor" aria-hidden="true" /> : tone === "unknown" && indicator === "icon" ? <QuestionMark aria-hidden="true" /> : undefined, ...rest }: AvatarStatusProps) {
  const classes = cn("ui-avatar-status", `ui-avatar-status--${position}`, `ui-avatar-status--${tone}`, `ui-avatar-status--indicator-${indicator}`, color && "ui-avatar-status--custom", className);
  const mergedStyle = color ? ({ ...style, "--ui-status-color": color } as React.CSSProperties) : style;
  const pulseAttr = pulse ? "true" : undefined;
  return label ? <span data-indicator={indicator} data-pulse={pulseAttr} className={classes} style={mergedStyle} {...rest}>{children}<span className="ui-sr-only">{label}</span></span> : <span data-indicator={indicator} data-pulse={pulseAttr} aria-hidden="true" className={classes} style={mergedStyle} {...rest}>{children}</span>;
}

function AvatarIdentity({ name, initials, tone = 'neutral', className, src, seed, kind, size, status, 'aria-hidden': ariaHidden, ...ariaProps }: AvatarProps) {
  const hidden = ariaHidden === true || ariaHidden === "true";
  const unknown = kind === 'unknown';
  const fallback = name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const imageSrc = unknown ? undefined : src ?? (seed !== undefined || kind !== undefined ? diceAvatarUrl(kind === 'agent' ? 'gaze' : 'dylan', seed ?? name) : undefined)
  const sizeClass = size === 'xs' ? 'ui-avatar--xs' : size === 'sm' ? 'ui-avatar--sm' : undefined
  const identity = imageSrc
    ? <Avatar.Root className={cn(`ui-avatar--${tone}`, sizeClass, className)} role={hidden ? undefined : 'img'} aria-label={hidden ? undefined : name} aria-hidden={ariaHidden} {...ariaProps}><Avatar.Image src={imageSrc} alt="" /><Avatar.Fallback>{initials ?? fallback}</Avatar.Fallback></Avatar.Root>
    : unknown
      ? <Avatar.Root className={cn(`ui-avatar--${tone}`, sizeClass, className)} role={hidden ? undefined : 'img'} aria-label={hidden ? undefined : name} aria-hidden={ariaHidden} {...ariaProps}><Avatar.Fallback /></Avatar.Root>
      : <span className={cn('ui-avatar', `ui-avatar--${tone}`, sizeClass, className)} role={hidden ? undefined : 'img'} aria-label={hidden ? undefined : name} aria-hidden={ariaHidden} {...ariaProps}>{initials ?? fallback}</span>
  const statusNode = status === undefined
    ? kind === 'agent' && imageSrc ? <Avatar.Status tone="ai" indicator="icon" label={hidden ? undefined : "AI agent"} /> : unknown ? <Avatar.Status tone="unknown" indicator="icon" /> : null
    : status === null ? null : <Avatar.Status {...status} />
  return statusNode ? <Avatar.Wrap>{identity}{statusNode}</Avatar.Wrap> : identity
}

const AvatarFallback = styled(BaseAvatar.Fallback, "ui-avatar-fallback");

function Fallback({ children = <UserRound className="ui-avatar-fallback-icon" aria-hidden="true" />, ...props }: React.ComponentProps<typeof AvatarFallback>) {
  return <AvatarFallback {...props}>{children}</AvatarFallback>;
}

// One public owner supports Ghost's identity API and the compound Base UI API.
export const Avatar = Object.assign(AvatarIdentity, {
  ...BaseAvatar,
  Root: styled(BaseAvatar.Root, "ui-avatar"),
  Image: styled(BaseAvatar.Image, "ui-avatar-image"),
  Fallback,
  Wrap: AvatarWrap,
  Status: AvatarStatus,
});
