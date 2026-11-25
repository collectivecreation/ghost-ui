import themePreset from "./theme-preset.json";

/** Neutral palette contract shared by Ghost UI components and host apps. */
export const UI_PALETTES = [
  "neutral",
  "stone",
  "zinc",
  "mauve",
  "olive",
  "mist",
  "taupe",
] as const;

export type UiPalette = (typeof UI_PALETTES)[number];

/** Optional semantic role and radius preset. Neutral remains the default palette. */
export const GHOST_THEME_PRESET = themePreset;

/** Apply a palette to a theme root. Omit the attribute to use Neutral. */
export function setUiPalette(
  palette: UiPalette | undefined,
  root: HTMLElement = document.documentElement,
) {
  if (palette) root.dataset.uiPalette = palette;
  else delete root.dataset.uiPalette;
}
