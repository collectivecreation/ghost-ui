"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { Checkbox } from "./checkbox";
import { Kbd } from "./kbd";
import { RadioGroup } from "./radio-group";
import { SelectionGroup, SelectionRadioItem, SelectionCheckboxItem, useSelectionItemContext, type SelectionGroupProps } from "./internal/selection-group";
import "./choice-group.css";

export type ChoiceGroupProps = SelectionGroupProps & { layout?: "list" | "grid"; showKeys?: boolean };
export type ChoiceItemProps = React.ComponentPropsWithoutRef<"span"> & { value: string; disabled?: boolean };
type PartsContextValue = { labelId: string; descriptionId: string };
const PartsContext = React.createContext<PartsContextValue | null>(null);
function findPart(node: React.ReactNode, name: string): React.ReactElement<React.ComponentPropsWithoutRef<"span">> | undefined {
  for (const child of React.Children.toArray(node)) {
    if (!React.isValidElement<React.ComponentPropsWithoutRef<"span">>(child)) continue;
    if ((child.type as { displayName?: string }).displayName === `ChoiceGroup.${name}`) return child;
    const nested = findPart(child.props.children, name);
    if (nested) return nested;
  }
}
const EDITABLE = "input,textarea,select,[contenteditable]:not([contenteditable='false']),[role='textbox'],[role='combobox'],[role='menu'],[role='listbox']";
const HIDDEN = '[hidden],[inert],[aria-hidden="true"]';
function isLetterKey(event: KeyboardEvent) {
  return !event.defaultPrevented && !event.repeat && !event.isComposing && event.keyCode !== 229 && !event.altKey && !event.ctrlKey && !event.metaKey && /^[a-z]$/i.test(event.key);
}
function activateLetter(root: HTMLElement, event: Pick<KeyboardEvent, "key" | "preventDefault">) {
  const items = [...root.querySelectorAll<HTMLElement>("[data-choice-item]")].filter(item => item.closest(".ui-choice-group") === root);
  const target = items[event.key.toUpperCase().charCodeAt(0) - 65];
  if (!target || target.getAttribute("aria-disabled") === "true" || target.hasAttribute("data-disabled")) return;
  event.preventDefault(); target.focus(); target.click();
}
const Root = React.forwardRef<HTMLDivElement, ChoiceGroupProps>(function ChoiceGroupRoot({ layout = "list", showKeys = true, className, onKeyDown, ...props }, ref) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const setRef = React.useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === "function") return ref(node);
    if (ref) ref.current = node;
  }, [ref]);
  const shortcutsEnabled = showKeys && !props.disabled && !props.readOnly;
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root || !shortcutsEnabled) return;
    const doc = root.ownerDocument;
    const win = doc.defaultView;
    if (!win) return;
    const onDocumentKeyDown = (event: KeyboardEvent) => {
      if (!isLetterKey(event) || (event.target as Element)?.closest?.(`${EDITABLE},.ui-choice-group`)) return;
      const modal = [...doc.querySelectorAll('[role="dialog"][aria-modal="true"],dialog[open]')].reverse().find(dialog => {
        const rect = dialog.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && !dialog.closest(HIDDEN) && win.getComputedStyle(dialog).visibility !== "hidden";
      });
      let nearest: HTMLElement | undefined;
      let nearestDistance = Infinity;
      for (const group of doc.querySelectorAll<HTMLElement>(".ui-choice-group[data-shortcuts-enabled]")) {
        if (group.closest(HIDDEN) || (modal && !modal.contains(group))) continue;
        const rect = group.getBoundingClientRect();
        if (win.getComputedStyle(group).visibility === "hidden" || rect.width <= 0 || rect.height <= 0 || rect.bottom <= 0 || rect.top >= win.innerHeight || rect.right <= 0 || rect.left >= win.innerWidth) continue;
        const distance = Math.abs((rect.top + rect.bottom) / 2 - win.innerHeight / 2);
        if (distance < nearestDistance) { nearest = group; nearestDistance = distance; }
      }
      // One visible question receives a letter, even when several demos are on screen.
      if (nearest === root) activateLetter(root, event);
    };
    doc.addEventListener("keydown", onDocumentKeyDown);
    return () => doc.removeEventListener("keydown", onDocumentKeyDown);
  }, [shortcutsEnabled]);
  const onGroupKeyDown: React.KeyboardEventHandler<HTMLDivElement> = event => {
    onKeyDown?.(event);
    if (!shortcutsEnabled || !isLetterKey(event.nativeEvent)) return;
    const root = event.currentTarget;
    if ((event.target as Element).closest(".ui-choice-group") !== root || (event.target as Element).closest(EDITABLE)) return;
    activateLetter(root, event);
  };
  return <SelectionGroup {...props} ref={setRef} className={["ui-choice-group", className].filter(Boolean).join(" ")} data-layout={layout} data-show-keys={showKeys} data-shortcuts-enabled={shortcutsEnabled || undefined} onKeyDown={onGroupKeyDown} />;
});
const Item = React.forwardRef<HTMLSpanElement, ChoiceItemProps>(function ChoiceItem({ value, disabled, className, children, ...props }, ref) {
  const selection = useSelectionItemContext();
  const generatedLabelId = React.useId();
  const generatedDescriptionId = React.useId();
  const label = findPart(children, "Label");
  const description = findPart(children, "Description");
  const labelId = label?.props.id ?? generatedLabelId;
  const descriptionId = description?.props.id ?? generatedDescriptionId;
  const itemProps = { value, ref, disabled: disabled || selection.disabled || selection.atLimit(value), name: selection.name, form: selection.form, required: selection.required,
    "aria-labelledby": label ? labelId : undefined, "aria-describedby": description ? descriptionId : undefined,
    ...props, "data-choice-item": "", className: ["ui-choice-item", className].filter(Boolean).join(" ") };
  const contents = <PartsContext.Provider value={{ labelId, descriptionId }}>
    <Kbd size="sm" className="ui-choice-group__key" aria-hidden="true" />
    <span className="ui-choice-group__body">{children}</span>
    <span className="ui-choice-group__indicator" aria-hidden="true">{selection.type === "single"
      ? <RadioGroup.Indicator render={nativeProps => <span {...nativeProps} className="ui-choice-group__check"><Check /></span>} />
      : <Checkbox.Indicator className="ui-choice-group__check"><Check /></Checkbox.Indicator>}</span>
  </PartsContext.Provider>;
  return selection.type === "single" ? <SelectionRadioItem {...itemProps}>{contents}</SelectionRadioItem> : <SelectionCheckboxItem {...itemProps}>{contents}</SelectionCheckboxItem>;
});
Item.displayName = "ChoiceGroup.Item";
function part(slot: "content" | "label" | "description" | "media") {
  const Part = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(function ChoicePart({ className, ...props }, ref) {
    const context = React.useContext(PartsContext);
    const id = slot === "label" ? context?.labelId : slot === "description" ? context?.descriptionId : undefined;
    return <span {...props} id={id ?? props.id} ref={ref} className={[`ui-choice-group__${slot}`, className].filter(Boolean).join(" ")} />;
  });
  Part.displayName = `ChoiceGroup.${slot[0].toUpperCase()}${slot.slice(1)}`;
  return Part;
}
export const ChoiceGroup = Object.assign(Root, { Root, Item, Content: part("content"), Label: part("label"), Description: part("description"), Media: part("media") });
export const ChoiceItem = Item;
