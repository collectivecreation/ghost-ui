"use client";

import * as React from "react";
import { ArrowUp, Square } from "lucide-react";

import { Attachment, AttachmentGroup } from "./attachment";
import { Button, IconButton, type IconButtonProps } from "./button";
import { InputGroup } from "./input-group";
import { LayerCard } from "./layer-card";
import type { AttachmentFile, ComposerSubmission } from "./chat-model";
import { ChatInputPolicyContext } from "./chat-input-policy";

import "./composer.css";

type ComposerStatus = "ready" | "submitting" | "streaming" | "error";
type ComposerFeedbackPlacement = "inline" | "conversation";
type ComposerSecondaryPlacement = "top" | "bottom";

export interface ComposerProps extends Omit<React.FormHTMLAttributes<HTMLFormElement>, "children" | "onSubmit" | "onChange"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (text: string) => void;
  attachments?: readonly AttachmentFile[];
  onSubmit: (submission: ComposerSubmission) => void | Promise<void>;
  /** Runs after successful delivery and the unchanged-draft reset; use it to remove captured files. */
  onSubmitted?: (submission: ComposerSubmission) => void;
  onStop?: () => void | Promise<void>;
  onRetry?: () => void | Promise<void>;
  status?: ComposerStatus;
  /** Keep validation errors inline while allowing conversation owners to place transport feedback with the message. */
  feedbackPlacement?: ComposerFeedbackPlacement;
  disabled?: boolean;
  readOnly?: boolean;
  error?: string;
  label?: string;
  /** Persistent helper below the editor, such as an accuracy disclaimer. */
  description?: React.ReactNode;
  /** Caller-owned task or approval panel above the primary editor. Draft files stay inside the field. */
  secondary?: React.ReactNode;
  /** Hide a supplied secondary panel without changing the draft. */
  secondaryVisible?: boolean;
  secondaryPlacement?: ComposerSecondaryPlacement;
  /** Customize the draft-file region; defaults to ComposerAttachments. Pass null to omit it. */
  attachmentContent?: React.ReactNode;
  /** The first native textarea row. Values are normalized to a positive integer up to 100. */
  initialRows?: number;
  /** The native textarea row cap. Values are normalized to a positive integer up to 100. */
  maxRows?: number;
  children?: React.ReactNode;
}

export interface ComposerInputProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "rows" | "value" | "defaultValue"> {
  onValueChange?: never;
}

export interface ComposerAttachmentsProps extends React.HTMLAttributes<HTMLDivElement> {
  files?: readonly AttachmentFile[];
  onRemove?: (file: AttachmentFile) => void | Promise<void>;
  onCancel?: (file: AttachmentFile) => void | Promise<void>;
  onRetry?: (file: AttachmentFile) => void | Promise<void>;
  onOpen?: (file: AttachmentFile) => void | Promise<void>;
  size?: React.ComponentProps<typeof Attachment>["size"];
}

interface ComposerContextValue {
  draft: string;
  attachments: readonly AttachmentFile[];
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  disabled: boolean;
  readOnly: boolean;
  label: string;
  descriptionId: string | undefined;
  runtimeStatus: ComposerStatus;
  localSubmitting: boolean;
  error: string | undefined;
  validationMessage: string | undefined;
  canSubmit: boolean;
  canStop: boolean;
  canRetry: boolean;
  feedbackPlacement: ComposerFeedbackPlacement;
  initialRows: number;
  maxRows: number;
  onInputChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  submit: () => void;
  stop: () => void;
  retry: () => void;
  clearError: () => void;
  onInputKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>, composing?: boolean) => void;
  setComposing: (value: boolean) => void;
}

const ComposerContext = React.createContext<ComposerContextValue | null>(null);

function useComposerContext(): ComposerContextValue {
  const context = React.useContext(ComposerContext);
  if (!context) throw new Error("Composer parts must be rendered inside Composer.");
  return context;
}

function mergeRefs<T>(...refs: Array<React.ForwardedRef<T> | undefined>) {
  return (value: T | null) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") ref(value);
      else ref.current = value;
    }
  };
}

function attachmentSnapshot(files: readonly AttachmentFile[]) {
  return files.map((file) => [file.id, file.status ?? "ready", file.url ?? ""] as const);
}

function copyAttachments(files: readonly AttachmentFile[]): AttachmentFile[] {
  return files.map((file) => ({
    id: file.id,
    name: file.name,
    mediaType: file.mediaType,
    size: file.size,
    url: file.url,
    status: file.status,
    progress: file.progress,
    error: file.error,
  }));
}

function snapshotKey(text: string, files: readonly AttachmentFile[]) {
  return JSON.stringify({ text, attachments: attachmentSnapshot(files) });
}

function errorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : "The message could not be sent.";
}

function validationReason(text: string, files: readonly AttachmentFile[]) {
  const invalid = files.find((file) => file.status === "uploading" || file.status === "error" || file.status === "cancelled");
  if (invalid) {
    if (invalid.status === "uploading") return "Wait for the attachment to finish uploading.";
    if (invalid.status === "cancelled") return "Remove the cancelled attachment before sending.";
    return invalid.error?.trim() || "Remove the failed attachment before sending.";
  }
  if (text.trim() === "" && files.length === 0) return "Add a message or a ready attachment.";
  return undefined;
}

function normalizeRows(value: number | undefined, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return fallback;
  return Math.min(100, Math.max(1, Math.floor(value)));
}

function normalizeRowBounds(initialRows: number | undefined, maxRows: number | undefined) {
  const initial = normalizeRows(initialRows, 1);
  return { initialRows: initial, maxRows: Math.max(initial, normalizeRows(maxRows, 8)) };
}

function measureLineHeight(element: HTMLTextAreaElement, styles: CSSStyleDeclaration) {
  if (styles.lineHeight !== "normal") return Number.parseFloat(styles.lineHeight) || 1;
  const fontSize = Number.parseFloat(styles.fontSize) || 1;
  const document = element.ownerDocument;
  if (!document.body) return fontSize;
  const probe = document.createElement("span");
  probe.textContent = "M";
  probe.setAttribute("aria-hidden", "true");
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.style.inset = "0 auto auto 0";
  probe.style.display = "inline-block";
  probe.style.whiteSpace = "pre";
  probe.style.font = styles.font;
  probe.style.fontFamily = styles.fontFamily;
  probe.style.fontSize = styles.fontSize;
  probe.style.fontWeight = styles.fontWeight;
  probe.style.fontStyle = styles.fontStyle;
  probe.style.fontStretch = styles.fontStretch;
  probe.style.letterSpacing = styles.letterSpacing;
  probe.style.lineHeight = "normal";
  document.body.appendChild(probe);
  const measured = probe.getBoundingClientRect().height || probe.offsetHeight;
  probe.remove();
  return measured || fontSize;
}

export const Composer = React.forwardRef<HTMLFormElement, ComposerProps>(function Composer(
  {
    value,
    defaultValue = "",
    onValueChange,
    attachments = [],
    onSubmit,
    onSubmitted,
    onStop,
    onRetry,
    status = "ready",
    feedbackPlacement = "inline",
    disabled = false,
    readOnly: callerReadOnly = false,
    error,
    label = "Message",
    description,
    secondary,
    secondaryVisible = true,
    secondaryPlacement = "top",
    attachmentContent,
    initialRows: initialRowsProp,
    maxRows: maxRowsProp,
    children,
    onKeyDown,
    onReset,
    "aria-label": ariaLabel,
    className,
    ...formProps
  },
  ref,
) {
  const inputPolicy = React.useContext(ChatInputPolicyContext);
  const generatedId = React.useId();
  const descriptionId = description == null ? undefined : `composer-description-${generatedId}`;
  const { initialRows, maxRows } = normalizeRowBounds(initialRowsProp, maxRowsProp);
  const readOnly = callerReadOnly || inputPolicy.blocked;
  const controlled = value !== undefined;
  const [internalDraft, setInternalDraft] = React.useState(defaultValue);
  const [localSubmitting, setLocalSubmitting] = React.useState(false);
  const [localError, setLocalError] = React.useState<string>();
  const [validationMessage, setValidationMessage] = React.useState<string>();
  const draft = controlled ? value : internalDraft;
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  const mountedRef = React.useRef(true);
  const submissionTokenRef = React.useRef(0);
  const actionTokenRef = React.useRef(0);
  const submissionPendingRef = React.useRef(false);
  const actionPendingRef = React.useRef(false);
  const versionRef = React.useRef(0);
  const currentSnapshotRef = React.useRef<string | undefined>(undefined);
  const currentStatusRef = React.useRef(status);
  const runtimeVersionRef = React.useRef(0);
  const composingRef = React.useRef(false);
  const snapshot = snapshotKey(draft, attachments);
  if (currentSnapshotRef.current !== snapshot) {
    currentSnapshotRef.current = snapshot;
    versionRef.current += 1;
  }
  if (currentStatusRef.current !== status) {
    currentStatusRef.current = status;
    runtimeVersionRef.current += 1;
  }

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      submissionTokenRef.current += 1;
      actionTokenRef.current += 1;
      submissionPendingRef.current = false;
      actionPendingRef.current = false;
    };
  }, []);

  React.useEffect(() => {
    setLocalError(undefined);
    setValidationMessage(undefined);
  }, [snapshot]);

  const clearError = React.useCallback(() => {
    setLocalError(undefined);
    setValidationMessage(undefined);
  }, []);

  const onInputChange = React.useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (disabled || readOnly) return;
    const next = event.currentTarget.value;
    // Invalidate before invoking the controlled callback. The parent may not
    // rerender synchronously, but a late send result must already be inert.
    versionRef.current += 1;
    if (!controlled) setInternalDraft(next);
    onValueChange?.(next);
    clearError();
  }, [clearError, controlled, disabled, onValueChange, readOnly]);

  const submit = React.useCallback(() => {
    if (disabled || readOnly || submissionPendingRef.current || status === "submitting" || status === "streaming") return;
    const reason = validationReason(draft, attachments);
    if (reason) {
      setValidationMessage(reason);
      return;
    }
    const token = ++submissionTokenRef.current;
    const capturedSnapshot = snapshot;
    const capturedVersion = versionRef.current;
    submissionPendingRef.current = true;
    setLocalSubmitting(true);
    setLocalError(undefined);
    const submission: ComposerSubmission = { text: draft, attachments: copyAttachments(attachments) };
    Promise.resolve()
      .then(() => onSubmit(submission))
      .then(() => {
        if (!mountedRef.current || token !== submissionTokenRef.current) return;
        if (capturedVersion === versionRef.current && capturedSnapshot === currentSnapshotRef.current) {
          if (controlled) onValueChange?.("");
          else setInternalDraft("");
        }
        onSubmitted?.(submission);
      })
      .catch((reason: unknown) => {
        if (!mountedRef.current || token !== submissionTokenRef.current) return;
        if (capturedVersion === versionRef.current && capturedSnapshot === currentSnapshotRef.current) setLocalError(errorMessage(reason));
      })
      .finally(() => {
        if (!mountedRef.current || token !== submissionTokenRef.current) return;
        submissionPendingRef.current = false;
        setLocalSubmitting(false);
      });
  }, [attachments, controlled, disabled, draft, onSubmit, onSubmitted, onValueChange, readOnly, snapshot, status]);

  const stop = React.useCallback(() => {
    if (!onStop || disabled || actionPendingRef.current) return;
    const token = ++actionTokenRef.current;
    const capturedVersion = versionRef.current;
    const capturedRuntimeVersion = runtimeVersionRef.current;
    actionPendingRef.current = true;
    setLocalError(undefined);
    Promise.resolve()
      .then(() => onStop())
      .catch((reason: unknown) => {
        if (mountedRef.current && token === actionTokenRef.current && capturedVersion === versionRef.current && capturedRuntimeVersion === runtimeVersionRef.current) {
          setLocalError(errorMessage(reason));
        }
      })
      .finally(() => {
        if (mountedRef.current && token === actionTokenRef.current) actionPendingRef.current = false;
      });
  }, [disabled, onStop]);

  const retry = React.useCallback(() => {
    if (disabled || readOnly || actionPendingRef.current) return;
    if (!onRetry) {
      submit();
      return;
    }
    const token = ++actionTokenRef.current;
    const capturedVersion = versionRef.current;
    const capturedRuntimeVersion = runtimeVersionRef.current;
    actionPendingRef.current = true;
    setLocalError(undefined);
    Promise.resolve()
      .then(() => onRetry())
      .catch((reason: unknown) => {
        if (mountedRef.current && token === actionTokenRef.current && capturedVersion === versionRef.current && capturedRuntimeVersion === runtimeVersionRef.current) {
          setLocalError(errorMessage(reason));
        }
      })
      .finally(() => {
        if (mountedRef.current && token === actionTokenRef.current) actionPendingRef.current = false;
      });
  }, [disabled, onRetry, readOnly, submit]);

  const handleSubmit = React.useCallback((event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
  }, [submit]);

  const handleInputKeyDown = React.useCallback((event: React.KeyboardEvent<HTMLTextAreaElement>, composing = false) => {
    if (event.defaultPrevented || event.key !== "Enter" || event.shiftKey) return;
    if (event.nativeEvent.isComposing || composing || composingRef.current || event.keyCode === 229) return;
    if (readOnly || submissionPendingRef.current || status === "submitting" || status === "streaming") {
      event.preventDefault();
      return;
    }
    // Enter is the send action for this control. Keep invalid drafts inert as
    // well: falling through to the native textarea inserts a newline without
    // exposing the same validation feedback as a form/button submit.
    event.preventDefault();
    submit();
  }, [attachments, draft, readOnly, status, submit]);

  const visibleError = error || (feedbackPlacement === "inline" ? localError : undefined) || validationMessage;
  const canSubmit = !validationReason(draft, attachments);
  const canStop = status === "streaming" && Boolean(onStop);
  const canRetry = status === "error" && (Boolean(onRetry) || canSubmit);
  const context = React.useMemo<ComposerContextValue>(() => ({
    draft,
    attachments,
    inputRef,
    disabled,
    readOnly,
    label,
    descriptionId,
    runtimeStatus: status,
    localSubmitting,
    error: visibleError,
    validationMessage,
    canSubmit,
    canStop,
    canRetry,
    feedbackPlacement,
    initialRows,
    maxRows,
    onInputChange,
    submit,
    stop,
    retry,
    clearError,
    onInputKeyDown: handleInputKeyDown,
    setComposing: (value) => { composingRef.current = value; },
  }), [attachments, canRetry, canStop, canSubmit, clearError, descriptionId, disabled, draft, feedbackPlacement, handleInputKeyDown, initialRows, inputRef, label, localSubmitting, maxRows, onInputChange, readOnly, retry, status, stop, submit, validationMessage, visibleError]);

  const hasSecondary = secondary != null && secondary !== false && secondaryVisible;
  return (
    <ComposerContext.Provider value={context}>
      <form
        {...formProps}
        {...(ariaLabel || label ? { "aria-label": ariaLabel ?? label } : {})}
        ref={ref}
        className={["ui-composer", className].filter(Boolean).join(" ")}
        data-status={status}
        data-disabled={disabled ? "true" : undefined}
        onSubmit={handleSubmit}
        onKeyDown={onKeyDown}
        onReset={(event) => {
          onReset?.(event);
          if (event.defaultPrevented) return;
          // A reset can keep the same visible text. Bump the version anyway so
          // an older completion/error cannot affect the reset runtime state.
          versionRef.current += 1;
          submissionTokenRef.current += 1;
          actionTokenRef.current += 1;
          submissionPendingRef.current = false;
          actionPendingRef.current = false;
          setLocalSubmitting(false);
          if (!controlled) setInternalDraft(defaultValue);
          clearError();
        }}
      >
        <LayerCard variant="basic" secondaryPlacement={secondaryPlacement} secondaryVisible={hasSecondary} className="ui-composer-layer-card">
          <LayerCard.Secondary className="ui-composer-secondary">{secondary}</LayerCard.Secondary>
          <LayerCard.Primary className="ui-composer-primary ui-composer-surface" data-invalid={context.error ? "true" : undefined}>
            <InputGroup.Root layout="multiline" resizeGrip="none" style={{ resize: "none" }} className="ui-composer-field" data-invalid={context.error ? "true" : undefined}>
              {attachmentContent === undefined ? <ComposerAttachments /> : attachmentContent}
              {children ?? (
                <>
                  <ComposerInput placeholder="Ask anything…" />
                  <ComposerToolbar>
                    <ComposerSubmit />
                  </ComposerToolbar>
                </>
              )}
            </InputGroup.Root>
          </LayerCard.Primary>
        </LayerCard>
        <div className="ui-composer-feedback">
          <ComposerStatus />
          {description == null ? null : <div id={descriptionId} className="ui-composer-description">{description}</div>}
        </div>
      </form>
    </ComposerContext.Provider>
  );
});

Composer.displayName = "Composer";

export const ComposerInput = React.forwardRef<HTMLTextAreaElement, ComposerInputProps>(function ComposerInput(
  { className, onChange, onCompositionStart, onCompositionEnd, onKeyDown, ...props },
  ref,
) {
  // Field.Control composes at this boundary (for example, render={<ComposerInput />}).
  // ComposerInput stays a single native textarea and does not reach into Field context.
  const context = useComposerContext();
  const inputPolicy = React.useContext(ChatInputPolicyContext);
  const internalRef = React.useRef<HTMLTextAreaElement>(null);
  const composing = React.useRef(false);
  const resize = React.useCallback(() => {
    const element = internalRef.current;
    if (!element) return;
    const styles = getComputedStyle(element);
    const parse = (value: string) => Number.parseFloat(value) || 0;
    const lineHeight = measureLineHeight(element, styles);
    const verticalPadding = parse(styles.paddingTop) + parse(styles.paddingBottom);
    const verticalBorder = parse(styles.borderTopWidth) + parse(styles.borderBottomWidth);
    const rowHeight = Math.max(1, lineHeight);
    const chromeHeight = verticalPadding + verticalBorder;
    const minOuterHeight = rowHeight * context.initialRows + chromeHeight;
    const maxOuterHeight = rowHeight * context.maxRows + chromeHeight;
    const borderBox = styles.boxSizing !== "content-box";
    const minHeight = borderBox ? minOuterHeight : rowHeight * context.initialRows;
    const maxHeight = borderBox ? maxOuterHeight : rowHeight * context.maxRows;
    const previousScrollTop = element.scrollTop;
    const selectionStart = element.selectionStart;
    const selectionEnd = element.selectionEnd;
    element.style.minHeight = `${minHeight}px`;
    element.style.maxHeight = `${maxHeight}px`;
    element.style.height = "0px";
    const contentHeight = element.scrollHeight || rowHeight * context.initialRows + verticalPadding;
    const nextOuterHeight = contentHeight + verticalBorder;
    const boundedOuterHeight = Math.min(Math.max(nextOuterHeight, minOuterHeight), maxOuterHeight);
    element.style.height = `${borderBox ? boundedOuterHeight : Math.max(0, boundedOuterHeight - chromeHeight)}px`;
    element.style.overflowY = nextOuterHeight > maxOuterHeight ? "auto" : "hidden";
    element.scrollTop = previousScrollTop;
    if (document.activeElement === element && selectionStart != null && selectionEnd != null) {
      try {
        element.setSelectionRange(selectionStart, selectionEnd, element.selectionDirection);
      } catch {
        // Some native implementations reject a selection while a controlled value is updating.
      }
    }
  }, [context.initialRows, context.maxRows]);
  React.useLayoutEffect(() => {
    resize();
    const element = internalRef.current;
    if (!element) return;
    let lastWidth = element.getBoundingClientRect().width;
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? element.getBoundingClientRect().width;
      if (width === lastWidth) return;
      lastWidth = width;
      resize();
    });
    observer?.observe(element);
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    const onFontLoad = () => resize();
    fonts?.addEventListener?.("loadingdone", onFontLoad);
    const ready = fonts?.ready;
    ready?.then(onFontLoad).catch(() => undefined);
    return () => {
      observer?.disconnect();
      fonts?.removeEventListener?.("loadingdone", onFontLoad);
    };
  }, [context.draft, resize]);

  const explicitAriaLabel = props["aria-label"] != null;
  const labelledBy = props["aria-labelledby"];
  const explicitLabel = explicitAriaLabel || labelledBy != null;
  const inputId = props.id;
  return (
    <InputGroup.Multiline
      {...props}
      rows={context.initialRows}
      ref={mergeRefs(ref, internalRef, context.inputRef)}
      id={inputId}
      value={context.draft}
      readOnly={context.readOnly || props.readOnly}
      disabled={context.disabled || props.disabled}
      aria-labelledby={labelledBy}
      aria-label={explicitLabel ? props["aria-label"] : context.label}
      aria-invalid={props["aria-invalid"] ?? (context.error ? "true" : undefined)}
      aria-describedby={[props["aria-describedby"], inputPolicy.blocked ? inputPolicy.descriptionId : undefined, context.descriptionId].filter(Boolean).join(" ") || undefined}
      className={["ui-composer-input", className].filter(Boolean).join(" ")}
      onChange={(event) => { context.onInputChange(event); onChange?.(event); }}
      onCompositionStart={(event) => { composing.current = true; context.setComposing(true); onCompositionStart?.(event); }}
      onCompositionEnd={(event) => { composing.current = false; context.setComposing(false); onCompositionEnd?.(event); }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented) context.onInputKeyDown(event, composing.current);
      }}
    />
  );
});

export const ComposerAttachments = React.forwardRef<HTMLDivElement, ComposerAttachmentsProps>(function ComposerAttachments(
  { files, onRemove, onCancel, onRetry, onOpen, size = "sm", className, ...props },
  ref,
) {
  const context = useComposerContext();
  const list = files ?? context.attachments;
  const groupRef = React.useRef<HTMLDivElement>(null);
  const [focusRequest, setFocusRequest] = React.useState<{ fileId: string; action: HTMLElement } | null>(null);
  const wrappedOnRemove = React.useCallback((file: AttachmentFile) => {
    const ownerDocument = context.inputRef.current?.ownerDocument ?? document;
    const active = ownerDocument.activeElement;
    const isFocusedAction = list.some((listedFile) => listedFile.id === file.id)
      && active instanceof HTMLElement
      && active.matches("button[aria-label^='Remove ']")
      && groupRef.current?.contains(active) === true;
    setFocusRequest(null);
    const result = onRemove?.(file);
    if (!isFocusedAction) return result;
    return Promise.resolve(result).then(() => {
      setFocusRequest({ fileId: file.id, action: active });
    });
  }, [context.inputRef, list, onRemove]);

  // Run after sibling ComposerInput refs attach, including delayed controlled updates.
  React.useEffect(() => {
    if (!focusRequest) return;
    const input = context.inputRef.current;
    const ownerDocument = input?.ownerDocument ?? document;
    const active = ownerDocument.activeElement;
    if (list.some((file) => file.id === focusRequest.fileId)) {
      if ((active !== focusRequest.action && active !== ownerDocument.body) || context.disabled || context.readOnly) setFocusRequest(null);
      return;
    }
    const canFocus = input
      && input.isConnected
      && !input.disabled
      && !input.readOnly
      && !context.disabled
      && !context.readOnly
      && !focusRequest.action.isConnected
      && active === ownerDocument.body;
    if (canFocus) input.focus({ preventScroll: true });
    setFocusRequest(null);
  }, [context.disabled, context.inputRef, context.readOnly, focusRequest, list]);

  if (list.length === 0) return null;
  return (
    <div ref={mergeRefs(ref, groupRef)} className={["ui-composer-attachments", className].filter(Boolean).join(" ")} {...props}>
      <AttachmentGroup aria-label="Message attachments">
        {list.map((file) => <Attachment key={file.id} file={file} disabled={context.disabled || context.readOnly} onRemove={onRemove ? wrappedOnRemove : undefined} onCancel={onCancel} onRetry={onRetry} onOpen={onOpen} size={size} />)}
      </AttachmentGroup>
    </div>
  );
});

const ComposerToolbarStart = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(function ComposerToolbarStart(
  { className, ...props },
  ref,
) {
  return <span ref={ref} className={["ui-composer-toolbar-start", className].filter(Boolean).join(" ")} {...props} />;
});

const ComposerToolbarEnd = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(function ComposerToolbarEnd(
  { className, ...props },
  ref,
) {
  return <span ref={ref} className={["ui-composer-toolbar-end", className].filter(Boolean).join(" ")} {...props} />;
});

/** One action row. Start groups add/attach and tools; End is pushed right with voice before send. */
export const ComposerToolbar = Object.assign(
  React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(function ComposerToolbar(
    { className, ...props },
    ref,
  ) {
    return <InputGroup.Addon ref={ref} className={["ui-composer-toolbar", className].filter(Boolean).join(" ")} {...props} />;
  }),
  { Start: ComposerToolbarStart, End: ComposerToolbarEnd },
);

type WithoutComposerActionOverrides<T> = T extends unknown ? Omit<T, "size" | "variant"> : never;
export type ComposerActionProps = WithoutComposerActionOverrides<IconButtonProps>;

/** The canonical toolbar icon action: quiet, 32px, and disabled by Composer state. */
export const ComposerAction = React.forwardRef<HTMLButtonElement, ComposerActionProps>(function ComposerAction(
  { className, disabled, type = "button", ...props },
  ref,
) {
  const context = useComposerContext();
  return (
    <IconButton
      {...props}
      ref={ref}
      type={type}
      variant="ghost"
      size="icon"
      className={["ui-composer-action", className].filter(Boolean).join(" ")}
      disabled={disabled || context.disabled || context.readOnly}
    />
  );
});

export type ComposerSubmitProps = Omit<React.ComponentProps<typeof Button>, "size" | "variant">;

export const ComposerSubmit = React.forwardRef<HTMLButtonElement, ComposerSubmitProps>(function ComposerSubmit(
  { children, className, disabled, onClick, "aria-label": ariaLabel, leadingIcon, trailingIcon, asChild, ...props },
  ref,
) {
  const context = useComposerContext();
  const isStreaming = context.runtimeStatus === "streaming";
  // SDK send promises commonly stay pending for the entire response stream.
  // Streaming owns the stop action even while that send is still awaiting completion.
  const isSubmitting = !isStreaming && (context.localSubmitting || context.runtimeStatus === "submitting");
  const isRetry = context.runtimeStatus === "error";
  const isStop = isStreaming;
  const label = children ?? (isStop ? "Stop" : isRetry ? "Retry" : "Send");
  const isDisabled = disabled || context.disabled || context.readOnly || isSubmitting || (isStop ? !context.canStop : isRetry ? !context.canRetry : !context.canSubmit);
  const type = isStop || isRetry ? "button" : "submit";
  const sharedClassName = ["ui-composer-submit", className].filter(Boolean).join(" ");
  const handleClick: NonNullable<React.ComponentProps<typeof Button>["onClick"]> = (event) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (isStop) context.stop();
    else if (isRetry) context.retry();
  };
  const useIcon = children == null && !leadingIcon && !trailingIcon && !asChild && !isRetry;
  if (useIcon || isStop) {
    return (
      <IconButton
        {...props}
        ref={ref}
        type={type}
        variant="solid"
        size="icon"
        className={sharedClassName}
        disabled={isDisabled}
        aria-label={ariaLabel ?? (isStop ? "Stop" : "Send")}
        icon={isStop ? <Square size={14} /> : <ArrowUp size={14} />}
        onClick={handleClick}
      />
    );
  }
  return (
    <Button
      {...props}
      ref={ref}
      type={type}
      variant="solid"
      asChild={asChild}
      leadingIcon={leadingIcon}
      trailingIcon={trailingIcon}
      className={sharedClassName}
      disabled={isDisabled}
      aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
      onClick={handleClick}
    >
      {label}
    </Button>
  );
});

export const ComposerStatus = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function ComposerStatus(
  { className, ...props },
  ref,
) {
  const context = useComposerContext();
  const message = context.error ?? (context.feedbackPlacement === "inline" && (context.runtimeStatus === "submitting" || context.localSubmitting) ? "Sending…" : context.feedbackPlacement === "inline" && context.runtimeStatus === "streaming" ? "Generating…" : undefined);
  if (!message) return null;
  const isError = Boolean(context.error);
  return <div ref={ref} className={["ui-composer-status", isError ? "ui-composer-status--error" : "", className].filter(Boolean).join(" ")} role={isError ? "alert" : "status"} {...props}>{message}</div>;
});
