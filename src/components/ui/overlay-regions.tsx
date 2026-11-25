"use client";

import * as React from "react";
import "./overlay-regions.css";

// Private layout parts. The overlay primitives retain all interaction semantics.
export const OverlayHeader = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<"header">>(
  (props, ref) => <header {...props} ref={ref} />,
);
export const OverlayCore = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  function OverlayCore({ onScroll, ...props }, ref) {
    const element = React.useRef<HTMLDivElement>(null);
    React.useImperativeHandle(ref, () => element.current!, []);
    const syncScroll = () => element.current?.toggleAttribute("data-scrolled", element.current.scrollTop > 0);
    // Include restored scroll positions and content changes that clamp the offset.
    React.useLayoutEffect(() => { syncScroll(); });
    return <div {...props} ref={element} onScroll={event => {
      syncScroll();
      onScroll?.(event);
    }} />;
  },
);
export const OverlayFooter = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<"footer">>(
  (props, ref) => <footer {...props} ref={ref} />,
);
