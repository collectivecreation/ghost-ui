"use client";

import * as React from "react";
import {
  Grid2X2,
  Search as SearchIcon,
  SmilePlus as FaceSlightlySmilingPlus,
  X,
  ImageOff,
  Plus,
  ChevronDown,
  ChevronRight,
  Check,
} from "lucide-react";
import { useVirtualizer, defaultRangeExtractor } from "@tanstack/react-virtual";
import { Combobox } from "./combobox";
import { Button, IconButton } from "./button";
import { Input } from "./input";
import { InputGroup } from "./input-group";
import { Tabs as GhostTabs } from "./tabs";
import { Select } from "./select";
import { DropdownMenu } from "./dropdown-menu";
import { Popover } from "./popover";
import { Drawer } from "./drawer";
import { Skeleton } from "./skeleton";
import { EmptyState } from "./empty-state";
import { Kbd } from "./kbd";
import { cn } from "../../lib/utils";
import {
  groupEmojiIcons,
  getFrequentEmojiIcons,
  normalizeEmojiIconAccent,
  resolveEmojiIcon,
  type EmojiIconContent,
  type EmojiIconItem,
  type EmojiIconVariant,
  type EmojiIconTone,
  type EmojiIconUsageRecord,
  type ResolvedEmojiIcon,
} from "../../lib/emoji-icon-picker";
import {
  emojiIconPickerDefaultItems,
  emojiIconPickerDefaultCategories,
} from "../../lib/emoji-icon-picker-defaults";
import {
  EmojiIconPickerStateContext,
  useEmojiIconPicker,
  useEmojiIconPickerContext,
  type EmojiIconCategory,
  type EmojiIconPickerOptions,
  type EmojiIconPickerState,
} from "./emoji-icon-picker-state";
import "./emoji-icon-picker.css";
import { TooltipHint } from "./tooltip";

export type {
  EmojiIconPickerOptions,
  EmojiIconCategory,
} from "./emoji-icon-picker-state";
export type {
  EmojiIconItem,
  EmojiIconSelection,
  EmojiIconContent,
  EmojiIconTone,
  ResolvedEmojiIcon,
} from "../../lib/emoji-icon-picker";
export {
  useEmojiIconPicker,
  useEmojiIconCatalog,
  useEmojiIconPickerContext,
} from "./emoji-icon-picker-state";
export { emojiIconPickerDefaultItems } from "../../lib/emoji-icon-picker-defaults";

export interface EmojiIconPickerAppearance<M = unknown> {
  size?: EmojiIconPickerSize;
  /** Order of the complete body; caller-composed children own their DOM order. */
  searchPlacement?: "top" | "bottom";
  /** Replace any content kind, including native emoji assets, through the same view. */
  renderItem?: (
    item: ResolvedEmojiIcon<M>,
    defaultContent: React.ReactNode,
  ) => React.ReactNode;
  renderIcon?: (
    content: Extract<EmojiIconContent, { type: "icon" }>,
    item: ResolvedEmojiIcon<M>,
  ) => React.ReactNode;
  categoryIcons?: Readonly<Record<string, React.ReactNode>>;
  hoverStyle?: "neutral" | "accent";
  previewStyle?: "neutral" | "gradient";
  /** Explicitly sample native glyphs/images when no validated accent metadata exists. */
  detectAccents?: boolean;
}

export type EmojiIconPickerSize = "base" | "lg" | "touch";
const pickerSizePixels: Record<EmojiIconPickerSize, number> = { base: 32, lg: 40, touch: 44 };
export interface EmojiIconPickerRootProps<M = unknown>
  extends EmojiIconPickerOptions<M>, EmojiIconPickerAppearance<M> {
  children?: React.ReactNode;
  /** Keep an anchored surface when the caller needs Popover-specific composition. */
  mobilePresentation?: "drawer" | "popover";
}
const Appearance = React.createContext<EmojiIconPickerAppearance>({});
const DrawerPresentation = React.createContext(false);
function Root<M = unknown>({
  children,
  mobilePresentation = "drawer",
  renderItem,
  renderIcon,
  categoryIcons,
  hoverStyle,
  previewStyle = "gradient",
  size = "base",
  searchPlacement = "top",
  detectAccents,
  ...options
}: EmojiIconPickerRootProps<M>) {
  const state = useEmojiIconPicker({
    ...options,
    items: options.catalog
      ? options.items
      : (options.items ??
        (emojiIconPickerDefaultItems as readonly EmojiIconItem<M>[])),
    categories:
      options.categories ??
      (options.items || options.catalog
        ? undefined
        : emojiIconPickerDefaultCategories),
  });
  const [drawer, setDrawer] = React.useState(false);
  const openCycle = React.useRef(false);
  const refreshDrawer = React.useCallback(() => {
    setDrawer(mobilePresentation === "drawer" && window.matchMedia?.("(max-width: 639px)").matches === true);
  }, [mobilePresentation]);
  React.useLayoutEffect(() => {
    const media = window.matchMedia?.("(max-width: 639px)");
    const update = () => {
      if (!openCycle.current) setDrawer(mobilePresentation === "drawer" && media?.matches === true);
    };
    update();
    media?.addEventListener("change", update);
    return () => media?.removeEventListener("change", update);
  }, [mobilePresentation]);
  React.useLayoutEffect(() => {
    if (state.open) openCycle.current = true;
  }, [state.open]);
  const changeOpen = React.useCallback((open: boolean) => {
    if (open) openCycle.current = true;
    state.setOpen(open);
  }, [state.setOpen]);
  const completeOpenChange = React.useCallback((open: boolean) => {
    if (!open) {
      openCycle.current = false;
      refreshDrawer();
    }
  }, [refreshDrawer]);
  const appearance = React.useMemo(
    () => ({
      renderItem,
      renderIcon,
      categoryIcons,
      hoverStyle,
      previewStyle,
      searchPlacement,
      detectAccents,
      size,
    }),
    [
      renderItem,
      renderIcon,
      categoryIcons,
      hoverStyle,
      previewStyle,
      searchPlacement,
      detectAccents,
      size,
    ],
  );
  return (
    <EmojiIconPickerStateContext.Provider value={state as EmojiIconPickerState}>
      <Appearance.Provider value={appearance as EmojiIconPickerAppearance}>
        <DrawerPresentation.Provider value={!state.inline && drawer}>
        <Combobox.Root
          {...state.comboboxProps}
          inline
          open
          onOpenChange={(_, details) => details.cancel()}
          onValueChange={(item, details) => {
            state.comboboxProps.onValueChange?.(item, details);
            if (!state.inline && options.closeOnSelect !== false) state.setOpen(false);
          }}
        >
          {state.inline ? children : drawer
            ? <Drawer.Root search open={state.open} onOpenChange={changeOpen} onOpenChangeComplete={completeOpenChange}>{children}</Drawer.Root>
            : <Popover.Root open={state.open} onOpenChange={changeOpen} onOpenChangeComplete={completeOpenChange}>{children}</Popover.Root>}
        </Combobox.Root>
        </DrawerPresentation.Provider>
      </Appearance.Provider>
    </EmojiIconPickerStateContext.Provider>
  );
}

function Picture({ src }: { src: string }) {
  const [failedSource, setFailedSource] = React.useState<string>();
  return failedSource === src ? (
    <ImageOff aria-hidden="true" />
  ) : (
    <img
      src={src}
      alt=""
      draggable={false}
      onError={() => setFailedSource(src)}
    />
  );
}
function ContentIcon({ item }: { item: ResolvedEmojiIcon | null }) {
  const { renderItem, renderIcon } = React.useContext(Appearance);
  if (!item) return <FaceSlightlySmilingPlus aria-hidden="true" />;
  const content = item.content;
  const fallback =
    content.type === "emoji" ? (
      <span aria-hidden="true">{content.text}</span>
    ) : content.type === "image" ? (
      <Picture src={content.src} />
    ) : (
      (renderIcon?.(content, item) ?? (
        <span aria-hidden="true" className="ui-emoji-icon-picker__fallback">
          {item.label.slice(0, 2)}
        </span>
      ))
    );
  return renderItem ? renderItem(item, fallback) : fallback;
}
function useAccent(item: ResolvedEmojiIcon | null, enabled: boolean) {
  const { detectAccents } = React.useContext(Appearance);
  const [detected, setDetected] = React.useState<{
    key: string;
    color: string | null;
  }>();
  const explicit = normalizeEmojiIconAccent(item?.accent);
  const content = item?.content;
  const key =
    content?.type === "emoji"
      ? content.text
      : content?.type === "image"
        ? content.src
        : "";
  React.useEffect(() => {
    if (
      !enabled ||
      explicit ||
      !detectAccents ||
      !content ||
      content.type === "icon"
    )
      return;
    const controller = new AbortController();
    import("../../lib/emoji-icon-picker-accent")
      .then(({ detectEmojiIconAccent }) =>
        detectEmojiIconAccent(
          content.type === "emoji"
            ? { emoji: content.text }
            : { src: content.src },
          { signal: controller.signal },
        ),
      )
      .then((color) => {
        if (!controller.signal.aborted) setDetected({ key, color });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [key, explicit, enabled, detectAccents, content]);
  return explicit ?? (detected?.key === key ? detected.color : null);
}
export interface EmojiIconPickerPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  surface?: "panel" | "inline";
}
const Panel = React.forwardRef<HTMLDivElement, EmojiIconPickerPanelProps>(
  function Panel({ surface = "panel", className, ...props }, ref) {
    const state = useEmojiIconPickerContext();
    const { searchPlacement, size = "base" } = React.useContext(Appearance);
    return (
      <GhostTabs.Root
        {...props}
        ref={ref}
        variant="ghost"
        size="sm"
        width="full"
        value={state.query.trim() ? null : (state.category ?? 0)}
        onValueChange={(value) =>
          state.setCategory(typeof value === "string" ? value : null)
        }
        className={cn("ui-emoji-icon-picker__surface", className)}
        data-surface={surface}
        data-search-placement={searchPlacement}
        data-size={size}
        data-disabled={state.disabled || undefined}
      />
    );
  },
);
const Trigger = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof Popover.Trigger>
>(function Trigger(
  { children, className, "aria-label": label, onKeyDown, ...props },
  ref,
) {
  const { selected, setOpen, disabled } = useEmojiIconPickerContext();
  const appearance = React.useContext(Appearance);
  const drawer = React.useContext(DrawerPresentation);
  const handleKeyDown: NonNullable<React.ComponentPropsWithoutRef<typeof Popover.Trigger>["onKeyDown"]> = event => {
    onKeyDown?.(event);
    if (!event.defaultPrevented && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      setOpen(true);
    }
  };
  const triggerProps = {
    ...props,
    disabled: disabled || props.disabled,
    ref,
    onKeyDown: handleKeyDown,
    className: cn("ui-emoji-icon-picker__trigger", className),
    "data-size": appearance.size ?? "base",
  };
  const labelText = label ?? `Choose emoji or icon${selected ? `: ${selected.label}` : ""}`;
  const content = children ?? <ContentIcon item={selected} />;
  const render = <IconButton variant="ghost" size="icon-sm" aria-label={labelText} icon={content} />;
  return (
    drawer
      ? <Drawer.Trigger {...triggerProps} handle={undefined} aria-label={labelText} render={render}>{content}</Drawer.Trigger>
      : <Popover.Trigger {...triggerProps} aria-label={labelText} render={render}>{content}</Popover.Trigger>
  );
});
export interface EmojiIconPickerPopupProps extends Omit<
  React.ComponentPropsWithoutRef<typeof Popover.Popup>,
  "children"
> {
  children?: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  positionerProps?: Omit<
    React.ComponentPropsWithoutRef<typeof Popover.Positioner>,
    "children"
  >;
}
const Popup = React.forwardRef<HTMLDivElement, EmojiIconPickerPopupProps>(
  function Popup(
    {
      children,
      side = "bottom",
      align = "center",
      sideOffset = 8,
      className,
      positionerProps,
      ...props
    },
    ref,
  ) {
    const drawer = React.useContext(DrawerPresentation);
    const drawerTitleId = React.useId();
    if (drawer) {
      const { style, ...drawerProps } = props;
      return (
        <Drawer.Portal>
          <Drawer.Backdrop forceRender />
          <Drawer.VirtualKeyboardProvider><Drawer.Viewport>
            <Drawer.Popup {...drawerProps} render={undefined} style={typeof style === "function" ? undefined : style} ref={ref} className={cn("ui-emoji-icon-picker__drawer", className)} aria-labelledby={props["aria-labelledby"] ?? (props["aria-label"] ? undefined : drawerTitleId)}>
              <Drawer.Title id={drawerTitleId} className="ui-sr-only">Choose emoji or icon</Drawer.Title>
              <Drawer.Content>
                <Drawer.Core className="ui-emoji-icon-picker__drawer-core">
                  <Panel surface="inline">{children ?? <DefaultParts />}</Panel>
                </Drawer.Core>
              </Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport></Drawer.VirtualKeyboardProvider>
        </Drawer.Portal>
      );
    }
    return (
      <Popover.Portal>
        <Popover.Positioner
          side={side}
          align={align}
          sideOffset={sideOffset}
          {...positionerProps}
        >
          <Popover.Popup
            aria-label="Choose emoji or icon"
            {...props}
            ref={ref}
            className={cn("ui-emoji-icon-picker__popup", className)}
          >
            <Popover.Arrow className="ui-emoji-icon-picker__arrow" />
            <Panel surface="inline">{children ?? <DefaultParts />}</Panel>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    );
  },
);
export interface EmojiIconPickerSearchProps extends Omit<
  React.ComponentPropsWithoutRef<typeof Combobox.Input>,
  "children"
> {
  children?: React.ReactNode;
}
const Search = React.forwardRef<HTMLInputElement, EmojiIconPickerSearchProps>(
  function Search(
    {
      children,
      placeholder = "Search emoji or icons…",
      "aria-label": label = "Search emoji or icons",
      ...props
    },
    ref,
  ) {
    const state = useEmojiIconPickerContext();
    return (
      <Combobox.InputGroup render={<InputGroup.Search />} className="ui-emoji-icon-picker__search">
        <InputGroup.Addon>
          <SearchIcon aria-hidden="true" />
        </InputGroup.Addon>
        <Combobox.Input
          {...props}
          ref={ref}
          placeholder={placeholder}
          aria-label={label}
          render={<Input variant="ghost" controlSize="sm" />}
        />
        {(state.query || children) && (
          <InputGroup.Addon className="ui-emoji-icon-picker__search-actions">
            {state.query && (
              <IconButton
                variant="ghost"
                size="icon-sm"
                aria-label="Clear search"
                onClick={() => state.setQuery("")}
                icon={<X />}
              />
            )}
            {children}
          </InputGroup.Addon>
        )}
      </Combobox.InputGroup>
    );
  },
);
function CategoryTabs({
  allLabel = "All",
  categoryIds,
  renderLabel,
  className,
  ...props
}: Omit<React.ComponentProps<typeof GhostTabs.List>, "children"> & {
  allLabel?: string;
  categoryIds?: readonly string[];
  renderLabel?: (category: EmojiIconCategory) => React.ReactNode;
}) {
  const state = useEmojiIconPickerContext();
  const { categoryIcons } = React.useContext(Appearance);
  const categories = categoryIds
    ? categoryIds.flatMap((id) =>
        state.categories.filter((group) => group.id === id),
      )
    : state.categories;
  if (categories.length < 2) return null;
  return (
    <GhostTabs.List
      {...props}
      aria-label={props["aria-label"] ?? "Categories"}
      className={cn("ui-emoji-icon-picker__tabs", className)}
    >
      <GhostTabs.Tab value={0} disabled={state.disabled} aria-label={allLabel}>
        {categoryIcons ? <Grid2X2 aria-hidden="true" /> : allLabel}
      </GhostTabs.Tab>
      {categories.map((group) => (
        <TooltipHint key={group.id} content={group.label}><GhostTabs.Tab
          value={group.id}
          disabled={state.disabled}
          aria-label={group.label}
        >
          {categoryIcons?.[group.id] ?? renderLabel?.(group) ?? group.label}
        </GhostTabs.Tab></TooltipHint>
      ))}
    </GhostTabs.List>
  );
}
function CategoryPanel({ children }: { children?: React.ReactNode }) {
  const state = useEmojiIconPickerContext();
  if (state.query.trim() || state.categories.length < 2) return <>{children}</>;
  return (
    <GhostTabs.Panel
      className="ui-emoji-icon-picker__category-panel"
      value={state.category ?? 0}
    >
      {children}
    </GhostTabs.Panel>
  );
}
const toneNames = [
  "Default",
  "Light",
  "Medium-light",
  "Medium",
  "Medium-dark",
  "Dark",
] as const;
const hands = ["✋", "✋🏻", "✋🏼", "✋🏽", "✋🏾", "✋🏿"];
const toneModifiers = ["🏻", "🏼", "🏽", "🏾", "🏿"];
function mixedToneParts(variant: EmojiIconVariant) {
  if (variant.content.type !== "emoji") return [];
  return Array.from(variant.content.text).flatMap(character => {
    const index = toneModifiers.indexOf(character);
    return index < 0 ? [] : [index + 1];
  });
}
function mixedToneLabel(variant: EmojiIconVariant) {
  return mixedToneParts(variant).map(tone => toneNames[tone]).join(" + ");
}
function MixedToneSwatches({ variant }: { variant: EmojiIconVariant }) {
  return <span aria-hidden="true" className="ui-emoji-icon-picker__mixed-tones">{mixedToneParts(variant).map((tone, index) => <span key={index}>{hands[tone]}</span>)}</span>;
}
function SkinTone() {
  const state = useEmojiIconPickerContext();
  const variants = state.selected?.variants;
  if (!state.catalog.items.some(item => item.variants?.some(variant => variant.tone !== undefined || mixedToneParts(variant).length > 1))) return null;
  const exactVariants = variants?.filter(variant => new Set(mixedToneParts(variant)).size > 1);
  const mixedVariant = exactVariants?.find(variant => variant.id === state.selected?.variantId);
  const toneLabel = mixedVariant ? mixedToneLabel(mixedVariant) : toneNames[state.tone];
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        disabled={state.disabled}
        aria-label={`Skin tone: ${toneLabel}`}
        render={<IconButton variant="ghost" size="icon-sm" className="ui-emoji-icon-picker__tone" aria-label={`Skin tone: ${toneLabel}`} icon={mixedVariant ? <MixedToneSwatches variant={mixedVariant} /> : <span aria-hidden="true">{hands[state.tone]}</span>} />}
      />
      <DropdownMenu.Portal>
        <DropdownMenu.Positioner align="end">
          <DropdownMenu.Popup>
            <DropdownMenu.RadioGroup
              value={mixedVariant ? -1 : state.tone}
              onValueChange={(value) => state.setTone(value as EmojiIconTone)}
            >
              {toneNames.map((name, tone) => (
                <DropdownMenu.RadioItem key={tone} value={tone} closeOnClick>
                  <span className="ui-emoji-icon-picker__tone-option">
                    <span aria-hidden="true">{hands[tone]}</span>{name}
                  </span>
                  <DropdownMenu.RadioItemIndicator><Check aria-hidden="true" /></DropdownMenu.RadioItemIndicator>
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
            {!!exactVariants?.length && (
              <>
                <DropdownMenu.Separator />
                <DropdownMenu.SubmenuRoot>
                  <DropdownMenu.SubmenuTrigger>
                    Mixed tones<ChevronRight aria-hidden="true" />
                  </DropdownMenu.SubmenuTrigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Positioner align="start" side="right">
                      <DropdownMenu.Popup>
                        <DropdownMenu.RadioGroup
                          value={state.value?.variantId ?? ""}
                          onValueChange={(variantId) => state.select({ id: state.selected!.id, ...(variantId ? { variantId } : {}) })}
                        >
                          <DropdownMenu.RadioItem value="" closeOnClick>
                            Default variation
                            <DropdownMenu.RadioItemIndicator><Check aria-hidden="true" /></DropdownMenu.RadioItemIndicator>
                          </DropdownMenu.RadioItem>
                          {exactVariants.map(variant => (
                            <DropdownMenu.RadioItem key={variant.id} value={variant.id} closeOnClick aria-label={mixedToneLabel(variant)}>
                              <span className="ui-emoji-icon-picker__tone-option">
                                <MixedToneSwatches variant={variant} />
                                {mixedToneLabel(variant)}
                              </span>
                              <DropdownMenu.RadioItemIndicator><Check aria-hidden="true" /></DropdownMenu.RadioItemIndicator>
                            </DropdownMenu.RadioItem>
                          ))}
                        </DropdownMenu.RadioGroup>
                      </DropdownMenu.Popup>
                    </DropdownMenu.Positioner>
                  </DropdownMenu.Portal>
                </DropdownMenu.SubmenuRoot>
              </>
            )}
          </DropdownMenu.Popup>
        </DropdownMenu.Positioner>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
function Variants() {
  const state = useEmojiIconPickerContext();
  const item = state.selected;
  if (!item?.variants?.length) return null;
  const choices = [
    { value: "", label: "Default variation" },
    ...item.variants.map((variant, index) => ({
      value: variant.id,
      label: variant.label ?? `Variation ${index + 1}`,
    })),
  ];
  return (
    <Select.Root
      items={choices}
      value={state.value?.variantId ?? ""}
      onValueChange={(variantId) =>
        state.select({ id: item.id, ...(variantId ? { variantId } : {}) })
      }
      disabled={state.disabled}
    >
      <Select.Trigger compact variant="ghost" aria-label="Item variation">
        <Select.Value placeholder="Variation" />
        <Select.Icon>
          <ChevronDown />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              <Select.Item value="">
                <Select.ItemText>Default variation</Select.ItemText>
                <Select.ItemIndicator />
              </Select.Item>
              {item.variants.map((variant, index) => (
                <Select.Item key={variant.id} value={variant.id}>
                  <Select.ItemText>
                    <span className="ui-emoji-icon-picker__tone-option">
                      <ContentIcon
                        item={{ ...item, content: variant.content }}
                      />
                      {choices[index + 1].label}
                    </span>
                  </Select.ItemText>
                  <Select.ItemIndicator />
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

interface GridRow {
  label?: string;
  items?: readonly EmojiIconItem[];
  offset: number;
  rowNumber?: number;
}
export interface EmojiIconPickerGridProps extends React.HTMLAttributes<HTMLDivElement> {
  labels?: boolean;
  stickyLabels?: boolean;
  emptyMessage?: string;
  loadingMessage?: string;
  errorMessage?: string;
  onRetry?: () => void;
}
function Item({ item, index }: { item: EmojiIconItem; index: number }) {
  const state = useEmojiIconPickerContext();
  const appearance = React.useContext(Appearance);
  const resolved =
    state.selected?.id === item.id
      ? state.selected
      : resolveEmojiIcon(state.catalog, { id: item.id }, state.tone);
  const accent = useAccent(
    resolved,
    appearance.hoverStyle === "accent" &&
      (state.hoveredItem?.id === item.id || state.activeItem?.id === item.id),
  );
  return (
    <TooltipHint content={resolved?.label ?? item.label}><Combobox.Item
      value={item}
      index={index}
      disabled={item.disabled || state.disabled}
      nativeButton
      tabIndex={-1}
      aria-label={resolved?.label ?? item.label}
      className="ui-emoji-icon-picker__item"
      data-accent={
        (appearance.hoverStyle === "accent" && !!accent) || undefined
      }
      style={
        accent
          ? ({ "--emoji-icon-accent": accent } as React.CSSProperties)
          : undefined
      }
      onPointerEnter={() => state.setHoveredItem(item.id)}
      onPointerLeave={() =>
        state.setHoveredItem((previous) =>
          previous === item.id ? null : previous,
        )
      }
      render={<Button variant="ghost" size="sm" />}
    >
      <ContentIcon item={resolved ?? { ...item, baseId: item.id }} />
    </Combobox.Item></TooltipHint>
  );
}
const Grid = React.forwardRef<HTMLDivElement, EmojiIconPickerGridProps>(
  function Grid(
    {
      labels = false,
      stickyLabels = false,
      emptyMessage = "No emoji or icons found",
      loadingMessage = "Loading emoji…",
      errorMessage = "Could not load emoji",
      onRetry,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const state = useEmojiIconPickerContext();
    const appearance = React.useContext(Appearance);
    const size = appearance.size ?? "base";
    const sizePixels = pickerSizePixels[size];
    const scrollRef = React.useRef<HTMLDivElement | null>(null);
    const [contentWidth, setContentWidth] = React.useState(0);
    React.useEffect(() => {
      const node = scrollRef.current;
      if (!node) return;
      const measure = () => {
        const css = node.ownerDocument.defaultView!.getComputedStyle(node);
        setContentWidth(
          Math.max(
            0,
            node.clientWidth -
              (parseFloat(css.paddingLeft) || 0) -
              (parseFloat(css.paddingRight) || 0),
          ),
        );
      };
      measure();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      return () => observer.disconnect();
    }, []);
    const requestedColumns = Number.isFinite(state.columns)
      ? Math.max(1, Math.min(20, Math.floor(state.columns!)))
      : 8;
    const columns = contentWidth
      ? Math.min(
          requestedColumns,
          Math.max(1, Math.floor((contentWidth + 4) / (sizePixels + 4))),
        )
      : requestedColumns;
    const setListRef = React.useCallback(
      (node: HTMLDivElement | null) => {
        scrollRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );
    const rows = React.useMemo(() => {
      if (!state.visible.length) return [];
      const groups =
        !labels || state.query.trim() || state.category != null
          ? [{ items: state.visible, category: state.category ?? undefined }]
          : groupEmojiIcons(state.visible, state.catalog.categories);
      const result: GridRow[] = [];
      let offset = 0;
      let rowNumber = 0;
      for (const group of groups) {
        const label = state.query.trim()
          ? `${state.visible.length} ${state.visible.length === 1 ? "result" : "results"}`
          : state.categories.find((category) => category.id === group.category)
              ?.label;
        if (labels && label) result.push({ label, offset });
        for (let start = 0; start < group.items.length; start += columns)
          result.push({
            items: group.items.slice(start, start + columns),
            offset: offset + start,
            rowNumber: ++rowNumber,
          });
        offset += group.items.length;
      }
      return result;
    }, [
      state.visible,
      state.query,
      state.catalog,
      state.categories,
      state.category,
      columns,
      labels,
    ]);
    const itemRows = React.useMemo(() => {
      const result: number[] = [];
      rows.forEach((row, index) =>
        row.items?.forEach((_, i) => {
          result[row.offset + i] = index;
        }),
      );
      return result;
    }, [rows]);
    const activeRow = itemRows[state.activeIndex];
    const virtualizer = useVirtualizer({
      enabled: state.virtualized,
      useFlushSync: false,
      count: state.virtualized ? rows.length : 0,
      getScrollElement: () => scrollRef.current,
      estimateSize: (index) =>
        rows[index]?.label
          ? rows[index].offset
            ? 32
            : 20
          : sizePixels + (rows[index + 1]?.items ? 4 : 0),
      initialRect: { width: 320, height: 248 },
      overscan: 3,
      rangeExtractor: (range) =>
        [
          ...new Set([
            ...defaultRangeExtractor(range),
            ...(activeRow === undefined ? [] : [activeRow]),
          ]),
        ].sort((a, b) => a - b),
    });
    React.useEffect(() => {
      if (!state.virtualized) return;
      const scroll = (index: number) => {
        const row = itemRows[index];
        if (row !== undefined)
          virtualizer.scrollToIndex(row, { align: "auto" });
      };
      state.scrollToItem.current = scroll;
      return () => {
        if (state.scrollToItem.current === scroll)
          state.scrollToItem.current = null;
      };
    }, [state.virtualized, state.scrollToItem, itemRows, virtualizer]);
    const renderRow = (row: GridRow, index: number) =>
      row.label ? (
        <div
          key={`label-${index}`}
          className="ui-emoji-icon-picker__label"
          data-sticky={stickyLabels || undefined}
          data-continued={row.offset > 0 || undefined}
        >
          {row.label}
        </div>
      ) : (
        <Combobox.Row
          key={`row-${index}`}
          aria-rowindex={row.rowNumber}
          className="ui-emoji-icon-picker__row"
        >
          {row.items!.map((item, i) => (
            <Item key={item.id} item={item} index={row.offset + i} />
          ))}
        </Combobox.Row>
      );
    return (
      <Combobox.List
        {...props}
        ref={setListRef}
        tabIndex={state.disabled ? -1 : 0}
        aria-label={props["aria-label"] ?? "Emoji and icons"}
        aria-rowcount={rows.filter((row) => row.items).length}
        aria-colcount={columns}
        aria-busy={state.status === "loading" || undefined}
        className={cn("ui-emoji-icon-picker__grid", className)}
        data-keyboard={state.keyboard || undefined}
        data-disabled={state.disabled || undefined}
        data-size={size}
        style={
          { ...style, "--emoji-icon-columns": columns, "--emoji-icon-size": `${sizePixels}px`, "--emoji-icon-target-size": `${sizePixels}px`, "--emoji-icon-glyph-size": `${sizePixels === 32 ? 16 : sizePixels === 40 ? 20 : 22}px` } as React.CSSProperties
        }
      >
        {!state.visible.length && (
          <div
            className="ui-emoji-icon-picker__empty"
            role={state.status === "error" ? "alert" : "status"}
          >
            {state.status === "loading" ? (
              <>
                <span className="ui-emoji-icon-picker__sr-only">{loadingMessage}</span>
                <div className="ui-emoji-icon-picker__skeletons" aria-hidden="true">
                  {Array.from({ length: columns * 3 }, (_, index) => <Skeleton key={index} />)}
                </div>
              </>
            ) : (
              <EmptyState
                align="center"
                size="sm"
                title={state.status === "error" ? errorMessage : emptyMessage}
                action={state.status === "error" && onRetry ? (
                  <Button variant="subtle" size="sm" onClick={onRetry}>Try again</Button>
                ) : undefined}
              />
            )}
          </div>
        )}
        {state.virtualized ? (
          <div
            className="ui-emoji-icon-picker__virtual"
            style={{ height: virtualizer.getTotalSize() }}
          >
            {virtualizer.getVirtualItems().map((row) => (
              <div
                key={row.key}
                className="ui-emoji-icon-picker__virtual-row"
                style={{
                  transform: `translateY(${row.start}px)`,
                  height: row.size,
                }}
              >
                {renderRow(rows[row.index], row.index)}
              </div>
            ))}
          </div>
        ) : (
          rows.map(renderRow)
        )}
      </Combobox.List>
    );
  },
);
export interface EmojiIconPickerPreviewProps extends React.HTMLAttributes<HTMLDivElement> {
  source?: "hovered" | "selected" | "active";
  placeholder?: string;
}
const Preview = React.forwardRef<HTMLDivElement, EmojiIconPickerPreviewProps>(
  function Preview(
    {
      source = "hovered",
      placeholder = "Pick an emoji or icon",
      children,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const state = useEmojiIconPickerContext();
    const appearance = React.useContext(Appearance);
    const item =
      source === "hovered"
        ? (state.hoveredItem ?? state.selected)
        : source === "active"
          ? (state.activeItem ?? state.selected)
          : state.selected;
    const accent = useAccent(item, appearance.previewStyle === "gradient");
    const code = item?.shortcodes?.[0];
    const variant = item?.variants?.find(candidate => candidate.id === item.variantId);
    const label = item && variant && mixedToneParts(variant).length ? (state.catalog.get(item.baseId)?.label ?? item.label) : item?.label;
    return (
      <Popover.Footer
        {...props}
        ref={ref}
        className={cn("ui-emoji-icon-picker__footer", className)}
        data-gradient={
          (appearance.previewStyle === "gradient" && !!accent) || undefined
        }
        style={
          {
            ...style,
            ...(accent ? { "--emoji-icon-accent": accent } : {}),
          } as React.CSSProperties
        }
      >
        <span className="ui-emoji-icon-picker__preview-icon" aria-hidden="true">
          <ContentIcon item={item} />
        </span>
        <TooltipHint content={item?.label}><span
          className="ui-emoji-icon-picker__preview-label"
        >
          {label ?? placeholder}
        </span></TooltipHint>
        {code && (
          <TooltipHint content={`:${code.replace(/^:+|:+$/g, "")}:`}><Kbd
            variant="subtle"
            size="sm"
            className="ui-emoji-icon-picker__shortcode"
          >
            :{code.replace(/^:+|:+$/g, "")}:
          </Kbd></TooltipHint>
        )}
        {children}
      </Popover.Footer>
    );
  },
);
function DefaultParts() {
  const { searchPlacement } = React.useContext(Appearance);
  if (searchPlacement === "bottom")
    return (
      <>
        <Preview />
        <CategoryPanel>
          <Grid labels />
        </CategoryPanel>
        <CategoryTabs />
        <Search>
          <SkinTone />
        </Search>
      </>
    );
  return (
    <>
      <Search>
        <SkinTone />
      </Search>
      <CategoryTabs />
      <CategoryPanel>
        <Grid labels />
      </CategoryPanel>
      <Preview />
    </>
  );
}
export interface EmojiIconPickerContentProps<M = unknown> extends Omit<
  EmojiIconPickerRootProps<M>,
  "inline"
> {
  className?: string;
  surface?: "panel" | "inline";
}
function Content<M = unknown>({
  children,
  className,
  surface,
  ...options
}: EmojiIconPickerContentProps<M>) {
  return (
    <Root {...options} inline>
      <Panel surface={surface} className={className}>
        {children ?? <DefaultParts />}
      </Panel>
    </Root>
  );
}
export interface EmojiIconPickerProps<M = unknown> extends Omit<
  EmojiIconPickerRootProps<M>,
  "inline"
> {
  triggerProps?: React.ComponentPropsWithoutRef<typeof Trigger>;
}
const Picker = React.forwardRef<HTMLButtonElement, EmojiIconPickerProps>(
  function Picker({ children, triggerProps, ...options }, ref) {
    return (
      <Root {...options}>
        <Trigger {...triggerProps} ref={ref} />
        <Popup>{children ?? <DefaultParts />}</Popup>
      </Root>
    );
  },
);
export interface EmojiIconPickerSimpleProps<M = unknown> extends Omit<
  EmojiIconPickerRootProps<M>,
  "inline"
> {
  presetIds?: readonly string[];
  /** Number of reactions; clamped to1–24. Narrow hosts scroll without moving More. */
  count?: number;
  usage?: readonly EmojiIconUsageRecord[];
  order?: "recent" | "frequent";
  /** Override the default anchored popup, for example with a caller-owned Drawer. */
  onMore?: () => void;
  "aria-label"?: string;
  className?: string;
  /** Inline strips use the caller's Popover surface; standalone strips own their border. */
  surface?: "panel" | "inline";
}
function Simple<M = unknown>({
  presetIds,
  count = 6,
  usage,
  order = "frequent",
  onMore,
  className,
  children,
  surface = "panel",
  "aria-label": label = "Add reaction",
  ...options
}: EmojiIconPickerSimpleProps<M>) {
  return (
    <Root {...options}>
      <ReactionStrip
        presetIds={presetIds}
        count={count}
        usage={usage}
        order={order}
        onMore={onMore}
        className={className}
        surface={surface}
        aria-label={label}
      >
        {children}
      </ReactionStrip>
    </Root>
  );
}
function ReactionStrip({
  presetIds,
  count = 6,
  usage = [],
  order = "frequent",
  onMore,
  className,
  children,
  surface,
  "aria-label": label,
}: Pick<
  EmojiIconPickerSimpleProps,
  | "presetIds"
  | "count"
  | "usage"
  | "order"
  | "onMore"
  | "className"
  | "aria-label"
  | "children"
  | "surface"
>) {
  const state = useEmojiIconPickerContext();
  const appearance = React.useContext(Appearance);
  const drawer = React.useContext(DrawerPresentation);
  const expanded = !onMore && state.open;
  const size = appearance.size ?? "base";
  const sizePixels = pickerSizePixels[size];
  const anchor = React.useRef<HTMLDivElement>(null);
  const limit = Number.isFinite(count)
    ? Math.max(1, Math.min(24, Math.floor(count)))
    : 6;
  const items = React.useMemo(() => {
    const allowed = new Set(state.availableItems.map((item) => item.id));
    const records = usage.filter(
      (record) =>
        record.count > 0 &&
        Number.isFinite(record.count) &&
        Number.isFinite(record.lastUsedAt),
    );
    const history =
      order === "recent"
        ? [...records]
            .sort((a, b) => b.lastUsedAt - a.lastUsedAt)
            .map((record) => state.catalog.get(record.id))
        : getFrequentEmojiIcons(
            state.catalog,
            records,
            state.catalog.items.length,
          );
    const candidates = presetIds
      ? presetIds.map((id) => state.catalog.get(id))
      : [
          ...history,
          ...["👍", "❤️", "😂", "🎉", "🤔", "👀"].map((text) =>
            state.catalog.lookup(text),
          ),
          ...state.catalog.items,
        ];
    const unique = new Map<string, EmojiIconItem>();
    for (const item of candidates) {
      if (
        !item ||
        !allowed.has(item.id) ||
        (!presetIds && item.disabled) ||
        unique.has(item.id)
      )
        continue;
      unique.set(item.id, item);
      if (unique.size === limit) break;
    }
    return [...unique.values()];
  }, [state.catalog, state.availableItems, presetIds, usage, order, limit]);
  return (
    <>
      <div
        ref={anchor}
        role="group"
        aria-label={label}
        className={cn("ui-emoji-icon-picker__reactions", className)}
        data-expanded={expanded || undefined}
        data-surface={surface}
        data-size={size}
        style={
          {
            "--emoji-icon-reaction-count": Math.max(1, items.length),
            "--emoji-icon-reaction-size": `${sizePixels}px`,
            "--emoji-icon-glyph-size": `${sizePixels === 32 ? 16 : sizePixels === 40 ? 20 : 22}px`,
          } as React.CSSProperties
        }
      >
        <div
          className="ui-emoji-icon-picker__reaction-scroll"
        >
          {items.map((item) => {
            const resolved =
              state.selected?.id === item.id
                ? state.selected
                : resolveEmojiIcon(state.catalog, { id: item.id }, state.tone);
            return (
              <Button
                key={item.id}
                variant="ghost"
                size="sm"
                className="ui-emoji-icon-picker__reaction"
                disabled={
                  state.disabled || state.status !== "ready" || item.disabled
                }
                aria-label={resolved?.label ?? item.label}
                aria-pressed={state.selected?.id === item.id}
                onPointerEnter={() => state.setHoveredItem(item.id)}
                onPointerLeave={() =>
                  state.setHoveredItem((previous) =>
                    previous === item.id ? null : previous,
                  )
                }
                onClick={() =>
                  state.select(
                    state.selected?.id === item.id
                      ? state.value
                      : { id: item.id },
                  )
                }
              >
                <ContentIcon item={resolved} />
              </Button>
            );
          })}
        </div>
        {onMore ? (
          <IconButton
            variant="subtle"
            size="icon"
            className="ui-emoji-icon-picker__more"
            aria-label="More reactions"
            aria-haspopup="dialog"
            disabled={state.disabled}
            onClick={onMore}
            icon={<Plus />}
          />
        ) : (
          drawer
            ? <Drawer.Trigger disabled={state.disabled} className="ui-emoji-icon-picker__more" aria-label="More reactions" render={<IconButton variant="subtle" size="icon" aria-label="More reactions" icon={<Plus />} />} />
            : <Popover.Trigger disabled={state.disabled} className="ui-emoji-icon-picker__more" aria-label="More reactions" render={<IconButton variant="subtle" size="icon" aria-label="More reactions" icon={<Plus />} />} />
        )}
      </div>
      {!onMore && (
        <Popup
          className="ui-emoji-icon-picker__popup--reactions"
          positionerProps={{
            anchor,
            side: "bottom",
            align: "center",
          }}
        >
          {children}
        </Popup>
      )}
    </>
  );
}

const GenericPicker = Picker as <M = unknown>(
  props: EmojiIconPickerProps<M> & React.RefAttributes<HTMLButtonElement>,
) => React.ReactElement;
export const EmojiIconPicker = Object.assign(GenericPicker, {
  Root,
  Trigger,
  Popup,
  Panel,
  Header: React.Fragment,
  Search,
  Tabs: CategoryTabs,
  CategoryPanel,
  Grid,
  Preview,
  SkinTone,
  Variants,
  Content,
  Simple,
});
