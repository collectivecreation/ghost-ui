"use client";

import "./foundation.css";
import * as React from "react";
import { mergeProps, useRender, type ComponentRenderFn } from "@base-ui/react";

import "./link.css";

export type LinkUnderline = "auto" | "always" | "hover" | "none";
export type LinkVariant = "default" | "subtle" | "plain";
export type LinkTone = "default" | "mention" | "topic" | "skill";
export type LinkIconPlacement = "right" | "top";
export type LinkKind = "auto" | "external" | "internal" | "anchor" | "email" | "sms" | "phone";

export type LinkState = {
  unavailable: boolean;
  kind: LinkKind;
  variant: LinkVariant;
  tone: LinkTone;
  iconPlacement: LinkIconPlacement;
} & Record<string, unknown>;

export type LinkRenderProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  ref?: React.Ref<HTMLAnchorElement>;
};

export type LinkRender =
  | React.ReactElement
  | ComponentRenderFn<LinkRenderProps, LinkState>;

export interface LinkProps extends Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  "className" | "style"
> {
  underline?: LinkUnderline;
  variant?: LinkVariant;
  tone?: LinkTone;
  kind?: LinkKind;
  icon?: React.ReactNode | false;
  iconPlacement?: LinkIconPlacement;
  iconVisibility?: "hover" | "always";
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  render?: LinkRender;
}

function classes(...values: Array<string | undefined>) {
  return values.filter(Boolean).join(" ");
}

function unavailableHandler<E extends React.SyntheticEvent<HTMLAnchorElement>>(
  handler?: (event: E) => void,
) {
  return (event: E) => {
    handler?.(event);
    event.preventDefault();
  };
}

function guardUnavailableElement(element: React.ReactElement) {
  const currentProps =
    element.props as React.AnchorHTMLAttributes<HTMLAnchorElement>;
  return React.cloneElement(element as React.ReactElement<React.AnchorHTMLAttributes<HTMLAnchorElement>>, {
    href: undefined,
    "aria-disabled": true,
    tabIndex: -1,
    onClick: unavailableHandler(currentProps.onClick),
    onPointerDown: unavailableHandler(currentProps.onPointerDown),
    onAuxClick: unavailableHandler(currentProps.onAuxClick),
  } satisfies React.AnchorHTMLAttributes<HTMLAnchorElement>);
}

function classifyHref(href: unknown): LinkKind {
  if (typeof href !== "string") return "auto";
  const value = href.trim();
  if (!value) return "auto";
  if (/^mailto:/i.test(value)) return "email";
  if (/^sms:/i.test(value)) return "sms";
  if (/^tel:/i.test(value)) return "phone";
  if (value.startsWith("#")) return "anchor";
  if (/^(https?:)?\/\//i.test(value)) return "external";
  // Keep unknown schemes unclassified. Paths and queries remain internal.
  if (/^[a-z][a-z\d+.-]*:/i.test(value)) return "auto";
  return "internal";
}

/*! Lucide icon artwork.
ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2023 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2025.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The MIT License (MIT) (for portions derived from Feather)

Copyright (c) 2013-2023 Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// Exact Lucide SVG geometry. Keep the native anchor usable through lean core compositions.
const destinationIcons: Partial<Record<LinkKind, { name: string; nodes: React.ReactNode }>> = {
  external: { name: "arrow-up-right", nodes: <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></> },
  internal: { name: "arrow-right", nodes: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></> },
  anchor: { name: "hash", nodes: <><line x1="4" x2="20" y1="9" y2="9" /><line x1="4" x2="20" y1="15" y2="15" /><line x1="10" x2="8" y1="3" y2="21" /><line x1="16" x2="14" y1="3" y2="21" /></> },
  email: { name: "mail", nodes: <><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" /></> },
  sms: { name: "message-square", nodes: <path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" /> },
  phone: { name: "phone", nodes: <path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" /> },
};
function kindIcon(kind: LinkKind): React.ReactNode | null {
  const icon = destinationIcons[kind];
  if (!icon) return null;
  return <svg xmlns="http://www.w3.org/2000/svg" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={classes("lucide", `lucide-${icon.name}`, kind === "internal" ? "ui-link__icon--directional" : undefined)}>{icon.nodes}</svg>;
}

/** An inline native anchor with optional destination cues and reference tones. */
export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(
  function Link(
    {
      underline = "auto",
      variant = "default",
      tone = "default",
      kind: requestedKind = "auto",
      icon,
      iconPlacement = "right",
      iconVisibility = "hover",
      disabled = false,
      className,
      style,
      href,
      render,
      ["aria-disabled"]: ariaDisabled,
      ...rest
    },
    ref,
  ) {
    const hrefUnavailable = typeof href !== "string" || href.trim().length === 0;
    const unavailable =
      disabled || hrefUnavailable || ariaDisabled === true || ariaDisabled === "true";
    const kind = requestedKind === "auto" ? classifyHref(href) : requestedKind;
    const trailingIcon = icon === false
      ? null
      : icon === undefined
        ? variant === "default" ? kindIcon(kind) : null
        : icon;
    const anchorProps = {
      ...rest,
      href: unavailable ? undefined : href,
      "aria-disabled": unavailable ? true : ariaDisabled,
      tabIndex: unavailable ? -1 : rest.tabIndex,
      className: classes(
        "ui-link",
        `ui-link--${variant}`,
        `ui-link--tone-${tone}`,
        `ui-link--${underline}`,
        `ui-link--icon-${iconPlacement}`,
        iconVisibility === "always" ? "ui-link--icon-always" : undefined,
        trailingIcon ? "ui-link--has-icon" : undefined,
        unavailable ? "ui-link--unavailable" : undefined,
        className,
      ),
      style,
      children: <>{rest.children}{trailingIcon ? <span className="ui-link__icon" aria-hidden="true"><span className="ui-link__cue">{trailingIcon}</span></span> : null}</>,
    };

    const rendered = useRender<LinkState, HTMLAnchorElement>({
      render,
      state: { unavailable, kind, variant, tone, iconPlacement },
      ref,
      props: mergeProps({}, anchorProps),
      defaultTagName: "a",
    });

    if (!React.isValidElement(rendered)) return rendered;
    const finalProps = rendered.props as React.AnchorHTMLAttributes<HTMLAnchorElement>;
    const renderedUnavailable =
      finalProps["aria-disabled"] === true || finalProps["aria-disabled"] === "true";
    return unavailable || renderedUnavailable
      ? guardUnavailableElement(rendered)
      : rendered;
  },
);

Link.displayName = "Link";
