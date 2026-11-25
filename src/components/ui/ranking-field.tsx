"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus, X } from "lucide-react";

import { Button, IconButton } from "./button";
import { ButtonGroup, ButtonGroupSeparator } from "./button-group";
import { Input } from "./input";
import {
  DragDropProvider,
  useDragDropState,
  useDragSource,
  useDropTarget,
} from "./internal/drag-drop";

import "./ranking-field.css";

export interface RankingOption {
  id: string;
  label: string;
  disabled?: boolean;
  custom?: boolean;
}

export interface RankingFieldProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "defaultValue" | "onChange"
> {
  options: readonly RankingOption[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: readonly string[]) => void;
  onOptionsChange?: (options: readonly RankingOption[]) => void;
  name?: string;
  form?: string;
  disabled?: boolean;
  required?: boolean;
  allowCustomOptions?: boolean;
  addLabel?: string;
}

function uniqueOptions(options: readonly RankingOption[]) {
  const seen = new Set<string>();
  return options.filter((option) => {
    if (!option.id || seen.has(option.id)) return false;
    seen.add(option.id);
    return true;
  });
}

function normalizeOrder(
  options: readonly RankingOption[],
  order?: readonly string[],
) {
  const ids = new Set(options.map((option) => option.id));
  const seen = new Set<string>();
  const next: string[] = [];
  for (const id of order ?? []) {
    if (ids.has(id) && !seen.has(id)) {
      seen.add(id);
      next.push(id);
    }
  }
  for (const option of options) {
    if (!seen.has(option.id)) next.push(option.id);
  }
  return next;
}

function optionKey(options: readonly RankingOption[]) {
  return options
    .map(
      (option) =>
        `${option.id}\u0000${option.label}\u0000${option.disabled ? "1" : "0"}\u0000${option.custom ? "1" : "0"}`,
    )
    .join("\u0001");
}

function safeId(
  label: string,
  options: readonly RankingOption[],
  serial: number,
) {
  const slug =
    label
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || `option-${serial}`;
  const prefix = `custom-${slug}`;
  let id = prefix;
  while (options.some((option) => option.id === id)) id = `${prefix}-${serial++}`;
  return id;
}

interface RankingOptionRowProps {
  option: RankingOption;
  index: number;
  count: number;
  disabled: boolean;
  name?: string;
  form?: string;
  optionRefs: React.MutableRefObject<Map<string, HTMLLIElement>>;
  onKeyDown: (event: React.KeyboardEvent<HTMLLIElement>, id: string) => void;
  onMove: (id: string, delta: number) => void;
  onRemove: (option: RankingOption) => void;
  allowCustomOptions: boolean;
}

function RankingOptionRow({
  option,
  index,
  count,
  disabled,
  name,
  form,
  optionRefs,
  onKeyDown,
  onMove,
  onRemove,
  allowCustomOptions,
}: RankingOptionRowProps) {
  const optionDisabled = disabled || option.disabled;
  const rowLabelId = `${React.useId()}-${option.id}-label`;
  const rowRef = React.useRef<HTMLLIElement>(null);
  const { dragProps, isDragging } = useDragSource({
    id: option.id,
    disabled: optionDisabled,
  });
  const { dropProps, isDropTarget } = useDropTarget({
    id: option.id,
    disabled: optionDisabled,
    ref: rowRef,
  });
  const dropKeyDown = dropProps.onKeyDown;
  return (
    <li
      {...dragProps}
      {...dropProps}
      className="ui-ranking-field__option"
      data-option-id={option.id}
      data-custom={option.custom ? "true" : undefined}
      data-disabled={optionDisabled ? "true" : undefined}
      data-drop-target={isDropTarget ? "true" : undefined}
      data-dragging={isDragging ? "true" : undefined}
      key={option.id}
      ref={(node) => {
        rowRef.current = node;
        if (node) optionRefs.current.set(option.id, node);
        else optionRefs.current.delete(option.id);
      }}
      tabIndex={optionDisabled ? -1 : 0}
      aria-labelledby={rowLabelId}
      aria-disabled={optionDisabled || undefined}
      onClick={(event) => {
        // A virtual click on a nested move/remove button must not start a drag.
        if (!(event.target as Element).closest("button")) dragProps.onClick?.(event);
      }}
      onKeyDown={(event) => {
        dropKeyDown?.(event);
        if (!event.defaultPrevented) onKeyDown(event, option.id);
      }}
    >
      {name ? (
        <input
          type="hidden"
          name={name}
          form={form}
          value={option.id}
          disabled={disabled}
        />
      ) : null}
      <span className="ui-ranking-field__number" aria-hidden="true">
        {index + 1}
      </span>
      <span className="ui-ranking-field__label" id={rowLabelId}>
        {option.label}
      </span>
      <ButtonGroup className="ui-ranking-field__actions" aria-label={`Actions for ${option.label}`}>
        <ButtonGroup className="ui-ranking-field__moves" aria-label={`Move ${option.label}`}>
          <IconButton
            type="button"
            size="icon-xs"
            variant="ghost"
            icon={<ArrowUp />}
            aria-label={`Move ${option.label} up`}
            disabled={optionDisabled || index === 0}
            onClick={() => onMove(option.id, -1)}
          />
          <ButtonGroupSeparator />
          <IconButton
            type="button"
            size="icon-xs"
            variant="ghost"
            icon={<ArrowDown />}
            aria-label={`Move ${option.label} down`}
            disabled={optionDisabled || index === count - 1}
            onClick={() => onMove(option.id, 1)}
          />
        </ButtonGroup>
        {allowCustomOptions && option.custom ? (
          <IconButton
            type="button"
            size="icon-xs"
            variant="ghost"
            icon={<X />}
            aria-label={`Remove ${option.label}`}
            disabled={optionDisabled}
            onClick={() => onRemove(option)}
          />
        ) : null}
      </ButtonGroup>
      <span className="ui-ranking-field__drag" aria-hidden="true">
        <GripVertical />
      </span>
    </li>
  );
}

interface RankingOptionsListProps {
  options: RankingOption[];
  disabled: boolean;
  name?: string;
  form?: string;
  optionRefs: React.MutableRefObject<Map<string, HTMLLIElement>>;
  onKeyDown: RankingOptionRowProps["onKeyDown"];
  onMove: RankingOptionRowProps["onMove"];
  onRemove: RankingOptionRowProps["onRemove"];
  allowCustomOptions: boolean;
  label: string;
}

function RankingOptionsList({
  options,
  disabled,
  name,
  form,
  optionRefs,
  onKeyDown,
  onMove,
  onRemove,
  allowCustomOptions,
  label,
}: RankingOptionsListProps) {
  const { activeId } = useDragDropState();
  return (
    <ol
      className="ui-ranking-field__list"
      aria-label={label}
      aria-busy={activeId ? "true" : undefined}
    >
      {options.map((option, index) => (
        <RankingOptionRow
          key={option.id}
          option={option}
          index={index}
          count={options.length}
          disabled={disabled}
          name={name}
          form={form}
          optionRefs={optionRefs}
          onKeyDown={onKeyDown}
          onMove={onMove}
          onRemove={onRemove}
          allowCustomOptions={allowCustomOptions}
        />
      ))}
    </ol>
  );
}

export const RankingField = React.forwardRef<HTMLDivElement, RankingFieldProps>(
  function RankingField(
    {
      options: sourceOptions,
      value,
      defaultValue,
      onValueChange,
      onOptionsChange,
      name,
      form,
      disabled = false,
      required = false,
      allowCustomOptions = false,
      addLabel = "Add new option",
      className,
      ...props
    },
    ref,
  ) {
    const [internalOptions, setInternalOptions] = React.useState<
      RankingOption[]
    >(() => uniqueOptions(sourceOptions));
    const [internalOrder, setInternalOrder] = React.useState<string[]>(() =>
      normalizeOrder(uniqueOptions(sourceOptions), defaultValue),
    );
    const [adding, setAdding] = React.useState(false);
    const [newLabel, setNewLabel] = React.useState("");
    const [addError, setAddError] = React.useState<string | null>(null);
    const [announcement, setAnnouncement] = React.useState("");
    const [focusId, setFocusId] = React.useState<string | null>(null);
    const externalOptionsKey = optionKey(sourceOptions);
    const previousOptionsKey = React.useRef(externalOptionsKey);
    const optionSerial = React.useRef(0);
    const optionRefs = React.useRef(new Map<string, HTMLLIElement>());
    const currentOptions = internalOptions;
    const currentOrder = value
      ? normalizeOrder(currentOptions, value)
      : internalOrder;
    const optionsById = React.useMemo(
      () => new Map(currentOptions.map((option) => [option.id, option])),
      [currentOptions],
    );
    const orderedOptions = currentOrder
      .map((id) => optionsById.get(id))
      .filter((option): option is RankingOption => Boolean(option));

    React.useEffect(() => {
      if (previousOptionsKey.current === externalOptionsKey) return;
      previousOptionsKey.current = externalOptionsKey;
      const nextOptions = uniqueOptions(sourceOptions);
      setInternalOptions(nextOptions);
      setInternalOrder((previous) =>
        normalizeOrder(nextOptions, value ?? previous),
      );
    }, [externalOptionsKey, sourceOptions, value]);

    React.useEffect(() => {
      if (!focusId) return;
      const row = optionRefs.current.get(focusId);
      row?.focus({ preventScroll: true });
      setFocusId(null);
    }, [focusId, orderedOptions]);

    const announce = (message: string) => setAnnouncement(message);

    const commitOrder = (next: string[], message?: string) => {
      setInternalOrder(next);
      onValueChange?.(next);
      if (message) announce(message);
    };

    const moveOption = (id: string, destination: number) => {
      if (disabled) return;
      const index = currentOrder.indexOf(id);
      if (index < 0 || index === destination) return;
      const option = optionsById.get(id);
      if (option?.disabled) return;
      const next = [...currentOrder];
      next.splice(index, 1);
      const target = Math.max(0, Math.min(destination, next.length));
      next.splice(target, 0, id);
      commitOrder(
        next,
        `${option?.label ?? "Option"} moved to position ${target + 1} of ${next.length}.`,
      );
      setFocusId(id);
    };

    const moveBy = (id: string, delta: number) => {
      const index = currentOrder.indexOf(id);
      if (index < 0) return;
      moveOption(id, index + delta);
    };

    const handleKeyDown = (
      event: React.KeyboardEvent<HTMLLIElement>,
      id: string,
    ) => {
      if (!event.altKey) return;
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        moveBy(id, event.key === "ArrowUp" ? -1 : 1);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        moveOption(id, event.key === "Home" ? 0 : currentOrder.length - 1);
      }
    };

    const addOption = () => {
      if (disabled) return;
      const label = newLabel.trim();
      if (!label) {
        setAddError("Enter an option.");
        return;
      }
      if (
        currentOptions.some(
          (option) =>
            option.label.trim().toLocaleLowerCase() ===
            label.toLocaleLowerCase(),
        )
      ) {
        setAddError("That option is already in the list.");
        return;
      }
      optionSerial.current += 1;
      const option: RankingOption = {
        id: safeId(label, currentOptions, optionSerial.current),
        label,
        custom: true,
      };
      const nextOptions = [...currentOptions, option];
      setInternalOptions(nextOptions);
      onOptionsChange?.(nextOptions);
      const nextOrder = [...currentOrder, option.id];
      commitOrder(nextOrder, `${label} added at position ${nextOrder.length}.`);
      setNewLabel("");
      setAddError(null);
      setAdding(false);
      setFocusId(option.id);
    };

    const removeOption = (option: RankingOption) => {
      if (disabled || !option.custom || option.disabled) return;
      const nextOptions = currentOptions.filter(
        (candidate) => candidate.id !== option.id,
      );
      setInternalOptions(nextOptions);
      onOptionsChange?.(nextOptions);
      const nextOrder = currentOrder.filter((id) => id !== option.id);
      commitOrder(nextOrder, `${option.label} removed.`);
    };

    const canDrop = (sourceId: string, targetId: string) => {
      if (
        disabled ||
        sourceId === targetId ||
        optionsById.get(sourceId)?.disabled ||
        optionsById.get(targetId)?.disabled
      )
        return false;
      return currentOrder.includes(sourceId) && currentOrder.includes(targetId);
    };

    const handleDrop = (sourceId: string, targetId: string) => {
      if (!canDrop(sourceId, targetId)) return;
      const sourceIndex = currentOrder.indexOf(sourceId);
      const targetIndex = currentOrder.indexOf(targetId);
      if (sourceIndex < 0 || targetIndex < 0) return;
      const next = [...currentOrder];
      next.splice(sourceIndex, 1);
      next.splice(Math.max(0, Math.min(targetIndex, next.length)), 0, sourceId);
      const option = optionsById.get(sourceId);
      commitOrder(
        next,
        `${option?.label ?? "Option"} moved to position ${next.indexOf(sourceId) + 1} of ${next.length}.`,
      );
      setFocusId(sourceId);
    };

    return (
      <div
        {...props}
        ref={ref}
        className={["ui-ranking-field", className].filter(Boolean).join(" ")}
        data-disabled={disabled ? "true" : undefined}
        data-empty={orderedOptions.length === 0 ? "true" : undefined}
      >
        <DragDropProvider canDrop={canDrop} onDrop={handleDrop}>
          <RankingOptionsList
            options={orderedOptions}
            disabled={disabled}
            name={name}
            form={form}
            optionRefs={optionRefs}
            onKeyDown={handleKeyDown}
            onMove={moveBy}
            onRemove={removeOption}
            allowCustomOptions={allowCustomOptions}
            label={props["aria-label"] ?? "Ranked options"}
          />
        </DragDropProvider>
        {orderedOptions.length === 0 ? (
          <p className="ui-ranking-field__empty">No options yet.</p>
        ) : null}
        {allowCustomOptions ? (
          adding ? (
            <div
              className="ui-ranking-field__add-form"
              role="group"
              aria-label="Add a custom option"
            >
              <Input
                disabled={disabled}
                aria-invalid={Boolean(addError) || undefined}
                aria-label="New option"
                value={newLabel}
                onInput={(event) => setNewLabel(event.currentTarget.value)}
                onChange={(event) => setNewLabel(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addOption();
                  }
                  if (event.key === "Escape") {
                    setAdding(false);
                    setNewLabel("");
                    setAddError(null);
                  }
                }}
                autoFocus
              />
              <span className="ui-ranking-field__add-actions">
                <Button
                  type="button"
                  variant="solid"
                  disabled={disabled}
                  onClick={addOption}
                >
                  Add
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setAdding(false);
                    setNewLabel("");
                    setAddError(null);
                  }}
                >
                  Cancel
                </Button>
              </span>
              {addError ? (
                <span className="ui-ranking-field__add-error" role="alert">
                  {addError}
                </span>
              ) : null}
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              className="ui-ranking-field__add"
              leadingIcon={<Plus />}
              disabled={disabled}
              onClick={() => setAdding(true)}
            >
              {addLabel}
            </Button>
          )
        ) : null}
        {required && orderedOptions.length === 0 ? (
          <span className="ui-sr-only" role="alert">
            Choose at least one option.
          </span>
        ) : null}
        <span className="ui-sr-only" role="status" aria-live="polite">
          {announcement}
        </span>
      </div>
    );
  },
);
