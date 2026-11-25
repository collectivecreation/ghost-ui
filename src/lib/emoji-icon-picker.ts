/** Neutral, immutable data contracts for an emoji and icon picker. */

export type EmojiIconTone = 0 | 1 | 2 | 3 | 4 | 5;

export type EmojiIconContent =
  | { readonly type: "emoji"; readonly text: string; readonly hexcode?: string }
  | { readonly type: "image"; readonly src: string; readonly alt?: string }
  | {
      readonly type: "icon";
      readonly name: string;
      readonly provider?: string;
      readonly style?: string;
      readonly weight?: string | number;
      readonly corners?: string;
      readonly strokeWidth?: number;
    };

export interface EmojiIconProvider<M = unknown> {
  readonly id: string;
  readonly items: readonly EmojiIconItem<M>[];
  readonly categories?: readonly string[];
  readonly capabilities?: {
    readonly styles?: readonly string[];
    readonly weights?: readonly (string | number)[];
    readonly corners?: readonly string[];
    readonly strokeWidth?: boolean;
    readonly absoluteStrokeWidth?: boolean;
  };
}

export interface EmojiIconVariant {
  readonly id: string;
  readonly label?: string;
  readonly tone?: EmojiIconTone;
  readonly content: EmojiIconContent;
  readonly accent?: string;
}

export interface EmojiIconItem<M = unknown> {
  readonly id: string;
  readonly label: string;
  readonly content: EmojiIconContent;
  readonly category?: string;
  /** Additional filter membership; grouping still uses the primary category. */
  readonly categories?: readonly string[];
  readonly keywords?: readonly string[];
  readonly shortcodes?: readonly string[];
  /** Optional CSS accent. This is not inferred from `content.hexcode`. */
  readonly accent?: string;
  readonly variants?: readonly EmojiIconVariant[];
  readonly metadata?: M;
  readonly disabled?: boolean;
}

export interface EmojiIconSelection {
  readonly id: string;
  readonly variantId?: string;
}

export interface ResolvedEmojiIcon<M = unknown> extends EmojiIconItem<M> {
  readonly baseId: string;
  readonly variantId?: string;
}

export interface EmojiIconSearchOptions<M = unknown> {
  readonly category?: string;
  readonly filter?: (item: EmojiIconItem<M>) => boolean;
  readonly limit?: number;
  /** Additive tie-break/boost score. Higher scores rank first within a match class. */
  readonly score?: (item: EmojiIconItem<M>, query: string) => number;
}

export interface EmojiIconGroup<M = unknown> {
  readonly category?: string;
  readonly items: readonly EmojiIconItem<M>[];
}

export interface EmojiIconUsageRecord {
  readonly id: string;
  readonly count: number;
  readonly lastUsedAt: number;
}

export interface EmojiIconCatalog<M = unknown> {
  readonly items: readonly EmojiIconItem<M>[];
  readonly categories: readonly string[];
  search(
    query: string,
    options?: EmojiIconSearchOptions<M>,
  ): readonly EmojiIconItem<M>[];
  get(id: string): EmojiIconItem<M> | undefined;
  lookup(query: string): EmojiIconItem<M> | undefined;
}

function copyContent(content: EmojiIconContent): EmojiIconContent {
  if (!content || !["emoji", "image", "icon"].includes(content.type))
    throw new TypeError("Emoji icon content must be emoji, image, or icon");
  const value =
    content.type === "emoji"
      ? content.text
      : content.type === "image"
        ? content.src
        : content.name;
  if (typeof value !== "string" || !value.trim())
    throw new TypeError(
      "Emoji icon content must have a non-empty text, src, or name",
    );
  switch (content.type) {
    case "emoji":
      return Object.freeze({ ...content });
    case "image":
      return Object.freeze({ ...content });
    case "icon":
      return Object.freeze({ ...content });
  }
}

function copyItem<M>(item: EmojiIconItem<M>): EmojiIconItem<M> {
  const variantIds = new Set<string>();
  const variants = item.variants?.map((variant) => {
    if (!variant.id?.trim() || variantIds.has(variant.id))
      throw new TypeError(`Invalid or duplicate variant ID for ${item.id}`);
    variantIds.add(variant.id);
    return Object.freeze({ ...variant, content: copyContent(variant.content) });
  });
  return Object.freeze({
    ...item,
    content: copyContent(item.content),
    ...(item.keywords ? { keywords: Object.freeze([...item.keywords]) } : {}),
    ...(item.categories
      ? { categories: Object.freeze([...item.categories]) }
      : {}),
    ...(item.shortcodes
      ? { shortcodes: Object.freeze([...item.shortcodes]) }
      : {}),
    ...(variants ? { variants: Object.freeze(variants) } : {}),
    ...(item.metadata !== undefined ? { metadata: item.metadata } : {}),
  });
}

/** Fold human-entered aliases while leaving native Unicode lookup exact. */
export function normalizeEmojiIconSearch(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase()
    .replace(/[:_]+/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function normalizedHex(value: string): string {
  return value.replace(/^#/, "").replace(/-/g, "").toUpperCase();
}
const nativeKey = (value: string) => value.replace(/[\uFE0E\uFE0F]/g, "");

function searchableValues<M>(item: EmojiIconItem<M>): string[] {
  const values = [
    item.id,
    item.label,
    ...(item.keywords ?? []),
    ...(item.shortcodes ?? []),
  ];
  if (item.content.type === "emoji" && item.content.hexcode)
    values.push(item.content.hexcode);
  if (item.content.type === "icon")
    values.push(
      item.content.name,
      item.content.provider ?? "",
      item.content.style ?? "",
      String(item.content.weight ?? ""),
      item.content.corners ?? "",
    );
  return values.map(normalizeEmojiIconSearch).filter(Boolean);
}

export function createEmojiIconCatalog<M = unknown>(
  sourceItems: readonly EmojiIconItem<M>[],
  categoryOrder: readonly string[] = [],
): EmojiIconCatalog<M> {
  if (!Array.isArray(sourceItems))
    throw new TypeError("Emoji icon items must be an array");
  const seen = new Set<string>();
  const items: EmojiIconItem<M>[] = sourceItems.map(
    (source): EmojiIconItem<M> => {
      if (!source || typeof source.id !== "string" || !source.id.trim()) {
        throw new TypeError("Emoji icon item IDs must be non-empty strings");
      }
      if (seen.has(source.id))
        throw new TypeError(`Duplicate emoji icon item ID: ${source.id}`);
      seen.add(source.id);
      if (typeof source.label !== "string" || !source.label.trim()) {
        throw new TypeError(
          `Emoji icon item "${source.id}" must have a non-empty label`,
        );
      }
      return copyItem<M>(source);
    },
  );
  const categories: string[] = [];
  for (const category of categoryOrder)
    if (category && !categories.includes(category)) categories.push(category);
  for (const item of items) {
    if (item.category && !categories.includes(item.category))
      categories.push(item.category);
    for (const category of item.categories ?? [])
      if (!categories.includes(category)) categories.push(category);
  }
  const frozenItems = Object.freeze(items);
  const frozenCategories = Object.freeze(categories);
  const byId = new Map<string, EmojiIconItem<M>>(
    items.map((item) => [item.id, item]),
  );
  const byNative = new Map<string, EmojiIconItem<M>>();
  const byHexcode = new Map<string, EmojiIconItem<M>>();
  const byShortcode = new Map<string, EmojiIconItem<M>>();
  const byExactAlias = new Map<string, EmojiIconItem<M>>();
  const terms = new Map<string, readonly string[]>();
  for (const item of items) {
    terms.set(item.id, searchableValues(item));
    if (item.content.type === "emoji") {
      if (!byNative.has(nativeKey(item.content.text)))
        byNative.set(nativeKey(item.content.text), item);
      if (item.content.hexcode)
        byHexcode.set(normalizedHex(item.content.hexcode), item);
    }
    for (const shortcode of item.shortcodes ?? []) {
      const exact = shortcode.trim().toLocaleLowerCase();
      if (exact && !byExactAlias.has(exact)) byExactAlias.set(exact, item);
      const folded = normalizeEmojiIconSearch(shortcode);
      if (folded && !byShortcode.has(folded)) byShortcode.set(folded, item);
    }
    for (const variant of item.variants ?? []) {
      if (variant.content.type !== "emoji") continue;
      if (!byNative.has(nativeKey(variant.content.text)))
        byNative.set(nativeKey(variant.content.text), item);
      if (variant.content.hexcode)
        byHexcode.set(normalizedHex(variant.content.hexcode), item);
    }
  }
  const catalog: EmojiIconCatalog<M> = {
    items: frozenItems,
    categories: frozenCategories,
    get: (id) => byId.get(id),
    search: (query, options) =>
      searchItems(catalog, query, options ?? {}, terms),
    lookup: (query) => {
      if (typeof query !== "string" || !query) return undefined;
      const direct =
        byId.get(query) ??
        byNative.get(nativeKey(query.trim())) ??
        byExactAlias.get(query.trim().toLocaleLowerCase()) ??
        byHexcode.get(normalizedHex(query));
      if (direct) return direct;
      const folded = normalizeEmojiIconSearch(query);
      if (!folded) return undefined;
      return (
        byShortcode.get(folded) ??
        items.find((item) => terms.get(item.id)?.includes(folded))
      );
    },
  };
  return Object.freeze(catalog);
}

export function searchEmojiIconCatalog<M = unknown>(
  catalog: EmojiIconCatalog<M>,
  query: string,
  options: EmojiIconSearchOptions<M> = {},
): readonly EmojiIconItem<M>[] {
  return catalog.search(query, options);
}

function searchItems<M>(
  catalog: EmojiIconCatalog<M>,
  query: string,
  options: EmojiIconSearchOptions<M>,
  terms: ReadonlyMap<string, readonly string[]>,
): readonly EmojiIconItem<M>[] {
  const folded = normalizeEmojiIconSearch(query);
  const tokens = folded.split(" ").filter(Boolean);
  const nativeExact = catalog.lookup(query.trim());
  const ranked = catalog.items.flatMap((item, index) => {
    if (
      options.category &&
      item.category !== options.category &&
      !item.categories?.includes(options.category)
    )
      return [];
    if (options.filter && !options.filter(item)) return [];
    if (query.trim() && !tokens.length) {
      const key = nativeKey(query.trim());
      const matches =
        item === nativeExact ||
        (item.content.type === "emoji" &&
          nativeKey(item.content.text) === key) ||
        item.variants?.some(
          (variant) =>
            variant.content.type === "emoji" &&
            nativeKey(variant.content.text) === key,
        ) ||
        item.shortcodes?.some(
          (alias) =>
            alias.trim().toLocaleLowerCase() ===
            query.trim().toLocaleLowerCase(),
        );
      return matches
        ? [{ item, index, rank: 0, boost: options.score?.(item, query) ?? 0 }]
        : [];
    }
    if (!tokens.length)
      return [
        { item, index, rank: 0, boost: options.score?.(item, query) ?? 0 },
      ];
    const fields = terms.get(item.id) ?? [];
    let rank = Number.POSITIVE_INFINITY;
    if (item === nativeExact || fields.includes(folded)) rank = 0;
    else if (fields.some((field) => field.startsWith(folded))) rank = 1;
    else if (
      tokens.every((token) => fields.some((field) => field.includes(token)))
    )
      rank = 2;
    if (!Number.isFinite(rank)) return [];
    return [{ item, index, rank, boost: options.score?.(item, query) ?? 0 }];
  });
  ranked.sort(
    (a, b) => a.rank - b.rank || b.boost - a.boost || a.index - b.index,
  );
  const limit =
    options.limit === undefined
      ? ranked.length
      : Math.max(0, Math.floor(options.limit));
  return Object.freeze(ranked.slice(0, limit).map(({ item }) => item));
}

export function resolveEmojiIcon<M = unknown>(
  catalog: EmojiIconCatalog<M>,
  selection: EmojiIconSelection,
  tone?: EmojiIconTone,
): ResolvedEmojiIcon<M> | null {
  const base = catalog.get(selection.id);
  if (!base || base.disabled) return null;
  const variants = base.variants ?? [];
  let variant = selection.variantId
    ? variants.find((candidate) => candidate.id === selection.variantId)
    : undefined;
  if (selection.variantId && !variant) return null;
  if (!variant && tone !== undefined)
    variant = variants.find((candidate) => candidate.tone === tone);
  const variantId = variant?.id;
  return Object.freeze({
    ...base,
    ...(variant
      ? {
          content: variant.content,
          label: variant.label ?? base.label,
          accent: variant.accent ?? base.accent,
        }
      : {}),
    baseId: base.id,
    ...(variantId ? { variantId } : {}),
  });
}

export function groupEmojiIcons<M = unknown>(
  items: readonly EmojiIconItem<M>[],
  categoryOrder: readonly string[] = [],
): readonly EmojiIconGroup<M>[] {
  const buckets = new Map<string | undefined, EmojiIconItem<M>[]>();
  for (const category of categoryOrder)
    if (!buckets.has(category)) buckets.set(category, []);
  for (const item of items) {
    const key = item.category;
    const bucket = buckets.get(key) ?? [];
    bucket.push(item);
    buckets.set(key, bucket);
  }
  return Object.freeze(
    [...buckets]
      .filter(([, values]) => values.length > 0)
      .map(([category, values]) =>
        Object.freeze({
          ...(category ? { category } : {}),
          items: Object.freeze(values),
        }),
      ),
  );
}

export function recordEmojiIconUsage(
  records: readonly EmojiIconUsageRecord[],
  id: string,
  now = Date.now(),
): readonly EmojiIconUsageRecord[] {
  if (!id) return Object.freeze([...records]);
  const existing = records.find((record) => record.id === id);
  const next = records.filter((record) => record.id !== id);
  next.push(
    Object.freeze({ id, count: (existing?.count ?? 0) + 1, lastUsedAt: now }),
  );
  return Object.freeze(next);
}

export function getFrequentEmojiIcons<M = unknown>(
  catalog: EmojiIconCatalog<M>,
  records: readonly EmojiIconUsageRecord[],
  limit = 32,
): readonly EmojiIconItem<M>[] {
  const order = new Map(catalog.items.map((item, index) => [item.id, index]));
  const capped = Math.max(0, Math.floor(limit));
  return Object.freeze(
    records
      .filter(
        (record) =>
          record.count > 0 &&
          order.has(record.id) &&
          !catalog.get(record.id)?.disabled,
      )
      .slice()
      .sort(
        (a, b) =>
          b.count - a.count ||
          b.lastUsedAt - a.lastUsedAt ||
          order.get(a.id)! - order.get(b.id)!,
      )
      .slice(0, capped)
      .map((record) => catalog.get(record.id)!)
      .filter(Boolean),
  );
}

/** Return a validated CSS hex color or null. */
export function normalizeEmojiIconAccent(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    !/^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.test(value.trim())
  )
    return null;
  return value.trim().toLowerCase();
}
