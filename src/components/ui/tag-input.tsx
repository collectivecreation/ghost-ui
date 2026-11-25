"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { Combobox } from "./combobox";
import { TagItem } from "./tag-item";
import { cn } from "@/lib/utils";
import {
  commitTagInput,
  findCaseInsensitive,
  normalizeAcceptedValues,
  normalizeSuggestions,
  type TagCommitResult,
} from "./internal/tag-input-policy";
import "./tag-input.css";

export interface TagInputLabels {
  input?: string;
  removeValue?: (value: string) => string;
  invalidValue?: (value: string) => string;
  maxValuesReached?: (maxValues: number) => string;
}

export interface TagInputProps extends Omit<React.ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "size" | "readOnly"> {
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  validateValue?: (value: string, acceptedValues: string[]) => boolean;
  maxValues?: number;
  labels?: TagInputLabels;
  /** Reuse one helper element for resting guidance and rejection state. */
  description?: React.ReactElement<{ id?: string; "data-validation-state"?: "invalid" }>;
  /** Mark caller-owned validation state without replacing the legacy error variant. */
  invalid?: boolean;
  variant?: "default" | "error";
  surfaceVariant?: "outline" | "subtle" | "underline";
  layout?: "inline" | "vertical";
  getValueLabel?: (value: string) => string;
  /** Optional identity or icon before each selected value and existing suggestion. */
  renderLeading?: (value: string) => React.ReactNode;
  renderActions?: (value: string) => React.ReactNode;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  suggestions?: readonly string[];
  readOnly?: boolean;
}

const defaults: Required<TagInputLabels> = {
  input: "Add tag",
  removeValue: value => `Remove ${value}`,
  invalidValue: value => `“${value}” is not valid.`,
  maxValuesReached: max => `Limit of ${max} tags reached.`,
};
const sameValues = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((item, i) => item === b[i]);

export const TagInput = React.forwardRef<HTMLInputElement, TagInputProps>(function TagInput(
  {
    value,
    defaultValue = [],
    onValueChange,
    validateValue,
    maxValues,
    labels,
    description,
    invalid: invalidProp,
    variant,
    surfaceVariant = "outline",
    layout = "inline",
    getValueLabel = value => value,
    renderLeading,
    renderActions,
    query,
    defaultQuery = "",
    onQueryChange,
    suggestions,
    readOnly = false,
    className,
    disabled = false,
    id,
    name,
    placeholder,
    onBlur,
    onKeyDown,
    onPaste,
    onChange,
    onInput,
    onCompositionStart,
    onCompositionEnd,
    "aria-label": ariaLabel,
    "aria-describedby": describedBy,
    ...inputProps
  },
  forwardedRef,
) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const [internalValues, setInternalValues] = React.useState(() => normalizeAcceptedValues(defaultValue));
  const [internalQuery, setInternalQuery] = React.useState(defaultQuery);
  const [feedback, setFeedback] = React.useState<{ result: TagCommitResult; attempt: number }>();
  const [announcement, setAnnouncement] = React.useState("");
  const values = React.useMemo(() => normalizeAcceptedValues(value ?? internalValues), [value, internalValues]);
  const currentQuery = query ?? internalQuery;
  const valuesRef = React.useRef(values);
  const queryRef = React.useRef(currentQuery);
  valuesRef.current = values;
  queryRef.current = currentQuery;
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const composing = React.useRef(false);
  const highlighted = React.useRef<string | undefined>(undefined);
  const popupPointer = React.useRef(false);
  const scopeRef = React.useRef<HTMLDivElement>(null);
  const popupRef = React.useRef<HTMLDivElement>(null);
  const lastAttempt = React.useRef<{ raw: string; values: string } | undefined>(undefined);
  const sequence = React.useRef(0);
  const previousValues = React.useRef(values);
  const previousAttempt = React.useRef<number | undefined>(undefined);
  const initialValues = React.useRef(normalizeAcceptedValues(defaultValue));
  const initialQuery = React.useRef(defaultQuery);
  const feedbackId = `${inputId}-feedback`;
  const known = React.useMemo(() => suggestions === undefined ? [] : normalizeSuggestions(suggestions), [suggestions]);
  const trimmedQuery = currentQuery.trim();
  const canCreate = Boolean(suggestions !== undefined && trimmedQuery
    && !findCaseInsensitive([...known, ...values], trimmedQuery));
  const items = React.useMemo(() => normalizeAcceptedValues([...known, ...values, ...(canCreate ? [trimmedQuery] : [])]),
    [known, values, canCreate, trimmedQuery]);
  const config = commitTagInput("", values, { max: maxValues });
  const maxMessage = config.rejectionKind === "configuration"
    ? "Limit must be a non-negative whole number."
    : undefined;
  const message = maxMessage ?? feedback?.result.message;
  const invalid = Boolean(config.rejectionKind === "configuration" || feedback?.result.rejectionKind)
    || invalidProp === true || variant === "error" || inputProps["aria-invalid"] === true || inputProps["aria-invalid"] === "true";
  const descriptionId = description?.props.id ?? feedbackId;
  const ariaDescribedBy = [...new Set([describedBy, description || message ? descriptionId : undefined]
    .filter(Boolean).join(" ").split(/\s+/).filter(Boolean))].join(" ") || undefined;
  const helper = description && React.cloneElement(description, {
    id: descriptionId,
    "data-validation-state": invalid ? "invalid" : undefined,
  });

  React.useEffect(() => {
    const added = values.filter(item => !previousValues.current.includes(item));
    const removed = previousValues.current.filter(item => !values.includes(item));
    const parts = [
      added.length ? `${added.join(", ")} added.` : "",
      removed.length ? `${removed.join(", ")} removed.` : "",
      feedback && feedback.attempt !== previousAttempt.current ? feedback.result.message ?? "" : "",
    ].filter(Boolean);
    if (parts.length) setAnnouncement(parts.join(" "));
    previousValues.current = values;
    previousAttempt.current = feedback?.attempt;
  }, [values, feedback]);

  React.useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const handleReset = (event: Event) => {
      queueMicrotask(() => {
        if (event.defaultPrevented) return;
        if (value === undefined) {
          valuesRef.current = initialValues.current;
          setInternalValues(initialValues.current);
        }
        if (query === undefined) {
          queryRef.current = initialQuery.current;
          setInternalQuery(initialQuery.current);
        }
        setFeedback(undefined);
        setAnnouncement("");
        lastAttempt.current = undefined;
      });
    };
    form.addEventListener("reset", handleReset, true);
    return () => form.removeEventListener("reset", handleReset, true);
  }, [value, query, inputProps.form]);

  const requestValues = (next: readonly string[]) => {
    if (readOnly || disabled) return;
    const normalized = normalizeAcceptedValues(next);
    if (sameValues(normalized, valuesRef.current)) return;
    if (value === undefined) {
      valuesRef.current = normalized;
      setInternalValues(normalized);
    }
    onValueChange?.(normalized);
  };
  const requestQuery = (next: string) => {
    if (readOnly || disabled) return;
    if (next === queryRef.current) return;
    queryRef.current = next;
    if (query === undefined) {
      setInternalQuery(next);
    }
    onQueryChange?.(next);
  };
  const finish = (result: TagCommitResult, raw: string) => {
    requestValues(result.accepted);
    requestQuery(result.rejected.join(", "));
    lastAttempt.current = { raw: result.rejected.length ? result.rejected.join(", ") : raw, values: JSON.stringify(valuesRef.current) };
    setFeedback({ result, attempt: ++sequence.current });
  };
  const commit = (raw: string, fromBlur = false) => {
    if (readOnly || disabled || composing.current || !raw.trim()) return false;
    if (fromBlur && lastAttempt.current?.raw === raw && lastAttempt.current.values === JSON.stringify(valuesRef.current)) return false;
    const result = commitTagInput(raw, valuesRef.current, {
      max: maxValues,
      validate: validateValue ? (entry, accepted) => validateValue(entry, [...accepted]) : undefined,
    });
    if (result.rejectionKind === "invalid") result.message = (labels?.invalidValue ?? defaults.invalidValue)(result.rejected[0] ?? raw);
    if (result.rejectionKind === "limit" && maxValues !== undefined) result.message = (labels?.maxValuesReached ?? defaults.maxValuesReached)(maxValues);
    finish(result, raw);
    return result.rejected.length === 0;
  };
  const assignRef = (node: HTMLInputElement | null) => {
    inputRef.current = node;
    if (typeof forwardedRef === "function") forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  };
  const onValueInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange?.(event);
    if (event.defaultPrevented || readOnly || disabled) return;
    requestQuery(event.currentTarget.value);
    setFeedback(undefined);
    lastAttempt.current = undefined;
  };
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || readOnly || disabled || composing.current || event.nativeEvent.isComposing
      || event.nativeEvent.keyCode === 229 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const liveQuery = inputRef.current?.value ?? queryRef.current;
    if (!liveQuery && event.key === "Backspace" && valuesRef.current.length) {
      requestValues(valuesRef.current.slice(0, -1));
      setFeedback(undefined);
      return;
    }
    if (!liveQuery.trim() || !["Enter", ",", "Tab"].includes(event.key)) return;
    if (event.key === "Enter" && suggestions !== undefined && inputRef.current?.getAttribute("aria-activedescendant")) return;
    const raw = liveQuery;
    const candidate = event.key === "Enter" && !/[\n,]/u.test(raw)
      ? highlighted.current ?? findCaseInsensitive(items, raw.trim()) ?? raw
      : raw;
    commit(candidate);
    if (event.key !== "Tab") event.preventDefault();
  };
  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented || readOnly || disabled || composing.current) return;
    const pasted = event.clipboardData.getData("text");
    if (!/[\n,]/u.test(pasted)) return;
    const input = event.currentTarget;
    const start = input.selectionStart ?? queryRef.current.length;
    const end = input.selectionEnd ?? start;
    event.preventDefault();
    commit(input.value.slice(0, start) + pasted + input.value.slice(end));
  };
  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    onBlur?.(event);
    if (event.defaultPrevented) return;
    const next = event.relatedTarget;
    if (popupPointer.current || (next instanceof Node && (popupRef.current?.contains(next) || scopeRef.current?.contains(next)))) return;
    commit(inputRef.current?.value ?? queryRef.current, true);
  };
  const inputPropsForControl = {
    ...inputProps,
    required: inputProps.required && values.length === 0,
    id: inputId,
    placeholder: placeholder ?? (values.length ? "" : undefined),
    "aria-label": ariaLabel ?? (id ? undefined : (labels?.input ?? defaults.input)),
    "aria-invalid": invalid || inputProps["aria-invalid"],
    "aria-describedby": ariaDescribedBy,
    readOnly,
    disabled,
    autoComplete: inputProps.autoComplete ?? "off",
    className: "ui-tag-input-native",
    onChange: onValueInput,
    onInput: (event: React.InputEvent<HTMLInputElement>) => {
      onInput?.(event);
      if (event.defaultPrevented) return;
      if (readOnly || disabled) return;
      requestQuery(event.currentTarget.value);
      setFeedback(undefined);
      lastAttempt.current = undefined;
    },
    onBlur: handleBlur,
    onCompositionStart: (event: React.CompositionEvent<HTMLInputElement>) => { composing.current = true; onCompositionStart?.(event); },
    onCompositionEnd: (event: React.CompositionEvent<HTMLInputElement>) => { composing.current = false; onCompositionEnd?.(event); },
    onKeyDown: handleKeyDown,
    onPaste: handlePaste,
  };
  const input = suggestions === undefined
    ? <input {...inputPropsForControl} ref={assignRef} value={currentQuery} />
    : <Combobox.Input {...inputPropsForControl} ref={assignRef} />;
  const chips = (selected: string[]) => <Combobox.Chips render={nativeProps => <div {...nativeProps} className="ui-tag-input-chips" />} aria-label={selected.length ? "Selected tags" : undefined}>
    {selected.map(item => <Combobox.Chip key={item} aria-label={getValueLabel(item)}>
      {renderLeading?.(item)}{getValueLabel(item)}{!readOnly && <Combobox.ChipRemove aria-label={(labels?.removeValue ?? defaults.removeValue)(getValueLabel(item))} disabled={disabled} />}
    </Combobox.Chip>)}
    {input}
  </Combobox.Chips>;
  const tagRows = <div className="ui-tag-input-chips ui-tag-input-rows" aria-label={values.length ? "Selected values" : undefined}>
    <div className="ui-tag-input-row-input">{input}</div>
    {values.map(item => <div className="ui-tag-input-row" key={item}><TagItem size="xs" removeVisibility="always" className="ui-tag-input-row-tag">{renderLeading?.(item)}{getValueLabel(item)}{!readOnly && <TagItem.Remove aria-label={(labels?.removeValue ?? defaults.removeValue)(getValueLabel(item))} disabled={disabled} onMouseDown={event => event.preventDefault()} onClick={() => { requestValues(values.filter(valueItem => valueItem !== item)); setFeedback(undefined); }} />}</TagItem>{!disabled && !readOnly && renderActions?.(item)}</div>)}
  </div>;
  const localChips = layout === "vertical" ? tagRows : <>
    {values.map(item => <TagItem key={item} size="xs" removeVisibility="always" data-disabled={disabled || undefined}>
      {renderLeading?.(item)}{getValueLabel(item)}{!readOnly && <TagItem.Remove aria-label={(labels?.removeValue ?? defaults.removeValue)(getValueLabel(item))} disabled={disabled || readOnly}
        onMouseDown={event => event.preventDefault()}
        onClick={() => { requestValues(values.filter(valueItem => valueItem !== item)); setFeedback(undefined); }} />}
    </TagItem>)}
    {input}
  </>;
  const body = suggestions === undefined
    ? localChips
    : <Combobox.Root multiple items={items} itemToStringLabel={getValueLabel} value={values} inputValue={currentQuery} disabled={disabled} readOnly={readOnly} autoHighlight
      onItemHighlighted={item => { highlighted.current = item; }}
      onValueChange={(next, details) => {
        if (disabled || readOnly) { details.cancel(); return; }
        const normalized = normalizeAcceptedValues(next);
        const retained = valuesRef.current.filter(item => normalized.includes(item));
        const added = normalized.filter(item => !valuesRef.current.includes(item));
        if (!added.length) { requestValues(retained); setFeedback(undefined); return; }
        const result = commitTagInput(added.join("\n"), retained, {
          max: maxValues,
          validate: validateValue ? (entry, accepted) => validateValue(entry, [...accepted]) : undefined,
        });
        if (result.rejectionKind === "invalid") result.message = (labels?.invalidValue ?? defaults.invalidValue)(result.rejected[0] ?? "");
        if (result.rejectionKind === "limit" && maxValues !== undefined) result.message = (labels?.maxValuesReached ?? defaults.maxValuesReached)(maxValues);
        if (result.rejected.length || result.message) details.cancel();
        finish(result, added.join("\n"));
      }}
      onInputValueChange={(next, details) => {
        if (details.reason === "item-press") return;
        if (details.reason === "input-clear" && lastAttempt.current?.raw === queryRef.current) { details.cancel(); return; }
        requestQuery(next);
        lastAttempt.current = undefined;
        setFeedback(undefined);
      }}
      onOpenChange={open => { if (!open) { popupPointer.current = false; highlighted.current = undefined; } }}>
      <Combobox.InputGroup data-layout={layout} data-variant={surfaceVariant}>
      <Combobox.Value>{(selected: string[]) => layout === "vertical" ? <Combobox.Chips render={nativeProps => <div {...nativeProps} className="ui-tag-input-chips ui-tag-input-rows" />} aria-label={selected.length ? "Selected values" : undefined}>
          <div className="ui-tag-input-row-input">{input}</div>
          {selected.map(item => <Combobox.Chip key={item} aria-label={getValueLabel(item)} className="ui-tag-input-row"><div className="ui-tag-input-row-content" onKeyDown={event => { if ((event.target as HTMLElement).closest("button,[role=button]")) event.stopPropagation(); }}><TagItem size="xs" removeVisibility="always" className="ui-tag-input-row-tag">{renderLeading?.(item)}{getValueLabel(item)}{!readOnly && <TagItem.Remove aria-label={(labels?.removeValue ?? defaults.removeValue)(getValueLabel(item))} disabled={disabled} onMouseDown={event => event.preventDefault()} onClick={() => { requestValues(values.filter(valueItem => valueItem !== item)); setFeedback(undefined); }} />}</TagItem>{!disabled && !readOnly && renderActions?.(item)}</div></Combobox.Chip>)}
        </Combobox.Chips> : chips(selected)}</Combobox.Value>
      </Combobox.InputGroup>
      <Combobox.Portal><Combobox.Positioner><Combobox.Popup ref={popupRef} className="ui-tag-input-popup" aria-label="Tag suggestions"
        onPointerDownCapture={() => { popupPointer.current = true; }}
        onPointerUpCapture={() => { popupPointer.current = false; }}>
        <Combobox.Empty>No tags found.</Combobox.Empty>
        <Combobox.List>{(item: string) => <Combobox.Item key={item} value={item}>
          {canCreate && item === trimmedQuery ? <>Create “{getValueLabel(item)}”</> : <>{renderLeading?.(item)}{getValueLabel(item)}</>}
          <Combobox.ItemIndicator><Check size={14} aria-hidden="true" /></Combobox.ItemIndicator>
        </Combobox.Item>}</Combobox.List>
      </Combobox.Popup></Combobox.Positioner></Combobox.Portal>
    </Combobox.Root>;

  return <><div ref={scopeRef} className="ui-tag-input" data-layout={layout} data-variant={surfaceVariant}>
    {name && !disabled && values.map((item, index) => <input key={`${index}:${item}`} type="hidden" name={name} form={inputProps.form} value={item} readOnly />)}
    <div className={cn(suggestions === undefined && "ui-tag-input-control",
      invalid && "ui-tag-input--error", invalid && suggestions === undefined && "ui-tag-input-control--error",
      disabled && "ui-tag-input--disabled", disabled && suggestions === undefined && "ui-tag-input-control--disabled",
      readOnly && "ui-tag-input--readonly", className)}
      onClick={event => { if (!(event.target as HTMLElement).closest("button")) inputRef.current?.focus(); }}>
    {body}
    </div>
    <p role="status" aria-live="polite" className="ui-sr-only">{announcement}</p>
    {!description && message && <p id={feedbackId} className={cn("ui-tag-input-feedback", invalid && "ui-tag-input-feedback--error")}>{message}</p>}
  </div>{helper}</>;
});

TagInput.displayName = "TagInput";
