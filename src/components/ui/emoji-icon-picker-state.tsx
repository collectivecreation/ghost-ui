"use client";

import * as React from "react";
import type { Combobox } from "@base-ui/react/combobox";
import {
  createEmojiIconCatalog,
  groupEmojiIcons,
  resolveEmojiIcon,
  searchEmojiIconCatalog,
  type EmojiIconCatalog,
  type EmojiIconItem,
  type EmojiIconSelection,
  type EmojiIconSearchOptions,
  type EmojiIconTone,
  type ResolvedEmojiIcon,
} from "../../lib/emoji-icon-picker";

export interface EmojiIconCategory {
  id: string;
  label: string;
}
export interface EmojiIconPickerOptions<M = unknown> {
  items?: readonly EmojiIconItem<M>[];
  catalog?: EmojiIconCatalog<M>;
  categories?: readonly EmojiIconCategory[];
  value?: EmojiIconSelection | null;
  defaultValue?: EmojiIconSelection | null;
  onValueChange?: (
    value: EmojiIconSelection | null,
    item: ResolvedEmojiIcon<M> | null,
  ) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  category?: string | null;
  defaultCategory?: string | null;
  onCategoryChange?: (category: string | null) => void;
  tone?: EmojiIconTone;
  defaultTone?: EmojiIconTone;
  onToneChange?: (tone: EmojiIconTone) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  inline?: boolean;
  closeOnSelect?: boolean;
  disabled?: boolean;
  columns?: number;
  virtualized?: boolean;
  status?: "ready" | "loading" | "error";
  filter?: EmojiIconSearchOptions<M>["filter"];
  score?: EmojiIconSearchOptions<M>["score"];
}

const emptyItems: readonly EmojiIconItem[] = [];
const emptyCategories: readonly EmojiIconCategory[] = [];
function useValue<T>(
  value: T | undefined,
  initial: T,
  onChange?: (value: T) => void,
) {
  const [local, setLocal] = React.useState(initial);
  const current = value === undefined ? local : value;
  const set = React.useCallback(
    (next: T) => {
      if (value === undefined) setLocal(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

/** React state only. No styling, browser probes, persistence, or automatic data loading. */
export function useEmojiIconPicker<M = unknown>(
  options: EmojiIconPickerOptions<M>,
) {
  const {
    items = emptyItems as readonly EmojiIconItem<M>[],
    categories = emptyCategories,
    inline = false,
    closeOnSelect = true,
    disabled = false,
    virtualized = false,
    status = "ready",
  } = options;
  const catalog = React.useMemo(
    () =>
      options.catalog ??
      createEmojiIconCatalog(
        items,
        categories.map((group) => group.id),
      ),
    [options.catalog, items, categories],
  );
  const [value, setValue] = useValue(
    options.value,
    options.defaultValue ?? null,
  );
  const [query, updateQuery] = useValue(
    options.query,
    options.defaultQuery ?? "",
    options.onQueryChange,
  );
  const [category, updateCategory] = useValue(
    options.category,
    options.defaultCategory ?? null,
    options.onCategoryChange,
  );
  const [tone, updateTone] = useValue(
    options.tone,
    options.defaultTone ?? 0,
    options.onToneChange,
  );
  const [open, updateOpen] = useValue(
    options.open,
    options.defaultOpen ?? false,
    options.onOpenChange,
  );
  const [active, setActive] = React.useState<{
    id: string;
    index: number;
    keyboard: boolean;
  } | null>(null);
  const [hoveredId, setHoveredItem] = React.useState<string | null>(null);
  const scrollToItem = React.useRef<((index: number) => void) | null>(null);
  const ordered = React.useMemo(
    () =>
      groupEmojiIcons(catalog.items, catalog.categories).flatMap(
        (group) => group.items,
      ),
    [catalog],
  );
  const availableCategories = React.useMemo(
    () =>
      catalog.categories.flatMap((id) => {
        if (
          !catalog.items.some(
            (item) =>
              (item.category === id || item.categories?.includes(id)) &&
              (!options.filter || options.filter(item)),
          )
        )
          return [];
        return [
          {
            id,
            label: categories.find((group) => group.id === id)?.label ?? id,
          },
        ];
      }),
    [catalog, categories, options.filter],
  );
  const availableItems = React.useMemo(
    () => ordered.filter((item) => !options.filter || options.filter(item)),
    [ordered, options.filter],
  );
  const activeCategory = availableCategories.some(
    (group) => group.id === category,
  )
    ? category
    : null;
  // Controlled inputs can change without calling the internal event setters.
  React.useEffect(() => {
    setHoveredItem(null);
  }, [query, activeCategory, open, inline, catalog, disabled, status]);
  const visible = React.useMemo(() => {
    if (status !== "ready") return [];
    const results = searchEmojiIconCatalog(catalog, query, {
      category: query.trim() ? undefined : (activeCategory ?? undefined),
      filter: options.filter,
      score: options.score,
    });
    if (query.trim()) return [...results];
    const ids = new Set(results.map((item) => item.id));
    return ordered.filter((item) => ids.has(item.id));
  }, [
    catalog,
    ordered,
    query,
    activeCategory,
    options.filter,
    options.score,
    status,
  ]);
  const selected = value ? resolveEmojiIcon(catalog, value, tone) : null;
  const activeItem =
    active && visible.some((item) => item.id === active.id)
      ? selected?.id === active.id
        ? selected
        : resolveEmojiIcon(catalog, { id: active.id }, tone)
      : null;
  const activeIndex = activeItem
    ? visible.findIndex((item) => item.id === activeItem.id)
    : -1;
  const hoveredItem =
    !disabled && hoveredId && visible.some((item) => item.id === hoveredId)
      ? selected?.id === hoveredId
        ? selected
        : resolveEmojiIcon(catalog, { id: hoveredId }, tone)
      : null;
  const select = React.useCallback(
    (next: EmojiIconSelection | null, nextTone = tone) => {
      if (disabled) return;
      const resolved = next ? resolveEmojiIcon(catalog, next, nextTone) : null;
      if (next && !resolved) return;
      setValue(next);
      options.onValueChange?.(next, resolved);
    },
    [catalog, disabled, setValue, options.onValueChange, tone],
  );
  const setQuery = React.useCallback(
    (next: string) => {
      updateQuery(next);
      setActive(null);
      setHoveredItem(null);
    },
    [updateQuery],
  );
  const setCategory = React.useCallback(
    (next: string | null) => {
      updateCategory(next);
      setQuery("");
    },
    [updateCategory, setQuery],
  );
  const setTone = React.useCallback(
    (next: EmojiIconTone) => {
      updateTone(next);
      if (value?.variantId) select({ id: value.id }, next);
    },
    [updateTone, value, select],
  );
  const setOpen = React.useCallback(
    (next: boolean) => {
      updateOpen(next);
      if (!next) {
        setQuery("");
        updateCategory(null);
        setActive(null);
      }
    },
    [updateOpen, setQuery, updateCategory],
  );
  const comboboxProps: React.ComponentProps<
    typeof Combobox.Root<EmojiIconItem<M>>
  > = {
    grid: true,
    inline,
    open: inline || open,
    disabled,
    virtualized,
    items: ordered,
    filteredItems: visible,
    value: selected ? (catalog.get(selected.id) ?? null) : null,
    inputValue: query,
    onInputValueChange: setQuery,
    isItemEqualToValue: (a, b) => a.id === b.id,
    itemToStringLabel: (item) => item.label,
    itemToStringValue: (item) => item.id,
    onValueChange: (item) => select(item ? (value?.id === item.id ? value : { id: item.id }) : null),
    onOpenChange: (next, details) => {
      if (!next && !closeOnSelect && details.reason === "item-press") {
        details.cancel();
        return;
      }
      setOpen(next);
    },
    onItemHighlighted: (item, details) => {
      setActive((previous) => {
        if (!item) return previous === null ? previous : null;
        const keyboard = details.reason === "keyboard";
        return previous?.id === item.id &&
          previous.index === details.index &&
          previous.keyboard === keyboard
          ? previous
          : { id: item.id, index: details.index, keyboard };
      });
      if (item && details.reason === "keyboard")
        scrollToItem.current?.(details.index);
    },
  };
  return {
    catalog,
    value,
    query,
    category: activeCategory,
    tone,
    open: inline || open,
    inline,
    disabled,
    virtualized,
    status,
    visible,
    availableItems,
    categories: availableCategories,
    selected,
    activeItem,
    hoveredItem,
    setHoveredItem,
    activeIndex,
    keyboard: active?.keyboard ?? false,
    columns: options.columns,
    select,
    setQuery,
    setCategory,
    setTone,
    setOpen,
    scrollToItem,
    comboboxProps,
  };
}

export type EmojiIconPickerState = ReturnType<typeof useEmojiIconPicker>;
export const EmojiIconPickerStateContext =
  /* @__PURE__ */ React.createContext<EmojiIconPickerState | null>(null);
export function useEmojiIconPickerContext() {
  const value = React.useContext(EmojiIconPickerStateContext);
  if (!value)
    throw new Error(
      "EmojiIconPicker parts must be inside EmojiIconPicker.Root",
    );
  return value;
}

/** Optional loading seam. The caller owns fetching, localization and caching. */
export function useEmojiIconCatalog<M = unknown>(
  resolver: (
    signal: AbortSignal,
  ) => EmojiIconCatalog<M> | Promise<EmojiIconCatalog<M>>,
  key?: unknown,
) {
  const [attempt, retry] = React.useReducer((value) => value + 1, 0);
  const [result, setResult] = React.useState<{
    status: "loading" | "ready" | "error";
    catalog?: EmojiIconCatalog<M>;
    error?: unknown;
  }>({ status: "loading" });
  React.useEffect(() => {
    const controller = new AbortController();
    setResult((previous) => ({ status: "loading", catalog: previous.catalog }));
    Promise.resolve()
      .then(() => resolver(controller.signal))
      .then(
        (catalog) => {
          if (!controller.signal.aborted)
            setResult({ status: "ready", catalog });
        },
        (error) => {
          if (!controller.signal.aborted)
            setResult((previous) => ({
              status: "error",
              catalog: previous.catalog,
              error,
            }));
        },
      );
    return () => controller.abort();
  }, [resolver, key, attempt]);
  return { ...result, reload: retry };
}
