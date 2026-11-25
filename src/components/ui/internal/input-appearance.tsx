"use client";

import { createContext } from "react";

export type InputSurfaceVariant = "outline" | "subtle";

/** Explicit field presentation only; Base UI continues to own validation. */
export const InputAppearanceContext = createContext<{
  variant?: InputSurfaceVariant;
  disabled?: boolean;
  invalid?: boolean;
}>({});
