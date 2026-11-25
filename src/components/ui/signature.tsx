"use client";

import * as React from "react";
import { ImageUp, Upload, X } from "lucide-react";

import type { AttachmentFile } from "./chat-model";
import { Field } from "./field";
import { Button, IconButton } from "./button";
import { Input, type InputSurfaceVariant } from "./input";
import { InputAppearanceContext } from "./internal/input-appearance";
import { Tabs } from "./tabs";

import "./signature.css";

export type SignatureMode = "draw" | "type" | "upload";

export interface SignatureValue {
  draw: string;
  drawDimensions?: { width: number; height: number };
  type: string;
  upload: AttachmentFile | null;
}

export interface SignatureChangeDetails {
  mode: SignatureMode;
  reason: "mode" | "draw" | "type" | "upload" | "clear";
}

export interface SignatureProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  /** Pad appearance. Inherits Field.Root when omitted; otherwise defaults to outline. */
  variant?: InputSurfaceVariant;
  /** Caller-owned content beside the mode tabs, such as a Field.Label. */
  header?: React.ReactNode;
  mode?: SignatureMode;
  defaultMode?: SignatureMode;
  onModeChange?: (mode: SignatureMode) => void;
  value?: SignatureValue;
  defaultValue?: Partial<SignatureValue>;
  onValueChange?: (value: SignatureValue, details: SignatureChangeDetails) => void;
  disabled?: boolean;
  typeLabel?: string;
  accept?: string;
  maxUploadSize?: number;
  onUploadError?: (message: string) => void;
}

const EMPTY_VALUE: SignatureValue = { draw: "", type: "", upload: null };
const SAFE_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);
const DEFAULT_MAX_UPLOAD_SIZE = 5 * 1024 * 1024;

function pathForPoints(points: readonly [number, number][]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`;
  return points.map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
}

function pointsForPath(path: string): [number, number][] {
  const points: [number, number][] = [];
  const pattern = /[ML]\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(path))) points.push([Number(match[1]), Number(match[2])]);
  return points;
}

function useControllable<T>(controlled: T | undefined, fallback: T) {
  const [internal, setInternal] = React.useState(fallback);
  return [controlled === undefined ? internal : controlled, setInternal] as const;
}

function DrawPanel({ value, dimensions, onChange, disabled }: { value: string; dimensions?: SignatureValue["drawDimensions"]; onChange: (value: string, dimensions: NonNullable<SignatureValue["drawDimensions"]>) => void; disabled: boolean }) {
  const hintId = React.useId();
  const showPlaceholder = !value && !disabled;
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const drawingRef = React.useRef<[number, number][]>([]);
  const activePointerRef = React.useRef<number | null>(null);
  const strokeBaseRef = React.useRef("");
  const strokeDimensionsRef = React.useRef({ width: 280, height: 88 });
  const frame = dimensions && Number.isFinite(dimensions.width) && dimensions.width > 0 && Number.isFinite(dimensions.height) && dimensions.height > 0 ? dimensions : { width: 280, height: 88 };
  function transform(width: number, height: number) {
    const scale = Math.min(width / frame.width, height / frame.height);
    return { scale, x: (width - frame.width * scale) / 2, y: (height - frame.height * scale) / 2 };
  }
  const paint = React.useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = typeof window === "undefined" ? 1 : Math.max(1, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    let context: CanvasRenderingContext2D | null = null;
    try { context = canvas.getContext("2d"); } catch { return; }
    if (!context) return;
    context.clearRect(0, 0, width, height);
    context.save();
    context.scale(dpr, dpr);
    context.strokeStyle = typeof window === "undefined" ? "#000" : getComputedStyle(canvas).color || "#000";
    context.lineWidth = 2;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.fillStyle = context.strokeStyle;
    const fitted = transform(Math.max(1, rect.width), Math.max(1, rect.height));
    for (const stroke of value.split(/(?=M)/)) {
    const points = pointsForPath(stroke).map(([x, y]): [number, number] => [x * fitted.scale + fitted.x, y * fitted.scale + fitted.y]);
    if (points.length === 1) { context.beginPath(); context.arc(points[0][0], points[0][1], 1, 0, Math.PI * 2); context.fill(); }
    else if (points.length > 1) { context.beginPath(); context.moveTo(points[0][0], points[0][1]); points.slice(1).forEach(([x, y]) => context.lineTo(x, y)); context.stroke(); }
    }
    context.restore();
  }, [value, frame.width, frame.height]);
  React.useLayoutEffect(() => {
    paint();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(paint);
    resize?.observe(canvas);
    const theme = typeof MutationObserver === "undefined" ? null : new MutationObserver(paint);
    for (const element of [document.documentElement, document.body]) theme?.observe(element, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    return () => { resize?.disconnect(); theme?.disconnect(); };
  }, [paint]);
  const pointFromEvent = (event: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = event.currentTarget.getBoundingClientRect();
    return [Math.max(0, Math.min(rect.width, event.clientX - rect.left)), Math.max(0, Math.min(rect.height, event.clientY - rect.top))];
  };
  return (
    <div className="ui-signature__draw-wrap">
      <canvas ref={canvasRef} className="ui-signature__canvas" aria-label="Draw your signature" aria-describedby={showPlaceholder ? hintId : undefined} tabIndex={disabled ? -1 : 0} aria-disabled={disabled || undefined} role="img"
        onPointerDown={(event) => { if (disabled || activePointerRef.current !== null || (event.button !== undefined && event.button !== 0)) return; event.currentTarget.focus({ preventScroll: true }); event.currentTarget.setPointerCapture(event.pointerId); activePointerRef.current = event.pointerId; const rect = event.currentTarget.getBoundingClientRect();
          const width = Math.max(1, rect.width), height = Math.max(1, rect.height);
          strokeDimensionsRef.current = { width, height };
          const fitted = transform(width, height);
          strokeBaseRef.current = value.replace(/([ML])\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_match, command, x, y) => `${command} ${Number(x) * fitted.scale + fitted.x} ${Number(y) * fitted.scale + fitted.y}`); drawingRef.current = [pointFromEvent(event)]; onChange([strokeBaseRef.current, pathForPoints(drawingRef.current)].filter(Boolean).join(" "), strokeDimensionsRef.current); }}
        onPointerMove={(event) => { if (disabled || event.pointerId !== activePointerRef.current || drawingRef.current.length === 0) return; drawingRef.current.push(pointFromEvent(event)); onChange([strokeBaseRef.current, pathForPoints(drawingRef.current)].filter(Boolean).join(" "), strokeDimensionsRef.current); }}
        onPointerUp={(event) => { if (event.pointerId !== activePointerRef.current) return; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); activePointerRef.current = null; drawingRef.current = []; }}
        onPointerCancel={(event) => { if (event.pointerId !== activePointerRef.current) return; activePointerRef.current = null; drawingRef.current = []; }}
        onLostPointerCapture={(event) => { if (event.pointerId !== activePointerRef.current) return; activePointerRef.current = null; drawingRef.current = []; }} />
      {showPlaceholder ? (
        <div className="ui-signature__placeholder">
          <svg aria-hidden="true" width="220" height="70" viewBox="0 0 280 88" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 68 C37 15 45 13 37 56 C29 85 60 48 69 32 C74 21 60 75 80 55 C98 30 105 41 90 62 C98 49 121 37 128 48 C142 67 157 34 152 63 C168 43 180 42 177 60 C198 43 214 52 236 41 M34 74 C90 71 145 74 246 65" />
          </svg>
          <span id={hintId} className="ui-hint ui-signature__draw-hint">Draw here</span>
        </div>
      ) : null}
    </div>
  );
}

function safeUpload(file: File, maxSize: number): string | null {
  if (!SAFE_IMAGE_TYPES.has(file.type.toLowerCase())) return "Choose a PNG, JPEG, WebP, GIF, or AVIF image.";
  if (file.size === 0) return "Choose an image that is not empty.";
  if (!Number.isFinite(file.size) || file.size > maxSize) return `Choose an image no larger than ${Math.round(maxSize / (1024 * 1024))} MB.`;
  return null;
}

function TypePanel({ value, onChange, label, disabled, invalid }: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  disabled: boolean;
  invalid: React.AriaAttributes["aria-invalid"];
}) {
  return <Input variant="underline" value={value} onValueChange={onChange} aria-label={label}
    aria-invalid={invalid} placeholder="Type your name" disabled={disabled}
    className="ui-signature__type-input" />;
}

function UploadPanel({ value, onUpload, disabled, accept, maxSize, error, errorId }: {
  value: SignatureValue["upload"];
  onUpload: (file: File) => void;
  disabled: boolean;
  accept: string;
  maxSize: number;
  error: string | null;
  errorId: string;
}) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const describedBy = error ? errorId : undefined;
  return (
    <Field.Root invalid={!!error} disabled={disabled} className="ui-signature__upload-field">
      <div className="ui-signature__upload">
        <input ref={fileInputRef} className="ui-signature__file-input" type="file" tabIndex={-1}
          accept={accept} disabled={disabled} aria-label="Upload signature image" aria-describedby={describedBy}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) onUpload(file);
            event.currentTarget.value = "";
          }} />
        {value ? (
          <div className="ui-signature__uploaded">
            <div className="ui-signature__image-wrap"><img className="ui-signature__image" src={value.url} alt="Uploaded signature" /></div>
            <div className="ui-signature__upload-actions">
              <Button type="button" variant="ghost" size="sm" leadingIcon={<ImageUp />} disabled={disabled} onClick={() => fileInputRef.current?.click()}>Replace image</Button>
            </div>
          </div>
        ) : (
          <>
            <Button type="button" className="ui-signature__choose" variant="outline" leadingIcon={<Upload />} disabled={disabled} aria-describedby={describedBy} onClick={() => fileInputRef.current?.click()}>Choose image</Button>
            <Field.Description className="ui-signature__upload-hint">PNG, JPEG, WebP, GIF, or AVIF up to {Math.round(maxSize / (1024 * 1024))} MB</Field.Description>
          </>
        )}
      </div>
      {error ? <Field.Error id={errorId} match role="alert">{error}</Field.Error> : null}
    </Field.Root>
  );
}

export const Signature = React.forwardRef<HTMLDivElement, SignatureProps>(function Signature({ header, variant: variantProp, mode: controlledMode, defaultMode = "draw", onModeChange, value: controlledValue, defaultValue, onValueChange, disabled: disabledProp, typeLabel = "Type your signature", accept = "image/png,image/jpeg,image/webp,image/gif,image/avif", maxUploadSize = DEFAULT_MAX_UPLOAD_SIZE, onUploadError, className, children, ...props }, ref) {
  const appearance = React.useContext(InputAppearanceContext);
  const variant = variantProp ?? appearance.variant ?? "outline";
  const disabled = disabledProp ?? appearance.disabled ?? false;
  const invalid = props["aria-invalid"] ?? appearance.invalid ?? false;
  const signatureId = React.useId();
  const surfaceRef = React.useRef<HTMLDivElement>(null);
  const [mode, setMode] = useControllable(controlledMode, defaultMode);
  const [internalValue, setInternalValue] = React.useState<SignatureValue>({ ...EMPTY_VALUE, ...defaultValue });
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const currentValue = controlledValue ?? internalValue;
  const objectUrlRef = React.useRef<string | null>(null);
  const revokeOwnedUploadUrl = React.useCallback(() => {
    if (!objectUrlRef.current) return;
    URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
  }, []);
  React.useEffect(() => () => { revokeOwnedUploadUrl(); }, [revokeOwnedUploadUrl]);
  React.useEffect(() => {
    if (objectUrlRef.current && objectUrlRef.current !== currentValue.upload?.url) revokeOwnedUploadUrl();
  }, [currentValue.upload?.url, revokeOwnedUploadUrl]);
  const updateValue = (next: SignatureValue, reason: SignatureChangeDetails["reason"], nextMode = mode) => { if (controlledValue === undefined) setInternalValue(next); onValueChange?.(next, { mode: nextMode, reason }); };
  const changeMode = (next: string) => { if (next !== "draw" && next !== "type" && next !== "upload") return; const nextMode = next as SignatureMode; if (controlledMode === undefined) setMode(nextMode); onModeChange?.(nextMode); onValueChange?.(currentValue, { mode: nextMode, reason: "mode" }); };
  const upload = (file: File) => {
    const error = safeUpload(file, maxUploadSize);
    if (error) { setUploadError(error); onUploadError?.(error); return; }
    setUploadError(null);
    revokeOwnedUploadUrl();
    const url = URL.createObjectURL(file); objectUrlRef.current = url;
    updateValue({ ...currentValue, upload: { id: `${file.name}-${file.lastModified}`, name: file.name, mediaType: file.type, size: file.size, url, status: "ready" } }, "upload");
  };
  const hasContent = mode === "draw" ? !!currentValue.draw : mode === "type" ? !!currentValue.type : !!currentValue.upload;
  const clear = () => {
    if (disabled) return;
    if (mode === "upload") setUploadError(null);
    updateValue(mode === "draw" ? { ...currentValue, draw: "", drawDimensions: undefined }
      : mode === "type" ? { ...currentValue, type: "" } : { ...currentValue, upload: null }, "clear");
    surfaceRef.current?.querySelector<HTMLElement>(mode === "draw" ? "canvas" : mode === "type" ? ".ui-signature__type-input" : '[role="tabpanel"]:not([hidden])')?.focus();
  };
  return (
    <InputAppearanceContext.Provider value={{ variant, disabled, invalid: invalid !== false && invalid !== "false" }}>
    <div ref={ref} role="group" aria-labelledby={header != null && props["aria-label"] == null ? `${signatureId}-label` : undefined} className={["ui-signature", className].filter(Boolean).join(" ")} data-disabled={disabled || undefined} data-mode={mode} {...props}>
      <Tabs.Root variant="segmented" size="sm" value={mode} onValueChange={changeMode}>
        {header != null ? <div id={`${signatureId}-label`} className="ui-signature__title">{header}</div> : null}
        <Tabs.List className="ui-signature__tabs" itemWidth="equal" aria-label="Signature mode"><Tabs.Tab id={`${signatureId}-draw-tab`} aria-controls={`${signatureId}-draw-panel`} value="draw" disabled={disabled}>Draw</Tabs.Tab><Tabs.Tab id={`${signatureId}-type-tab`} aria-controls={`${signatureId}-type-panel`} value="type" disabled={disabled}>Type</Tabs.Tab><Tabs.Tab id={`${signatureId}-upload-tab`} aria-controls={`${signatureId}-upload-panel`} value="upload" disabled={disabled}>Upload</Tabs.Tab></Tabs.List>
      <Input.Surface ref={surfaceRef} variant={variant} disabled={disabled} aria-invalid={mode === "upload" && uploadError ? true : invalid || undefined} className="ui-signature__surface">
        <Tabs.Panel id={`${signatureId}-draw-panel`} aria-labelledby={`${signatureId}-draw-tab`} value="draw" className="ui-signature__panel"><DrawPanel value={currentValue.draw} dimensions={currentValue.drawDimensions} onChange={(draw, drawDimensions) => updateValue({ ...currentValue, draw, drawDimensions }, "draw")} disabled={disabled} /></Tabs.Panel>
        <Tabs.Panel id={`${signatureId}-type-panel`} aria-labelledby={`${signatureId}-type-tab`} value="type" className="ui-signature__panel">
          <TypePanel value={currentValue.type} onChange={(type) => updateValue({ ...currentValue, type }, "type")}
            label={typeLabel} disabled={disabled} invalid={invalid || undefined} />
        </Tabs.Panel>
        <Tabs.Panel id={`${signatureId}-upload-panel`} aria-labelledby={`${signatureId}-upload-tab`} value="upload" className="ui-signature__panel">
          <UploadPanel value={currentValue.upload} onUpload={upload} disabled={disabled}
            accept={accept} maxSize={maxUploadSize} error={uploadError} errorId={`${signatureId}-upload-error`} />
        </Tabs.Panel>
        {hasContent && <IconButton type="button" className="ui-signature__clear" variant="ghost" size="icon-sm" icon={<X />}
          aria-label={mode === "draw" ? "Clear drawn signature" : mode === "type" ? "Clear typed signature" : `Remove ${currentValue.upload?.name}`}
          disabled={disabled} onClick={clear} />}
        {children}
      </Input.Surface>
      </Tabs.Root>
    </div>
    </InputAppearanceContext.Provider>
  );
});

Signature.displayName = "Signature";
