import * as React from "react";
import { Button } from "@/components/ui/button";
import { Command } from "@/components/ui/command";

type CommandExampleProps = {
  title: string;
  triggerLabel: string;
  selection?: string;
  onOpen?: () => void;
  variant?: "basic" | "layer" | "preview";
  children: (close: () => void) => React.ReactNode;
};

// Each embedded example starts open without moving focus away from the reader.
export function CommandExample({ title, triggerLabel, selection, onOpen, variant = "basic", children }: CommandExampleProps) {
  const [open, setOpen] = React.useState(true);
  const [openedByUser, setOpenedByUser] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const popupRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const returnFocus = React.useRef(true);
  const activeAtPress = React.useRef(false);
  React.useLayoutEffect(() => {
    // Dialog completes an outside press after the browser has moved focus.
    const rememberFocus = () => { activeAtPress.current = (popupRef.current?.contains(document.activeElement) ?? false) || document.querySelectorAll(".ui-command-popup:not([data-closed])").length === 1; };
    document.addEventListener("pointerdown", rememberFocus, true);
    return () => document.removeEventListener("pointerdown", rememberFocus, true);
  }, []);
  const close = () => { returnFocus.current = true; setOpen(false); };

  return <div ref={containerRef} style={{ width: "100%", minWidth: 0 }}><Command.Dialog mobilePresentation="dialog" modal={false} open={open} onOpenChange={(nextOpen, details) => {
    if (!nextOpen && (details.reason === "escape-key" || details.reason === "outside-press")) {
      const event = details.event;
      // Multiple previews can be open; only the active example dismisses.
      const focused = popupRef.current?.contains(document.activeElement);
      const active = details.reason === "outside-press" ? activeAtPress.current || focused : focused;
      if (!active || event.defaultPrevented || (event as KeyboardEvent).isComposing) { details.cancel(); return; }
    }
    returnFocus.current = details.reason !== "outside-press";
    setOpen(nextOpen);
  }}>
    <div style={{ display: open ? "none" : "flex", justifyContent: "center" }}>
      <Command.Trigger ref={triggerRef} render={<Button variant="subtle" />} onClick={() => { setOpenedByUser(true); onOpen?.(); }}>{selection ? `${selection} selected` : triggerLabel}</Command.Trigger>
    </div>
    <Command.Portal container={containerRef} style={{ position: "relative", inset: "auto", width: "100%", height: "auto", display: "flex", justifyContent: "center" }}><Command.Popup ref={popupRef} variant={variant} render={<Command.Inline variant={variant} />} initialFocus={openedByUser} finalFocus={() => returnFocus.current ? triggerRef.current : false}>
      <Command.Title className="ui-sr-only">{title}</Command.Title>
      {children(close)}
    </Command.Popup></Command.Portal>
  </Command.Dialog></div>;
}
