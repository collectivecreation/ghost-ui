"use client";

import * as React from "react";
import { Link, type LinkUnderline, type LinkVariant } from "./link";

/** Internal composition adapter; Base UI keeps each part's roles and state. */
export function linkPart<C extends React.ElementType>(
  Component: C,
  underline: LinkUnderline = "none",
  variant?: LinkVariant,
  inferIcon = false,
): C {
  const resolvedVariant = variant ?? (underline === "auto" ? "default" : "plain");
  const Part = React.forwardRef<unknown, Record<string, unknown>>(function LinkPart({ render, ...props }, ref) {
    const renderProps = React.isValidElement(render)
      ? render.props as React.AnchorHTMLAttributes<HTMLAnchorElement> & { to?: unknown }
      : undefined;
    const rendererHref = React.isValidElement(render)
      ? renderProps?.href
      : undefined;
    return React.createElement(Component as React.ElementType, {
      ...props,
      ref,
      render: (anchorProps: React.AnchorHTMLAttributes<HTMLAnchorElement>, state: unknown) => {
        const className = typeof (anchorProps.className as unknown) === "function"
          ? (anchorProps.className as unknown as (state: unknown) => string)(state)
          : anchorProps.className;
        if (renderProps?.to !== undefined && (anchorProps.href == null || anchorProps.href === "")) {
          return React.cloneElement(render as React.ReactElement<Record<string, unknown>>, {
            ...anchorProps,
            className: [renderProps.className, className].filter(Boolean).join(" "),
            children: anchorProps.children ?? renderProps.children,
          });
        }
        if (React.isValidElement(render) && render.type !== "a" && !rendererHref && !anchorProps.href) {
          const { href: _href, ...buttonProps } = anchorProps;
          return React.cloneElement(render as React.ReactElement<Record<string, unknown>>, {
            ...buttonProps,
            className: [renderProps?.className, className].filter(Boolean).join(" "),
            children: renderProps?.children ?? anchorProps.children,
          });
        }
        return <Link
          {...anchorProps}
          href={anchorProps.href ?? rendererHref}
          className={className}
          underline={underline}
          variant={resolvedVariant}
          icon={inferIcon ? undefined : false}
          render={typeof render === "function"
            ? (linkProps) => render(linkProps, state)
            : React.isValidElement(render) ? render : undefined}
        />;
      },
    });
  });
  return Part as unknown as C;
}
