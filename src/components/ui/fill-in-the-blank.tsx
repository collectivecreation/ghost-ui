"use client";

import * as React from "react";
import { CircleCheck, CircleX, GripVertical } from "lucide-react";
import { Button } from "./button";
import { Input } from "./input";
import { Select } from "./select";
import { Separator } from "./separator";
import { Kbd } from "./kbd";
import { TooltipHint } from "./tooltip";
import { ScrollArea } from "./scroll-area";
import { isFirstInvalidControl } from "./validation-tooltip-internal";
import {
  DragDropProvider,
  useDragSource,
  useDropTarget,
  useDragDropState,
} from "./internal/drag-drop";
import "./fill-in-the-blank.css";

export type FillInTheBlankSlotKind = "typed" | "choice";
export type FillInTheBlankChoicePresentation = "bank" | "select";
export type FillInTheBlankVariant = "outline" | "underline";
export type FillInTheBlankChoiceLayout = "wrap" | "vertical" | "scroll";
export type FillInTheBlankStatus = "correct" | "incorrect";
export interface FillInTheBlankOption {
  value: string;
  label: string;
  key?: string;
  disabled?: boolean;
}
export interface FillInTheBlankText {
  type: "text";
  text: string;
}
interface FillInTheBlankSlotBase {
  type: "slot";
  id: string;
  label: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  status?: FillInTheBlankStatus;
  hint?: string;
  showHint?: boolean;
}
export interface FillInTheBlankTypedSlot extends FillInTheBlankSlotBase {
  kind: "typed";
  options?: never;
}
export interface FillInTheBlankChoiceSlot extends FillInTheBlankSlotBase {
  kind: "choice";
  options: readonly FillInTheBlankOption[];
}
export type FillInTheBlankSlot =
  | FillInTheBlankTypedSlot
  | FillInTheBlankChoiceSlot;
export type FillInTheBlankPart = FillInTheBlankText | FillInTheBlankSlot;
export type FillInTheBlankValues = Record<string, string>;
export interface FillInTheBlankChangeDetails {
  id: string;
  kind: FillInTheBlankSlotKind;
}
export interface FillInTheBlankProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "onChange"
> {
  parts: readonly FillInTheBlankPart[];
  values?: FillInTheBlankValues;
  defaultValues?: FillInTheBlankValues;
  onValuesChange?: (
    values: FillInTheBlankValues,
    details: FillInTheBlankChangeDetails,
  ) => void;
  disabled?: boolean;
  choicePresentation?: FillInTheBlankChoicePresentation;
  variant?: FillInTheBlankVariant;
  choiceLayout?: FillInTheBlankChoiceLayout;
  /** Caller-owned checking actions. Hints and result feedback follow this region. */
  children?: React.ReactNode;
}

function optionKey(option: FillInTheBlankOption, index: number) {
  return (
    option.key ??
    (index < 26 ? String.fromCharCode(65 + index) : String(index + 1))
  );
}

type SlotProps = {
  slot: FillInTheBlankSlot;
  value: string;
  disabled: boolean;
  choicePresentation: FillInTheBlankChoicePresentation;
  variant: FillInTheBlankVariant;
  active: boolean;
  hintId?: string;
  statusId?: string;
  unavailable: (option: FillInTheBlankOption) => boolean;
  onActivate: () => void;
  onChange: (value: string) => void;
  setControlRef: (element: HTMLElement | null) => void;
};

function Slot({
  slot,
  value,
  disabled,
  choicePresentation,
  variant,
  active,
  hintId,
  statusId,
  unavailable,
  onActivate,
  onChange,
  setControlRef,
}: SlotProps) {
  const isEmpty = value.trim() === "";
  const slotDisabled = disabled || Boolean(slot.disabled);
  const selectedIndex = slot.options?.findIndex((option) => option.value === value) ?? -1;
  const selectedOption = slot.options?.[selectedIndex];
  const selectedLabel = selectedOption?.label ?? value;
  const [validationMessage, setValidationMessage] = React.useState("");
  React.useEffect(() => setValidationMessage(""), [value, slotDisabled]);
  const isBank = slot.kind === "choice" && choicePresentation === "bank";
  const controlRef = React.useRef<HTMLElement | null>(null);
  const { dropProps, isDropTarget } = useDropTarget({
    id: slot.id,
    disabled: slotDisabled || !isBank,
    ref: controlRef,
  });
  const setRef = React.useCallback((element: HTMLElement | null) => {
    controlRef.current = element;
    setControlRef(element);
  }, [setControlRef]);
  const feedback = {
    "aria-invalid": slot.status === "incorrect" || Boolean(validationMessage) || undefined,
    "aria-errormessage": slot.status === "incorrect" ? statusId : undefined,
    "aria-describedby": hintId,
    "aria-label": slot.label,
  };
  return (
    <span
      className="ui-fill-in-the-blank__slot"
      data-kind={slot.kind}
      data-disabled={slotDisabled || undefined}
      data-slot-id={slot.id}
      data-empty={isEmpty || undefined}
      data-status={slot.status}
      data-active={active || undefined}
      data-drop-target={isDropTarget || undefined}
      data-required={slot.required || undefined}
      data-has-identity={Boolean(selectedOption) || undefined}
    >
      {slot.kind === "typed" ? (
        <Input
          {...feedback}
          variant={variant}
          ref={setRef}
          name={slot.id}
          required={slot.required}
          className="ui-fill-in-the-blank__input"
          value={value}
          size={Math.max(8, value.length)}
          placeholder={slot.placeholder}
          disabled={slotDisabled}
          onValueChange={onChange}
        />
      ) : isBank ? (
        <>
          <TooltipHint content={validationMessage} open={Boolean(validationMessage)} onOpenChange={(open) => { if (!open) setValidationMessage(""); }}><Input
            {...dropProps}
            {...feedback}
            variant={variant}
            ref={setRef}
            data-choice-slot-control="true"
            validationTooltip={false}
            aria-required={slot.required || undefined}
            readOnly
            className="ui-fill-in-the-blank__input"
            value={selectedLabel}
            size={Math.max(8, selectedLabel.length)}
            placeholder={slot.placeholder}
            disabled={slotDisabled}
            onFocus={(event) => {
              dropProps.onFocus?.(event);
              onActivate();
            }}
            onClick={(event) => {
              dropProps.onClick?.(event);
              if (!event.defaultPrevented) onActivate();
            }}
            onBlur={(event) => {
              dropProps.onBlur?.(event);
              setValidationMessage("");
            }}
          /></TooltipHint>
          <select
            className="ui-fill-in-the-blank__form-select"
            name={slot.id}
            value={value}
            required={slot.required}
            disabled={slotDisabled}
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => onChange(event.currentTarget.value)}
            onInvalid={(event) => {
              event.preventDefault();
              if (!isFirstInvalidControl(event.currentTarget)) { setValidationMessage(""); return; }
              onActivate();
              setValidationMessage(event.currentTarget.validationMessage);
              controlRef.current?.focus();
            }}
          >
            <option value="" />
            {slot.options?.map((option) => (
              <option
                key={option.value}
                value={option.value}
                disabled={Boolean(
                  option.disabled ||
                  (option.value !== value && unavailable(option)),
                )}
              >
                {option.label}
              </option>
            ))}
          </select>
        </>
      ) : (
        <Select.Root
          name={slot.id}
          required={slot.required}
          value={value || null}
          onValueChange={(next) => onChange(next ?? "")}
          disabled={slotDisabled}
        >
          <Select.Trigger
            {...feedback}
            ref={setRef}
            className="ui-fill-in-the-blank__select"
            onFocus={onActivate}
          >
            {selectedOption ? <Kbd aria-hidden="true">{optionKey(selectedOption, selectedIndex)}</Kbd> : null}
            <span>{value ? selectedLabel : (slot.placeholder ?? "")}</span>
            <Select.Icon />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                {slot.options?.map((option) => (
                  <Select.Item
                    key={option.value}
                    value={option.value}
                    disabled={option.value !== value && unavailable(option)}
                  >
                    <Select.ItemText><Kbd aria-hidden="true">{optionKey(option, slot.options!.indexOf(option))}</Kbd> {option.label}</Select.ItemText>
                    <Select.ItemIndicator />
                  </Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      )}
      {isBank && selectedOption ? <Kbd className="ui-fill-in-the-blank__identity" aria-hidden="true">{optionKey(selectedOption, selectedIndex)}</Kbd> : null}
      {slot.required ? <span className="ui-fill-in-the-blank__required" aria-hidden="true">*</span> : null}
    </span>
  );
}

function ChoiceOption({
  option,
  index,
  used,
  disabled,
  onSelect,
}: {
  option: FillInTheBlankOption;
  index: number;
  used: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const { dragProps, isDragging } = useDragSource({
    id: option.value,
    disabled,
  });
  const spaceActivation = React.useRef(false);
  const { activeId } = useDragDropState();
  return (
    <Button
      {...dragProps}
      type="button"
      variant="subtle"
      className="ui-fill-in-the-blank__option"
      data-used={used || undefined}
      data-dragging={isDragging || undefined}
      data-drag-active={Boolean(activeId) || undefined}
      disabled={disabled}
      onKeyDown={(event) => {
        if (event.key === " ") spaceActivation.current = true;
      }}
      onBlur={() => {
        spaceActivation.current = false;
      }}
      onPointerDown={(event) => {
        spaceActivation.current = false;
        dragProps.onPointerDown?.(event);
      }}
      onClick={(event) => {
        // Space retains Button activation; Enter owns accessible dragging.
        if (!spaceActivation.current) dragProps.onClick?.(event);
        spaceActivation.current = false;
        if (!event.defaultPrevented) onSelect();
      }}
    >
      <Kbd aria-hidden="true">{optionKey(option, index)}</Kbd>
      <span>{option.label}</span>
      <GripVertical className="ui-fill-in-the-blank__grip" aria-hidden="true" />
    </Button>
  );
}

function ChoiceOptions({ layout, label, children }: { layout: FillInTheBlankChoiceLayout; label: string; children: React.ReactNode }) {
  const options = <div className="ui-fill-in-the-blank__options" role="group" aria-label={label}>{children}</div>;
  return layout === "scroll" ? <ScrollArea.Root className="ui-fill-in-the-blank__scroll">
    <ScrollArea.Viewport>{options}</ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="horizontal" keepMounted><ScrollArea.Thumb /></ScrollArea.Scrollbar>
  </ScrollArea.Root> : options;
}

export const FillInTheBlank = React.forwardRef<
  HTMLDivElement,
  FillInTheBlankProps
>(function FillInTheBlank(
  {
    parts,
    values: controlledValues,
    defaultValues,
    onValuesChange,
    disabled = false,
    choicePresentation = "bank",
    variant = "outline",
    choiceLayout = "wrap",
    className,
    children,
    onKeyDown: callerKeyDown,
    ...props
  },
  ref,
) {
  const [internalValues, setInternalValues] =
    React.useState<FillInTheBlankValues>(defaultValues ?? {});
  const values = controlledValues ?? internalValues;
  const slots = parts.filter(
    (part): part is FillInTheBlankSlot => part.type === "slot",
  );
  const choiceSlots = slots.filter((slot) => slot.kind === "choice");
  const [activeChoiceId, setActiveChoiceId] = React.useState(
    () => choiceSlots[0]?.id,
  );
  const choiceRefs = React.useRef<Record<string, HTMLElement | null>>({});
  const activeChoice =
    choiceSlots.find((slot) => slot.id === activeChoiceId && !slot.disabled) ??
    choiceSlots.find((slot) => !slot.disabled) ??
    choiceSlots[0];
  const instanceId = React.useId();
  const statusId = `${instanceId}-status`;
  const hintId = (slot: FillInTheBlankSlot) => `${instanceId}-hint-${slot.id}`;
  const status = slots.some((slot) => slot.status === "incorrect")
    ? "incorrect"
    : slots.length > 0 && slots.every((slot) => slot.status === "correct")
      ? "correct"
      : undefined;
  const used = (value: string) =>
    choiceSlots.some((slot) => values[slot.id] === value);
  const canAssign = (slot: FillInTheBlankSlot, option: FillInTheBlankOption) =>
    option.value !== "" &&
    !disabled &&
    !slot.disabled &&
    !option.disabled &&
    !used(option.value);
  const change = (slot: FillInTheBlankSlot, value: string) => {
    if (disabled || slot.disabled || (values[slot.id] ?? "") === value) return;
    if (slot.kind === "choice" && value !== "") {
      const option = slot.options?.find(
        (candidate) => candidate.value === value,
      );
      if (!option || !canAssign(slot, option)) return;
    }
    const next = { ...values, [slot.id]: value };
    if (controlledValues === undefined) setInternalValues(next);
    onValuesChange?.(next, { id: slot.id, kind: slot.kind });
  };
  const selectOption = (
    slot: FillInTheBlankSlot,
    option: FillInTheBlankOption,
  ) => {
    if (!canAssign(slot, option)) return;
    setActiveChoiceId(slot.id);
    change(slot, option.value);
    choiceRefs.current[slot.id]?.focus();
  };
  const canDrop = (sourceId: string, targetId: string) => {
    const slot = choiceSlots.find((candidate) => candidate.id === targetId);
    const option = slot?.options?.find(
      (candidate) => candidate.value === sourceId,
    );
    return (
      choicePresentation === "bank" &&
      Boolean(slot && option && canAssign(slot, option))
    );
  };
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      choicePresentation !== "bank" ||
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const target = event.target as HTMLElement;
    if (!(target instanceof HTMLElement) || target.isContentEditable) return;
    const control = target.closest<HTMLElement>(
      "[data-choice-slot-control='true']",
    );
    const bankOption = target.closest(".ui-fill-in-the-blank__option");
    if (!bankOption && (!control || !control.matches("input[readonly]"))) return;
    const slot = bankOption ? activeChoice : choiceSlots.find(
      (candidate) =>
        candidate.id ===
        control!
          .closest<HTMLElement>("[data-kind='choice']")
          ?.getAttribute("data-slot-id"),
    );
    if (!slot) return;
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      change(slot, "");
      return;
    }
    const options = slot.options ?? [];
    const index = options.findIndex(
      (option, optionIndex) =>
        optionKey(option, optionIndex).toLowerCase() ===
        event.key.toLowerCase(),
    );
    if (index < 0) return;
    event.preventDefault();
    selectOption(slot, options[index]);
  };
  return (
    <DragDropProvider
      canDrop={canDrop}
      onDrop={(sourceId, targetId) => {
        const slot = choiceSlots.find((candidate) => candidate.id === targetId);
        const option = slot?.options?.find(
          (candidate) => candidate.value === sourceId,
        );
        if (slot && option) selectOption(slot, option);
      }}
    >
      <div
        {...props}
        ref={ref}
        role={props.role ?? "group"}
        className={["ui-fill-in-the-blank", className]
          .filter(Boolean)
          .join(" ")}
        data-variant={variant}
        data-choice-layout={choiceLayout}
        data-disabled={disabled || undefined}
        onKeyDown={(event) => {
          callerKeyDown?.(event);
          handleKeyDown(event);
        }}
      >
        <div className="ui-fill-in-the-blank__sentence">
          {parts.map((part, index) =>
            part.type === "text" ? (
              <span
                key={`text-${index}`}
                className="ui-fill-in-the-blank__text"
                data-punctuation={/^[.,;:!?…]+$/.test(part.text.trim()) || undefined}
              >
                {part.text}
              </span>
            ) : (
              <Slot
                key={part.id}
                slot={part}
                value={values[part.id] ?? ""}
                disabled={disabled}
                choicePresentation={choicePresentation}
                variant={variant}
                active={
                  part.kind === "choice" &&
                  choicePresentation === "bank" &&
                  part.id === activeChoice?.id
                }
                hintId={part.showHint && part.hint ? hintId(part) : undefined}
                statusId={statusId}
                unavailable={(option) =>
                  Boolean(option.disabled || used(option.value))
                }
                onActivate={() => setActiveChoiceId(part.id)}
                setControlRef={(element) => {
                  choiceRefs.current[part.id] = element;
                }}
                onChange={(value) => change(part, value)}
              />
            ),
          )}
        </div>
        {choicePresentation === "bank" &&
        activeChoice &&
        Boolean(activeChoice.options?.length) ? (
          <div
            className="ui-fill-in-the-blank__bank"
            data-active-slot={activeChoice.id}
          >
            <Separator className="ui-fill-in-the-blank__separator" />
            <ChoiceOptions layout={choiceLayout} label={`Answer options for ${activeChoice.label}`}>
              {activeChoice.options?.map((option, index) => (
                <ChoiceOption
                  key={option.value}
                  option={option}
                  index={index}
                  used={used(option.value)}
                  disabled={!canAssign(activeChoice, option)}
                  onSelect={() => selectOption(activeChoice, option)}
                />
              ))}
            </ChoiceOptions>
          </div>
        ) : null}
        {children ? (
          <div className="ui-fill-in-the-blank__actions">{children}</div>
        ) : null}
        {status || slots.some((slot) => slot.showHint && slot.hint) ? (
          <div className="ui-fill-in-the-blank__feedback" data-status={status}>
            {status ? (
              <span
                id={statusId}
                className="ui-fill-in-the-blank__status"
                role="status"
              >
                {status === "correct" ? (
                  <CircleCheck aria-hidden="true" />
                ) : (
                  <CircleX aria-hidden="true" />
                )}
                {status === "correct" ? "Correct" : "Try another answer"}
              </span>
            ) : null}
            {slots
              .filter((slot) => slot.showHint && slot.hint)
              .map((slot) => (
                <span
                  key={slot.id}
                  id={hintId(slot)}
                  className="ui-fill-in-the-blank__hint"
                >
                  {slot.hint}
                </span>
              ))}
          </div>
        ) : null}
      </div>
    </DragDropProvider>
  );
});

FillInTheBlank.displayName = "FillInTheBlank";
