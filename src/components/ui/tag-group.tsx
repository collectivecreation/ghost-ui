"use client";

import * as React from "react";
import { SelectionGroup, type SelectionGroupProps } from "./internal/selection-group";
import { TagItem, type TagItemProps, type TagItemSelectableProps, type TagItemInputProps } from "./tag-item";
import "./tag-group.css";

type MultipleProps = Extract<SelectionGroupProps, { type: "multiple" }>;
type SingleProps = Extract<SelectionGroupProps, { type?: "single" }>;
export type TagGroupProps = ({ type?: "multiple" } & Omit<MultipleProps, "type"> | { type: "single" } & Omit<SingleProps, "type">) & { layout?: "wrap" | "scroll"; variant?: TagItemProps["variant"] };
export type TagGroupItemProps = Omit<TagItemSelectableProps, "value" | "checked" | "defaultChecked" | "onCheckedChange" | "name" | "form" | "required" | "readOnly"> & { value: string };
const VariantContext = React.createContext<TagItemProps["variant"]>("outline");
const Root = React.forwardRef<HTMLDivElement, TagGroupProps>(function TagGroupRoot({ layout = "wrap", variant = "outline", ...props }, ref) {
  const className = ["ui-tag-group", props.className].filter(Boolean).join(" ");
  return <VariantContext.Provider value={variant}>{props.type === "single" ? <SelectionGroup {...props} ref={ref} data-layout={layout} className={className} /> : <SelectionGroup {...props} type="multiple" ref={ref} data-layout={layout} className={className} />}</VariantContext.Provider>;
});
const Item = React.forwardRef<HTMLSpanElement, TagGroupItemProps>(function TagGroupItem({ size = "base", variant, indicator = "check", removeVisibility = "hover", ...props }, ref) {
  const groupVariant = React.useContext(VariantContext);
  return <TagItem.Selectable {...props} ref={ref} size={size} variant={variant ?? groupVariant} indicator={indicator} removeVisibility={removeVisibility} />;
});
Item.displayName = "TagGroup.Item";
export type TagGroupInputProps = TagItemInputProps;
export const TagGroup = Object.assign(Root, { Root, Item, Input: TagItem.Input });
export { TagItem };
export type { TagItemProps } from "./tag-item";
