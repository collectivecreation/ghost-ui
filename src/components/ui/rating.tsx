"use client";

import * as React from "react";
import { Field as BaseField } from "@base-ui/react/field";
import type { RadioGroupChangeEventDetails, RadioGroupProps } from "@base-ui/react/radio-group";
import { RadioGroup } from "./radio-group";
import { Tooltip, TooltipContent } from "./tooltip";
import { styled } from "./base-styled";
import "./rating.css";

export type RatingVariant = "star" | "number" | "custom" | "emoji" | "nps" | "linear" | "opinion" | "csat";
export type RatingStyle = "ghost" | "outline";

export interface RatingOption {
  value: number;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RatingProps extends Omit<RadioGroupProps<number>, "value" | "defaultValue" | "onValueChange" | "children"> {
  variant?: RatingVariant;
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null, eventDetails: RadioGroupChangeEventDetails) => void;
  options?: readonly RatingOption[];
  icon?: React.ReactNode;
  renderIcon?: (option: RatingOption, state: { selected: boolean; previewed: boolean }) => React.ReactNode;
  /** Half increments apply to the built-in star/custom scales; explicit options stay authoritative. */
  precision?: 1 | 0.5;
  /** Opt into inline feedback. By default, each option shows its description in a Tooltip. */
  showDescription?: boolean;
  startLabel?: React.ReactNode;
  endLabel?: React.ReactNode;
  appearance?: RatingStyle;
  getDescription?: (option: RatingOption) => React.ReactNode;
  className?: string;
}

const OptionRow = /* @__PURE__ */ styled("label", "ui-rating-option");
const Glyph = /* @__PURE__ */ styled("span", "ui-rating-glyph");
// Lucide's rounded Star and Heart contours.
const STAR_PATH = "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z";
const HEART_PATH = "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5";
const starDescriptions = ["Poor", "Fair", "Okay", "Good", "Excellent"];
const emojiOptions = ["🙁", "😕", "😐", "🙂", "😄"];
const opinionDescriptions = ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"];
const csatDescriptions = ["Very dissatisfied", "Dissatisfied", "Neutral", "Satisfied", "Very satisfied"];
const linearDescriptions = ["Not confident", "A little confident", "Somewhat confident", "Moderately confident", "Fairly confident", "Confident", "Very confident"];

function optionsForVariant(variant: RatingVariant, options?: readonly RatingOption[]): RatingOption[] {
  if (options !== undefined) {
    const seen = new Set<number>();
    return options.filter(option => {
      if (!Number.isFinite(option.value) || seen.has(option.value)) return false;
      seen.add(option.value);
      return true;
    });
  }
  if (variant === "nps") return Array.from({ length: 11 }, (_, value) => ({ value, label: String(value) }));
  if (variant === "linear") return linearDescriptions.map((description, index) => ({ value: index + 1, label: String(index + 1), description }));
  if (variant === "opinion") return opinionDescriptions.map((description, index) => ({ value: index + 1, label: String(index + 1), description }));
  if (variant === "csat") return csatDescriptions.map((description, index) => ({ value: index + 1, label: emojiOptions[index], description }));
  if (variant === "emoji") return emojiOptions.map((emoji, index) => ({ value: index + 1, label: emoji, description: starDescriptions[index] }));
  return starDescriptions.map((description, index) => ({ value: index + 1, label: String(index + 1), description }));
}

function optionDescription(option: RatingOption, variant: RatingVariant): string {
  if (option.description) return option.description;
  if (variant === "nps") return option.value === 0 ? "Not at all likely" : option.value === 10 ? "Extremely likely" : `${option.value} out of 10`;
  return starDescriptions[option.value - 1] ?? option.label;
}

function renderDefaultIcon(variant: RatingVariant, option: RatingOption) {
  if (variant === "emoji" || variant === "number" || variant === "nps" || variant === "linear" || variant === "opinion") return option.label;
  if (variant === "custom") return <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={HEART_PATH} /></svg>;
  if (variant === "csat") return option.label;
  return <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={STAR_PATH} /></svg>;
}

const RatingRoot = React.forwardRef<HTMLDivElement, RatingProps>(function RatingRoot({
  variant = "star", value, defaultValue = null, onValueChange, options, icon, renderIcon,
  precision = 1, showDescription = false, startLabel, endLabel, appearance = "ghost", getDescription,
  className, disabled, readOnly, required, name, form, ...groupProps
}, ref) {
  const anchorsId = React.useId();
  const descriptionId = React.useId();
  const cumulative = variant === "star" || variant === "custom";
  const half = cumulative && precision === 0.5 && options === undefined;
  const isScale = variant === "nps" || variant === "linear" || variant === "opinion";
  const endpoints = variant === "nps" ? ["Not at all likely", "Extremely likely"] : variant === "opinion" ? ["Strongly disagree", "Strongly agree"] : variant === "linear" ? ["Not confident", "Very confident"] : [];
  const firstLabel = startLabel === undefined ? endpoints[0] : startLabel;
  const lastLabel = endLabel === undefined ? endpoints[1] : endLabel;
  const hasAnchors = isScale && (firstLabel != null || lastLabel != null);
  const cells = React.useMemo(() => optionsForVariant(variant, options).map(option => half ? [
    { ...option, value: option.value - 0.5, label: `${option.value - 0.5} out of 5`, description: `${option.value - 0.5} out of 5` },
    { ...option, label: `${option.value} out of 5` },
  ] : [option]), [variant, options, half]);
  const optionList = cells.flat();
  const controlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = React.useState<number | null>(defaultValue);
  const [hoveredValue, setHoveredValue] = React.useState<number | null>(null);
  const [focusedValue, setFocusedValue] = React.useState<number | null>(null);
  const rawValue = controlled ? value : uncontrolledValue;
  const selectedValue = optionList.some(option => option.value === rawValue) ? rawValue : null;
  const previewValue = disabled || readOnly ? null : hoveredValue ?? focusedValue;
  const displayValue = optionList.some(option => option.value === previewValue && !option.disabled) ? previewValue : selectedValue;
  const selectedOption = optionList.find(option => option.value === displayValue);
  const descriptionFor = (option: RatingOption) => getDescription ? getDescription(option) : optionDescription(option, variant);
  const classes = ["ui-rating", `ui-rating--${variant}`, `ui-rating--${appearance}`, className].filter(Boolean).join(" ");

  return (
    <div ref={ref} className={classes} data-variant={variant} data-appearance={appearance} data-layout={isScale ? "scale" : undefined} data-precision={half ? "half" : undefined} data-readonly={readOnly ? "true" : undefined} data-unanswered={selectedValue == null ? "true" : undefined} onPointerLeave={() => setHoveredValue(null)}>
      <div className="ui-rating-content">
        <RadioGroup {...groupProps} value={selectedValue} onValueChange={(nextValue, details) => {
          if (!controlled) setUncontrolledValue(nextValue);
          onValueChange?.(nextValue, details);
        }} disabled={disabled} readOnly={readOnly} required={required} name={name} form={form} className="ui-rating-group"
          aria-label={groupProps["aria-label"] ?? `${variant} rating`}
          aria-describedby={[groupProps["aria-describedby"], hasAnchors ? anchorsId : null, showDescription ? descriptionId : null].filter(Boolean).join(" ") || undefined}>
          {cells.map(cell => <span className="ui-rating-cell" key={cell[0].value}>
            {cell.map((option, index) => {
              const selected = selectedValue === option.value;
              const previewed = displayValue === option.value;
              const active = displayValue != null && (cumulative ? option.value <= displayValue : option.value === displayValue);
              const description = descriptionFor(option);
              const radio = <RadioGroup.Item aria-labelledby="" value={option.value} disabled={option.disabled}
                aria-label={variant === "emoji" || variant === "csat" ? option.description ?? option.label : option.label}
                aria-description={typeof description === "string" ? description : option.description}
                className="ui-rating-radio"><RadioGroup.Indicator /></RadioGroup.Item>;
              let glyph = renderIcon ? renderIcon(option, { selected, previewed }) : variant === "custom" && icon != null ? icon : renderDefaultIcon(variant, option);
              if (React.isValidElement(glyph)) glyph = React.cloneElement(glyph, { "aria-hidden": true } as Record<string, unknown>);
              return <BaseField.Root render={<OptionRow />} key={option.value} data-rating-option="true" data-half={half ? (index === 0 ? "start" : "end") : undefined}
                data-active={active ? "true" : undefined} data-selected={selected ? "true" : undefined} data-previewed={previewed ? "true" : undefined} data-disabled={option.disabled || disabled ? "true" : undefined}
                onPointerEnter={() => { if (!disabled && !readOnly && !option.disabled) setHoveredValue(option.value); }}
                onFocus={() => { if (!disabled && !readOnly && !option.disabled) { setHoveredValue(null); setFocusedValue(option.value); } }} onBlur={() => setFocusedValue(null)}>
                {showDescription || disabled || option.disabled || description == null ? radio : <Tooltip.Root><Tooltip.Trigger render={radio} /><TooltipContent side="bottom">{description}</TooltipContent></Tooltip.Root>}
                <Glyph aria-hidden="true"><span className="ui-rating-glyph-content">{glyph}</span></Glyph>
              </BaseField.Root>;
            })}
          </span>)}
        </RadioGroup>
        {showDescription ? <span id={descriptionId} className="ui-rating-description" aria-live="polite">{selectedOption ? descriptionFor(selectedOption) : "Not rated"}</span> : null}
      </div>
      {hasAnchors ? <div id={anchorsId} className="ui-rating-anchors"><span>{firstLabel}</span><span>{lastLabel}</span></div> : null}
    </div>
  );
});

export const Rating = {
  Root: RatingRoot,
  /** @deprecated Root generates options. Customize them through options and icon. */
  Option: OptionRow,
  /** @deprecated Use Root's icon property for custom glyphs. */
  Glyph,
};
