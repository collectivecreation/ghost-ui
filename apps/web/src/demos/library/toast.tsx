import * as React from "react";
import { Button } from "@/components/ui/button";
import { Toast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { ToastDemoProvider, useToastDemoPosition } from "./toast-provider";

export type ToastVariant = "default" | "simple" | "icon" | "types" | "action" | "persistent" | "stacking" | "promise" | "dedupe" | "position";

function button(label: string, click: () => void) {
  return <Button variant="outline" onClick={click}>{label}</Button>;
}

function DefaultToast() {
  const manager = Toast.useToastManager();
  return button("Save draft", () => manager.add({ title: "Draft saved", description: "The note is available in your drafts." }));
}

function SimpleToast() {
  const manager = Toast.useToastManager();
  return button("Save draft", () => manager.add({ title: "Changes saved" }));
}

function IconToast() {
  const manager = Toast.useToastManager();
  return button("Save with icon", () => manager.add({ title: "Draft saved", data: { icon: <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="var(--icon-stroke)"><path d="m5 12 4 4L19 6" /></svg> } }));
}

function TypesToast() {
  const manager = Toast.useToastManager();
  return <div className="ui-actions">{(["success", "warning", "error", "info"] as const).map((type) => <React.Fragment key={type}>{button(type[0].toUpperCase() + type.slice(1), () => manager.add({ title: type === "success" ? "Profile updated" : type === "warning" ? "Review needed" : type === "error" ? "Could not save" : "New comment", description: type === "success" ? "Your profile is up to date." : type === "warning" ? "One detail needs your attention." : type === "error" ? "Try again in a moment." : "Mina left a note on the brief.", type }))}</React.Fragment>)}</div>;
}

function ActionToast() {
  const manager = Toast.useToastManager();
  const [saved, onSaved] = React.useState(false);
  return <><p>{saved ? "Draft saved" : "No saved draft"}</p>{button("Save with undo", () => { onSaved(true); let toastId = ""; toastId = manager.add({ title: "Draft saved", description: "Undo to restore the previous draft.", actionProps: { children: "Undo", "aria-label": "Undo saving the draft", onClick: () => { onSaved(false); manager.close(toastId); } } }); })}</>;
}

function PersistentToast() {
  const manager = Toast.useToastManager();
  return button("Add reminder", () => manager.add({ title: "Review the brief", description: "This reminder stays until you dismiss it.", timeout: 0 }));
}

function StackingToast() {
  const manager = Toast.useToastManager();
  return button("Add six updates", () => {
    manager.add({ title: "Release notes are ready", description: "The final release notes are saved.", timeout: 0 });
    manager.add({ title: "Review requested", description: "Mina asked you to check the revised copy and confirm the publication date before the team sends it.", timeout: 0 });
    manager.add({ title: "Changes synced", description: "All edits are saved.", timeout: 0 });
    manager.add({ title: "A comment was added", description: "Jordan left a note on the second section.", timeout: 0 });
    manager.add({ title: "Upload complete", description: "The project files are available.", timeout: 0 });
    manager.add({ title: "Draft saved", timeout: 0 });
  });
}

function PromiseToast() {
  const manager = Toast.useToastManager();
  return <div className="ui-actions">{button("Save draft", () => { void manager.promise(new Promise<string>((resolve) => window.setTimeout(() => resolve("Draft saved"), 700)), { loading: { title: "Saving draft", description: "Keeping this note on this page…", timeout: 0 }, success: (result) => ({ title: result, description: "Your draft is ready." }), error: (error) => ({ title: "Could not save", description: String(error), type: "error" }) }).catch(() => undefined); })}{button("Save unavailable draft", () => { void manager.promise(new Promise<string>((_resolve, reject) => window.setTimeout(() => reject(new Error("The local save was interrupted.")), 700)), { loading: { title: "Saving draft", description: "Keeping this note on this page…", timeout: 0 }, success: "Draft saved", error: (error) => ({ title: "Could not save", description: error.message, type: "error" }) }).catch(() => undefined); })}</div>;
}

function DedupeToast() {
  const manager = Toast.useToastManager();
  const duplicateCount = React.useRef(0);
  return button("Add update", () => { duplicateCount.current += 1; manager.add({ id: "library-upload-notice", title: <>Updates received <Badge kind="counter" size="sm" aria-label={`${duplicateCount.current} updates`}>{duplicateCount.current}</Badge></>, description: "This notification updates in place.", timeout: 0 }); });
}

function PositionToast() {
  const manager = Toast.useToastManager();
  const { position, setPosition } = useToastDemoPosition();
  return <div className="ui-actions">{(["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"] as const).map((choice) => <Button key={choice} variant={position === choice ? "solid" : "outline"} onClick={() => setPosition(choice)}>{choice.replace("-", " ")}</Button>)}{button("Show notification", () => manager.add({ title: "Review complete", description: "The checklist has been saved." }))}</div>;
}

const examples = {
  default: DefaultToast,
  simple: SimpleToast,
  icon: IconToast,
  types: TypesToast,
  action: ActionToast,
  persistent: PersistentToast,
  stacking: StackingToast,
  promise: PromiseToast,
  dedupe: DedupeToast,
  position: PositionToast,
};

export default function Demo({ variant = "default" }: { variant?: ToastVariant }) {
  const Example = examples[variant] ?? examples.default;
  return <ToastDemoProvider><div className="ui-stack"><Example /></div></ToastDemoProvider>;
}
