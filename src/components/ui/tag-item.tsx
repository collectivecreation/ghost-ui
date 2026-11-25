"use client";

import * as React from "react";
import { ArrowUp, Check, Plus, X } from "lucide-react";
import { Button, IconButton, type ButtonProps } from "./button";
import { InputGroup } from "./input-group";
import type { InputProps } from "./input";
import { SelectionCheckboxItem, SelectionRadioItem, useFormReset, useOptionalSelectionItemContext } from "./internal/selection-group";
import "./tag-item.css";

export type TagItemProps = React.ComponentPropsWithoutRef<"span"> & {
  size?: "xs" | "sm" | "base";
  variant?: "filled" | "outline" | "subtle" | "underline";
  removeVisibility?: "always" | "hover";
};

const Label = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(function TagItemLabel({ className, ...props }, ref) {
  return <span {...props} ref={ref} className={["ui-tag-item__label", className].filter(Boolean).join(" ")} />;
});
Label.displayName = "TagItem.Label";

function labelText(children: React.ReactNode): React.ReactNode {
  return React.Children.map(children, child => {
    if (typeof child === "string" || typeof child === "number") return <Label>{child}</Label>;
    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment) {
      return React.cloneElement(child, {}, labelText(child.props.children));
    }
    return child;
  });
}

const TagItemBase = React.forwardRef<HTMLSpanElement, TagItemProps>(function TagItem({ className, size = "base", variant = "filled", removeVisibility = "hover", children, ...props }, ref) {
  return <span {...props} ref={ref} data-size={size} data-variant={variant} data-remove-display={removeVisibility} className={["ui-tag-item", variant === "subtle" && "ui-input-surface", className].filter(Boolean).join(" ")}>{labelText(children)}</span>;
});
TagItemBase.displayName = "TagItem";

export type TagItemRemoveProps = Omit<React.ComponentProps<typeof IconButton>, "icon" | "aria-label" | "children"> & { "aria-label": string; children?: React.ReactNode };
const Remove = React.forwardRef<HTMLButtonElement, TagItemRemoveProps>(function TagItemRemove({ className, type = "button", children = <X aria-hidden="true" />, ...props }, ref) {
  return <IconButton variant="ghost" size="icon-xs" {...props} ref={ref} type={type} className={["ui-tag-item__remove", className].filter(Boolean).join(" ")} icon={children} />;
});
Remove.displayName = "TagItem.Remove";

const Icon = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(function TagItemIcon({ className, ...props }, ref) {
  return <span aria-hidden="true" {...props} ref={ref} className={["ui-tag-item__icon", className].filter(Boolean).join(" ")} />;
});
Icon.displayName = "TagItem.Icon";

export type TagItemActionProps = Omit<ButtonProps, "variant" | "size" | "shape" | "asChild">;
const Action = React.forwardRef<HTMLButtonElement, TagItemActionProps>(function TagItemAction({ type = "button", ...props }, ref) {
  return <Button {...props} ref={ref} type={type} variant="outline" size="base" />;
});
Action.displayName = "TagItem.Action";

export type TagItemSelectableProps = TagItemProps & Pick<React.ComponentPropsWithoutRef<typeof SelectionCheckboxItem>,
  "checked" | "defaultChecked" | "onCheckedChange" | "readOnly" | "name" | "form" | "required"> & {
  value?: string;
  disabled?: boolean;
  indicator?: "check" | "plus" | "none";
  indicatorPlacement?: "leading" | "trailing";
  onRemove?: () => void;
  removeLabel?: string;
};

const Selectable = React.forwardRef<HTMLSpanElement, TagItemSelectableProps>(function TagItemSelectable({
  value, disabled, readOnly, checked, defaultChecked, onCheckedChange, name, form, required,
  size, variant = "filled", indicator = "plus", indicatorPlacement = "leading",
  onRemove, removeLabel, removeVisibility = "hover", className, children, ...props
}, ref) {
  const selection = useOptionalSelectionItemContext();
  const [standaloneChecked, setStandaloneChecked] = React.useState(defaultChecked ?? false);
  const initialChecked = React.useRef(defaultChecked ?? false);
  const controlRef = React.useRef<HTMLSpanElement | null>(null);
  useFormReset(controlRef, form, React.useCallback(() => {
    if (checked === undefined) setStandaloneChecked(initialChecked.current);
  }, [checked]), !selection);
  if (selection && value === undefined) throw new Error("A grouped TagItem.Selectable requires a value.");
  const unavailable = disabled || selection?.disabled;
  const locked = readOnly || selection?.readOnly;
  const itemProps = {
    ...props, value, ref: (node: HTMLSpanElement | null) => {
      controlRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }, disabled: unavailable || Boolean(selection && value !== undefined && selection.atLimit(value)), readOnly: locked,
    name: selection ? selection.name : name, form: selection ? selection.form : form,
    required: selection ? selection.required : required,
    ...(!selection ? {
      checked: checked ?? standaloneChecked,
      onCheckedChange: (next: boolean, details: Parameters<NonNullable<TagItemSelectableProps["onCheckedChange"]>>[1]) => {
        onCheckedChange?.(next, details);
        if (!details.isCanceled && checked === undefined) setStandaloneChecked(next);
      },
    } : {}),
    className: ["ui-tag-item__selectable", className].filter(Boolean).join(" "),
    "data-indicator": indicator, "data-indicator-placement": indicatorPlacement,
    render: onRemove ? <span /> : <TagItemBase size={size} variant={variant} />,
  };
  const marker = indicator !== "none" && <Icon className="ui-tag-item__indicator">
    {indicator === "plus" && <Plus className="ui-tag-item__plus" />}<Check className="ui-tag-item__check" />
  </Icon>;
  const contents = <>{indicatorPlacement === "leading" && marker}<Label>{children}</Label>{indicatorPlacement === "trailing" && marker}</>;
  const control = selection?.type === "single"
    ? <SelectionRadioItem {...itemProps}>{contents}</SelectionRadioItem>
    : <SelectionCheckboxItem {...itemProps}>{contents}</SelectionCheckboxItem>;
  if (!onRemove) return control;
  return <TagItemBase size={size} variant={variant} removeVisibility={removeVisibility} className="ui-tag-item--removable" data-disabled={unavailable || undefined}>
    {control}
    <Remove aria-label={removeLabel ?? `Remove ${value ?? (typeof children === "string" ? children : "tag")}`} disabled={unavailable || locked} onClick={onRemove} />
  </TagItemBase>;
});
Selectable.displayName = "TagItem.Selectable";

export type TagItemInputProps = Omit<InputProps, "variant" | "controlSize" | "onSubmit"> & { onSubmit?: () => void; submitLabel?: string };
const CustomInput = React.forwardRef<HTMLElement, TagItemInputProps>(function TagItemInput({ className, size, onSubmit, submitLabel = "Add option", onKeyDown, ...props }, ref) {
  const merged: InputProps["className"] = typeof className === "function"
    ? state => ["ui-tag-item__input", className(state)].filter(Boolean).join(" ")
    : ["ui-tag-item__input", className].filter(Boolean).join(" ");
  return <InputGroup.Root className="ui-tag-item__entry">
    <InputGroup.Control {...props} ref={ref} className={merged} size={size ?? Math.max(4, String(props.value ?? props.defaultValue ?? props.placeholder ?? "").length)} onKeyDown={event => {
      onKeyDown?.(event);
      if (!onSubmit || props.disabled || props.readOnly || event.defaultPrevented || event.key !== "Enter" || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !event.currentTarget.value.trim()) return;
      event.preventDefault(); onSubmit();
    }} />
    {onSubmit && <InputGroup.Addon><IconButton type="button" variant="ghost" size="icon-xs" aria-label={submitLabel} icon={<ArrowUp aria-hidden="true" />} disabled={props.disabled || props.readOnly || (props.value !== undefined && !String(props.value).trim())} onMouseDown={event => event.preventDefault()} onClick={onSubmit} /></InputGroup.Addon>}
  </InputGroup.Root>;
});
CustomInput.displayName = "TagItem.Input";

export const TagItem = Object.assign(TagItemBase, { Selectable, Input: CustomInput, Label, Icon, Remove, Action });
