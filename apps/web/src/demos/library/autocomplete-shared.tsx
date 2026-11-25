import * as React from "react";
import { Field } from "@/components/ui/field";



export const PLAIN_OPTIONS = [
  "Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Grape",
  "Mango", "Orange", "Peach", "Pear", "Pineapple", "Strawberry",
];

export const MOVIES = ["Arrival", "Before Sunrise", "Moonlight", "Portrait of a Lady on Fire", "Spirited Away", "The Grand Budapest Hotel"];

export const GROUPS = [
  { value: "Fruit", items: ["Apple", "Banana", "Cherry", "Mango"] },
  { value: "Vegetables", items: ["Carrot", "Pepper", "Spinach", "Tomato"] },
  { value: "Grains", items: ["Oats", "Quinoa", "Rice", "Wheat"] },
];

export const COMMANDS = [
  { value: "new-document", label: "New document" },
  { value: "open-file", label: "Open file" },
  { value: "save-file", label: "Save file" },
  { value: "toggle-theme", label: "Toggle theme" },
];

export const GRID_OPTIONS = ["Design", "Engineering", "Finance", "Marketing", "Operations", "People", "Product", "Research", "Sales"];

export const VIRTUAL_OPTIONS = Array.from({ length: 240 }, (_, index) => `Saved search ${String(index + 1).padStart(3, "0")}`);



export function DemoFrame({ children, width = 360 }: { children: React.ReactNode; width?: number }) {
  return <Field.Root fullWidth style={{ width, maxWidth: "100%", minWidth: 0 }}>{children}</Field.Root>;
}
