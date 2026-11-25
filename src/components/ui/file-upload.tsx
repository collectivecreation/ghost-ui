"use client";

import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { mergeProps } from "@base-ui/react/merge-props";
import { useDrop, type DropItem } from "@react-aria/dnd";

import { Button } from "./button";
import { Input } from "./input";
import { assertFileUploadConstraints, matchesFileType, validateFileSelection, type FileUploadConstraints, type FileUploadRejection, type FileUploadSelection } from "./file-upload.utils";
import "./file-upload.css";

export type { FileUploadError, FileUploadRejection, FileUploadSelection, FileUploadConstraints } from "./file-upload.utils";

export interface FileUploadRootProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children">, FileUploadConstraints {
  disabled?: boolean;
  onFilesSelect: (selection: FileUploadSelection) => void;
  children?: React.ReactNode;
}

type Acquisition = { name: string; read: () => File | Promise<File>; } | { rejection: FileUploadRejection };
type UploadContext = {
  input: React.RefObject<HTMLInputElement | null>;
  disabled: boolean;
  pending: boolean;
  accept?: string;
  multiple: boolean;
  describedBy?: string;
  select: (items: Acquisition[], source: FileUploadSelection["source"]) => void;
};
const Context = React.createContext<UploadContext | null>(null);
function useFileUpload() {
  const value = React.useContext(Context);
  if (!value) throw new Error("File Upload parts must be inside FileUpload.Root.");
  return value;
}

const Root = React.forwardRef<HTMLDivElement, FileUploadRootProps>(function FileUploadRoot(
  { accept, multiple = false, maxFiles, maxFileSize, selectedCount = 0, validate, disabled = false, onFilesSelect, className, children, ...props }, ref,
) {
  const constraints = { accept, multiple, maxFiles, maxFileSize, selectedCount, validate };
  assertFileUploadConstraints(constraints);
  const unavailable = disabled || (multiple ? selectedCount >= (maxFiles ?? Infinity) : maxFiles === 0);
  const input = React.useRef<HTMLInputElement>(null);
  const latest = React.useRef({ constraints, unavailable, onFilesSelect });
  latest.current = { constraints, unavailable, onFilesSelect };
  const mounted = React.useRef(false);
  const generation = React.useRef(0);
  const queue = React.useRef(Promise.resolve());
  const [pending, setPending] = React.useState(0);
  const [feedback, setFeedback] = React.useState({ id: 0, text: "", failed: false });
  React.useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; generation.current += 1; };
  }, []);
  React.useEffect(() => { if (unavailable) generation.current += 1; }, [unavailable]);

  const select = (items: Acquisition[], source: FileUploadSelection["source"]) => {
    if (!items.length || latest.current.unavailable) return;
    const version = generation.current;
    // Start native reads during the drop event; commit each batch in source order.
    const reading = Promise.all(items.map(async (item): Promise<FileUploadRejection> => {
      if ("rejection" in item) return item.rejection;
      try { return { file: await item.read(), name: item.name, errors: [] }; }
      catch { return { name: item.name, errors: [{ code: "file-read", message: "This file could not be read. Choose it again." }] }; }
    }));
    setPending(count => count + 1);
    queue.current = queue.current.then(async () => {
      const candidates = await reading;
      if (!mounted.current || version !== generation.current || latest.current.unavailable) return;
      const result = { ...validateFileSelection(candidates, latest.current.constraints), source };
      latest.current.onFilesSelect(result);
      const text = [result.accepted.length ? `${result.accepted.length} ${result.accepted.length === 1 ? "file" : "files"} selected.` : "", ...result.rejected.map(item => `${item.name}: ${item.errors.map(error => error.message).join(" ")}`)].filter(Boolean).join(" ");
      setFeedback(current => ({ id: current.id + 1, text, failed: false }));
    }).catch(() => {
      if (mounted.current && version === generation.current) setFeedback(current => ({ id: current.id + 1, text: "Files could not be added. Try again.", failed: true }));
    }).finally(() => { if (mounted.current) setPending(count => count - 1); });
  };

  return <Context.Provider value={{ input, disabled: unavailable, pending: pending > 0, accept, multiple, describedBy: props["aria-describedby"], select }}>
    <div {...props} ref={ref} role={props.role ?? "group"} aria-busy={pending > 0 || undefined} data-disabled={unavailable || undefined} className={["ui-file-upload", className].filter(Boolean).join(" ")}>
      {children}
      <span className={feedback.failed ? "ui-error" : "ui-sr-only"} role={feedback.failed ? "alert" : "status"} aria-live={feedback.failed ? "assertive" : "polite"} aria-atomic="true"><span key={feedback.id}>{feedback.text}</span></span>
    </div>
  </Context.Provider>;
});

export type FileUploadInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "accept" | "multiple" | "disabled" | "name" | "required" | "value" | "defaultValue" | "onChange" | "children">;
const NativeInput = React.forwardRef<HTMLInputElement, FileUploadInputProps>(function FileUploadInput(props, ref) {
  const context = useFileUpload();
  return useRender({ defaultTagName: "input", ref: [ref, context.input], props: {
    ...props, type: "file", hidden: true, tabIndex: -1, "aria-hidden": true,
    accept: context.accept, multiple: context.multiple, disabled: context.disabled,
    onChange(event: React.ChangeEvent<HTMLInputElement>) {
      const files = Array.from(event.currentTarget.files ?? []);
      event.currentTarget.value = "";
      context.select(files.map(file => ({ name: file.name || "Unnamed file", read: () => file })), "picker");
    },
  } });
});

export type FileUploadTriggerProps = useRender.ComponentProps<"button">;
const Trigger = React.forwardRef<HTMLButtonElement, FileUploadTriggerProps>(function FileUploadTrigger({ render, ...props }, ref) {
  const context = useFileUpload();
  return useRender({ defaultTagName: "button", render: render ?? <Button variant="outline" />, ref, props: mergeProps<"button">({
    "aria-describedby": props["aria-describedby"] ?? context.describedBy,
    onClick(event) {
      if (event.defaultPrevented || context.disabled || props.disabled) return;
      const node = context.input.current;
      if (node) { node.value = ""; node.click(); }
    },
  }, props, { type: "button", disabled: context.disabled || props.disabled }) });
});

export interface FileUploadDropzoneState { dragging: boolean; rejected: boolean; disabled: boolean; pending: boolean; }
export interface FileUploadDropzoneProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  variant?: "outline" | "subtle";
  density?: "default" | "compact";
  layout?: "stacked" | "inline";
  children?: React.ReactNode | ((state: FileUploadDropzoneState) => React.ReactNode);
}

const Dropzone = React.forwardRef<HTMLDivElement, FileUploadDropzoneProps>(function FileUploadDropzone(
  { variant = "outline", density = "default", layout = "stacked", className, children, ...props }, ref,
) {
  const context = useFileUpload();
  const dropButton = React.useRef<HTMLButtonElement>(null);
  const native = React.useRef<{ files: boolean; rejected: boolean } | null>(null);
  const depth = React.useRef(0);
  const [rejected, setRejected] = React.useState(false);
  const inspect = (event: React.DragEvent) => {
    const items = Array.from(event.dataTransfer.items ?? []);
    const files = Array.from(event.dataTransfer.types ?? []).includes("Files") || items.some(item => item.kind === "file");
    const fileItems = items.filter(item => item.kind === "file");
    const extensions = context.accept?.split(",").some(token => token.trim().startsWith("."));
    const knownRejected = files && !extensions && fileItems.length > 0 && fileItems.every(item => item.type && item.type !== "application/octet-stream" && !matchesFileType({ name: "", type: item.type }, context.accept));
    native.current = { files, rejected: knownRejected };
    setRejected(knownRejected && !context.disabled);
  };
  const reset = () => { depth.current = 0; native.current = null; setRejected(false); };
  React.useEffect(() => { if (context.disabled) reset(); }, [context.disabled]);
  const { dropProps, dropButtonProps, isDropTarget } = useDrop({
    ref: dropButton, hasDropButton: true, isDisabled: context.disabled,
    getDropOperation: () => native.current && (!native.current.files || native.current.rejected) ? "cancel" : "copy",
    onDrop(event) {
      const items: Acquisition[] = event.items.flatMap((item: DropItem): Acquisition[] => {
        if (item.kind === "directory") return [{ rejection: { name: item.name, errors: [{ code: "directory", message: "Folders are not supported. Choose individual files." }] } }];
        if (item.kind === "file") return [{ name: item.name, read: () => item.getFile() }];
        return [];
      });
      context.select(items, "drop");
      reset();
    },
  });
  const state = { dragging: !context.disabled && isDropTarget, rejected: !context.disabled && rejected, disabled: context.disabled, pending: context.pending };
  const { isDisabled: dropDisabled, ...buttonProps } = dropButtonProps ?? {};
  const content = typeof children === "function" ? children(state) : children;
  const merged = mergeProps<"div">(dropProps, props);
  return <Input.Surface {...mergeProps<"div">(merged, {
    onDragEnterCapture(event) { depth.current += 1; inspect(event); },
    onDragOverCapture: inspect,
    onDragLeaveCapture() { if (--depth.current <= 0) reset(); },
  })} onDrop={event => {
    try { props.onDrop?.(event); if (!event.defaultPrevented) dropProps.onDrop?.(event); }
    catch { context.select([{ rejection: { name: "Dropped file", errors: [{ code: "file-read", message: "This file could not be read. Choose it again." }] } }], "drop"); }
    finally { if (event.dataTransfer.types.includes("Files")) event.preventDefault(); reset(); }
  }} ref={ref} variant={variant} disabled={context.disabled} data-density={density} data-layout={layout}
    data-dragging={state.dragging || undefined} data-rejected={state.rejected || undefined}
    className={["ui-file-upload__dropzone", className].filter(Boolean).join(" ")}>
    <button {...buttonProps} ref={dropButton} type="button" tabIndex={-1} className="ui-sr-only" aria-label={props["aria-label"] ?? "Drop files"} disabled={context.disabled || dropDisabled} />
    {content}
  </Input.Surface>;
});

export const FileUpload = { Root, Input: NativeInput, Trigger, Dropzone };
