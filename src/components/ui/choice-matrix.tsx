"use client";

import * as React from "react";
import { Field as BaseField } from "@base-ui/react/field";

import { Checkbox } from "./checkbox";
import { CheckboxGroup } from "./checkbox-group";
import { RadioGroup } from "./radio-group";

import "./choice-matrix.css";

export interface ChoiceMatrixColumn {
  id: string;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface ChoiceMatrixRow {
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
}

export type ChoiceMatrixRadioValue = Record<string, string | undefined>;
export type ChoiceMatrixCheckboxValue = Record<string, readonly string[]>;

interface ChoiceMatrixBaseProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  columns: readonly ChoiceMatrixColumn[];
  rows: readonly ChoiceMatrixRow[];
  name?: string;
  form?: string;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  label?: React.ReactNode;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

export interface ChoiceMatrixRadioProps extends ChoiceMatrixBaseProps {
  selection: "radio";
  value?: ChoiceMatrixRadioValue;
  defaultValue?: ChoiceMatrixRadioValue;
  onValueChange?: (value: ChoiceMatrixRadioValue) => void;
}

export interface ChoiceMatrixCheckboxProps extends ChoiceMatrixBaseProps {
  selection: "checkbox";
  value?: ChoiceMatrixCheckboxValue;
  defaultValue?: ChoiceMatrixCheckboxValue;
  onValueChange?: (value: ChoiceMatrixCheckboxValue) => void;
}

export type ChoiceMatrixProps = ChoiceMatrixRadioProps | ChoiceMatrixCheckboxProps;

function initialValue(props: ChoiceMatrixProps): ChoiceMatrixRadioValue | ChoiceMatrixCheckboxValue {
  return props.defaultValue ?? {};
}

function radioSelection(value: ChoiceMatrixRadioValue | ChoiceMatrixCheckboxValue, rowId: string) {
  const selected = value[rowId];
  return typeof selected === "string" ? selected : undefined;
}

function checkboxSelection(value: ChoiceMatrixRadioValue | ChoiceMatrixCheckboxValue, rowId: string) {
  const selected = value[rowId];
  return Array.isArray(selected) ? selected : [];
}

function rowLabelText(label: React.ReactNode, fallback: string) {
  if (typeof label === "string" || typeof label === "number") return String(label);
  return fallback;
}

function rowIsIncomplete(
  selection: ChoiceMatrixProps["selection"],
  value: ChoiceMatrixRadioValue | ChoiceMatrixCheckboxValue,
  rowId: string,
  columns: readonly ChoiceMatrixColumn[],
) {
  const available = columns.filter(column => !column.disabled).map(column => column.id);
  return selection === "radio" ? !available.includes(radioSelection(value, rowId) ?? "") : !checkboxSelection(value, rowId).some(id => available.includes(id));
}

export const ChoiceMatrix = React.forwardRef<HTMLDivElement, ChoiceMatrixProps>(function ChoiceMatrix(props, ref) {
  const {
    columns,
    rows,
    name,
    form,
    disabled = false,
    required = false,
    invalid = false,
    label,
    className,
    selection,
    value,
    defaultValue,
    onValueChange,
    ...rootProps
  } = props;
  const [internalValue, setInternalValue] = React.useState<ChoiceMatrixRadioValue | ChoiceMatrixCheckboxValue>(() => initialValue(props));
  const currentValue = value ?? internalValue;
  const headingId = React.useId();
  const rootClassName = ["ui-choice-matrix", className].filter(Boolean).join(" ");

  const updateValue = (next: ChoiceMatrixRadioValue | ChoiceMatrixCheckboxValue) => {
    setInternalValue(next);
    if (selection === "radio") {
      (onValueChange as ChoiceMatrixRadioProps["onValueChange"])?.(next as ChoiceMatrixRadioValue);
    } else {
      (onValueChange as ChoiceMatrixCheckboxProps["onValueChange"])?.(next as ChoiceMatrixCheckboxValue);
    }
  };

  const updateRadio = (rowId: string, next: string) => {
    updateValue({ ...currentValue, [rowId]: next } as ChoiceMatrixRadioValue);
  };

  const updateCheckbox = (rowId: string, next: readonly string[]) => {
    updateValue({ ...currentValue, [rowId]: [...next] } as ChoiceMatrixCheckboxValue);
  };

  return (
    <div
      {...rootProps}
      ref={ref}
      className={rootClassName}
      style={{ ...rootProps.style, "--choice-matrix-column-count": columns.length } as React.CSSProperties}
      data-selection={selection}
      data-column-count={columns.length}
      data-invalid={invalid ? "true" : undefined}
      data-required={required ? "true" : undefined}
      role="table"
      aria-labelledby={rootProps["aria-labelledby"] ?? (label ? headingId : undefined)}
    >
      <div className="ui-choice-matrix__header" role="row">
        <div className="ui-choice-matrix__label-cell" role="columnheader">
          <span id={headingId}>{label ?? "Choice"}</span>
        </div>
        {columns.map((column) => (
          <div className="ui-choice-matrix__column-cell" role="columnheader" key={column.id}>
            {column.label}
          </div>
        ))}
      </div>
      {rows.length === 0 || columns.length === 0 ? (
        <div className="ui-choice-matrix__empty" role="row">
          <span role="cell">No choices available.</span>
        </div>
      ) : rows.map((row) => {
        const rowLabelId = `${headingId}-${row.id}-label`;
        const rowDescriptionId = `${headingId}-${row.id}-description`;
        const rowDisabled = disabled || row.disabled;
        const incomplete = required && !rowDisabled && rowIsIncomplete(selection, currentValue, row.id, columns);
        const rowName = name ? `${name}[${row.id}]` : undefined;
        const rowText = rowLabelText(row.label, row.id);
        return (
          <div
            className="ui-choice-matrix__row"
            data-disabled={rowDisabled ? "true" : undefined}
            data-incomplete={incomplete ? "true" : undefined}
            role="row"
            key={row.id}
          >
            <div className="ui-choice-matrix__label-cell" role="rowheader">
              <span id={rowLabelId}>{row.label}</span>
              {row.description ? <span className="ui-choice-matrix__description" id={rowDescriptionId}>{row.description}</span> : null}
            </div>
            <div className="ui-choice-matrix__answer-cell" role="cell" aria-colspan={Math.max(1, columns.length)}>
            {selection === "radio" ? (
              <RadioGroup
                aria-labelledby={rowLabelId}
                aria-describedby={row.description ? rowDescriptionId : undefined}
                aria-invalid={invalid && (!required || incomplete) ? true : undefined}
                className="ui-choice-matrix__options"
                disabled={rowDisabled}
                required={required}
                name={rowName}
                form={form}
                value={radioSelection(currentValue, row.id) ?? ""}
                onValueChange={(next) => updateRadio(row.id, next)}
              >
                {columns.map((column) => {
                  const choiceId = `${headingId}-${row.id}-${column.id}`;
                  const choiceDisabled = rowDisabled || column.disabled;
                  return (
                    <BaseField.Root render={<RadioGroup.Row />} className="ui-choice-matrix__choice" data-disabled={choiceDisabled ? "true" : undefined} key={column.id}>
                      <RadioGroup.Item
                        id={choiceId}
                        aria-labelledby=""
                        aria-label={`${rowText}: ${rowLabelText(column.label, column.id)}`}
                        disabled={choiceDisabled}
                        value={column.id}
                      >
                        <RadioGroup.Indicator />
                      </RadioGroup.Item>
                      <span className="ui-sr-only">{column.label}</span>
                    </BaseField.Root>
                  );
                })}
              </RadioGroup>
            ) : (
              <CheckboxGroup
                aria-labelledby={rowLabelId}
                aria-describedby={row.description ? rowDescriptionId : undefined}
                aria-invalid={invalid && (!required || incomplete) ? true : undefined}
                aria-required={required ? true : undefined}
                className="ui-choice-matrix__options"
                disabled={rowDisabled}
                value={checkboxSelection(currentValue, row.id)}
                onValueChange={(next) => updateCheckbox(row.id, next)}
              >
                {columns.map((column) => {
                  const choiceId = `${headingId}-${row.id}-${column.id}`;
                  const choiceDisabled = rowDisabled || column.disabled;
                  return (
                    <BaseField.Root render={<Checkbox.Row />} className="ui-choice-matrix__choice" data-disabled={choiceDisabled ? "true" : undefined} key={column.id}>
                      <Checkbox.Root
                        id={choiceId}
                        aria-labelledby=""
                        aria-label={`${rowText}: ${rowLabelText(column.label, column.id)}`}
                        disabled={choiceDisabled}
                        required={incomplete && column.id === columns.find(candidate => !candidate.disabled)?.id}
                        form={form}
                        name={rowName}
                        value={column.id}
                      >
                        <Checkbox.Indicator />
                      </Checkbox.Root>
                      <span className="ui-sr-only">{column.label}</span>
                    </BaseField.Root>
                  );
                })}
              </CheckboxGroup>
            )}
            </div>
          </div>
        );
      })}
    </div>
  );
});

export type { ChoiceMatrixBaseProps };
