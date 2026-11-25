import "./foundation.css";
import type { ComponentProps, ReactNode } from "react";
import { ArrowBigUp, ArrowDown, ArrowLeft, ArrowRight, ArrowRightToLine, ArrowUp, ChevronUp, Command, CornerDownLeft, Delete, Option } from "lucide-react";
import "./kbd.css";

const keyIcons = {
  Enter: CornerDownLeft,
  Command,
  Shift: ArrowBigUp,
  Option,
  Control: ChevronUp,
  Tab: ArrowRightToLine,
  Backspace: Delete,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
};

export type KbdKey = keyof typeof keyIcons | "Escape";

const keyLabels: Record<KbdKey, string> = {
  Enter: "Enter", Command: "Command", Shift: "Shift", Option: "Option", Control: "Control",
  Tab: "Tab", Backspace: "Backspace", Escape: "Escape",
  ArrowUp: "Up arrow", ArrowDown: "Down arrow", ArrowLeft: "Left arrow", ArrowRight: "Right arrow",
};

export type KbdProps = Omit<ComponentProps<"kbd">, "children"> & {
  variant?: "outline" | "subtle" | "plain";
  size?: "base" | "sm";
} & ({ keyName: KbdKey; keyLabel?: string; children?: never } | { keyName?: never; keyLabel?: never; children?: ReactNode });

/** Displays a key; the caller owns its binding and platform-specific wording. */
export function Kbd({ className, variant = "outline", size = "base", keyName, keyLabel, children, ...props }: KbdProps) {
  const Icon = keyName && keyName !== "Escape" ? keyIcons[keyName] : undefined;
  return <kbd {...props} data-variant={variant} data-size={size} className={["ui-kbd", className].filter(Boolean).join(" ")}>
    {keyName ? <><span className="ui-kbd-label">{keyLabel ?? keyLabels[keyName]}</span>{Icon ? <Icon aria-hidden="true" /> : <span aria-hidden="true">Esc</span>}</> : children}
  </kbd>;
}

export function KbdGroup({ className, ...props }: ComponentProps<"div">) {
  return <div role="group" {...props} className={["ui-kbd-group", className].filter(Boolean).join(" ")} />;
}
