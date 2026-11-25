/** Structural adapters. These accept data supplied by the caller and import no vendor code. */
import type {
  EmojiIconContent,
  EmojiIconItem,
  EmojiIconTone,
  EmojiIconVariant,
} from "./emoji-icon-picker";

export interface EmojiIconAdapterResult<M = unknown> {
  readonly items: readonly EmojiIconItem<M>[];
  readonly categories: readonly string[];
  readonly categoryLabels?: Readonly<Record<string, string>>;
}

type Row = Record<string, unknown>;
const record = (value: unknown): Row | null =>
  value !== null && typeof value === "object" ? (value as Row) : null;
const text = (value: unknown): string | undefined =>
  typeof value === "string" && value.length ? value : undefined;
const strings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
const toneFrom = (value: unknown): EmojiIconTone | undefined => {
  if (typeof value === "string") {
    const name = value.toLowerCase().replace(/[^a-z0-9]/g, "");
    const named: Record<string, EmojiIconTone> = {
      none: 0,
      default: 0,
      light: 1,
      skintone1: 1,
      tone1: 1,
      mediumlight: 2,
      skintone2: 2,
      tone2: 2,
      medium: 3,
      skintone3: 3,
      tone3: 3,
      mediumdark: 4,
      skintone4: 4,
      tone4: 4,
      dark: 5,
      skintone5: 5,
      tone5: 5,
    };
    if (name in named) return named[name];
  }
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d$/.test(value)
        ? Number(value)
        : NaN;
  return Number.isInteger(n) && n >= 0 && n <= 5
    ? (n as EmojiIconTone)
    : undefined;
};
const emojiContent = (
  native: unknown,
  hexcode?: unknown,
): EmojiIconContent | undefined => {
  const glyph = text(native);
  return glyph
    ? {
        type: "emoji",
        text: glyph,
        ...(text(hexcode) ? { hexcode: text(hexcode) } : {}),
      }
    : undefined;
};
function sequenceTone(hexcode: string): EmojiIconTone | undefined {
  const modifiers = hexcode.match(/1F3F[B-F]/gi) ?? [];
  const first = modifiers[0];
  return first &&
    modifiers.every((value) => value.toUpperCase() === first.toUpperCase())
    ? ((parseInt(first, 16) - 0x1f3fa) as EmojiIconTone)
    : undefined;
}
const categoryFrom = (
  value: unknown,
  _labels?: Readonly<Record<string, string>>,
): string | undefined => {
  const raw =
    text(value) ?? (typeof value === "number" ? String(value) : undefined);
  return raw;
};
const categoryOrder = (
  values: readonly unknown[],
  labels?: Readonly<Record<string, string>>,
): string[] => {
  const result: string[] = [];
  for (const value of values) {
    const label = categoryFrom(value, labels);
    if (label && !result.includes(label)) result.push(label);
  }
  return result;
};

export function fromEmojibase(
  data: readonly unknown[],
  shortcodes?: Readonly<Record<string, string | readonly string[]>>,
  categoryLabels?: Readonly<Record<string, string>> | readonly string[],
): EmojiIconAdapterResult<Row> {
  const labels: Readonly<Record<string, string>> | undefined = Array.isArray(
    categoryLabels,
  )
    ? Object.fromEntries(
        categoryLabels.map((label, index) => [String(index), label]),
      )
    : (categoryLabels as Readonly<Record<string, string>> | undefined);
  const groups = [
    ...new Set(
      data
        .map((entry) => record(entry)?.group)
        .filter((value): value is number => typeof value === "number"),
    ),
  ].sort((a, b) => a - b);
  const items = data.flatMap((entry): EmojiIconItem<Row>[] => {
    const row = record(entry);
    if (!row) return [];
    const glyph = text(row.unicode) ?? text(row.emoji);
    const hexcode = text(row.hexcode);
    if (!glyph || !hexcode) return [];
    const id = hexcode.toLowerCase();
    const category = categoryFrom(row.group, labels);
    const short = shortcodes?.[hexcode] ?? shortcodes?.[hexcode.toUpperCase()];
    const aliases =
      typeof short === "string" ? [short] : short ? [...short] : [];
    const skins = Array.isArray(row.skins) ? row.skins : [];
    const variants: EmojiIconVariant[] = skins.flatMap((value, index) => {
      const skin = record(value);
      if (!skin) return [];
      const skinEmoji = emojiContent(skin.unicode ?? skin.emoji, skin.hexcode);
      if (!skinEmoji) return [];
      const skinHex = text(skin.hexcode) ?? `${hexcode}-${index + 1}`;
      const tone = sequenceTone(skinHex);
      return [
        {
          id: skinHex.toLowerCase(),
          label: text(skin.label),
          ...(tone ? { tone } : {}),
          content: skinEmoji,
        },
      ];
    });
    return [
      {
        id,
        label: text(row.label) ?? glyph,
        content: { type: "emoji", text: glyph, hexcode },
        ...(category ? { category } : {}),
        keywords: strings(row.tags),
        shortcodes: aliases,
        ...(variants.length ? { variants } : {}),
        metadata: { ...row, source: "emojibase" },
      },
    ];
  });
  const categoryNumbers = categoryOrder(groups, labels);
  return Object.freeze({
    items: Object.freeze(items),
    categories: Object.freeze(categoryNumbers),
    ...(labels ? { categoryLabels: Object.freeze({ ...labels }) } : {}),
  });
}

function records(value: unknown): Row[] {
  if (Array.isArray(value))
    return value.map(record).filter((row): row is Row => !!row);
  const object = record(value);
  return object
    ? Object.values(object)
        .map(record)
        .filter((row): row is Row => !!row)
    : [];
}

export function fromEmojiMart(
  data: unknown,
  custom: readonly unknown[] = [],
): EmojiIconAdapterResult<Row> {
  const root = record(data);
  if (!root)
    return Object.freeze({
      items: Object.freeze([]),
      categories: Object.freeze([]),
    });
  const groups = [
    ...records(root.categories),
    ...records(root.custom),
    ...records(custom),
  ];
  const categoryNames = [
    ...new Set(
      groups
        .map((category) => text(category.id) ?? text(category.name))
        .filter((name): name is string => !!name),
    ),
  ];
  const entries = [
    ...records(root.emojis),
    ...groups.flatMap((group) => records(group.emojis)),
  ];
  const sourceAliases = new Map<string, string[]>();
  for (const [alias, target] of Object.entries(record(root.aliases) ?? {})) {
    if (typeof target === "string")
      sourceAliases.set(target, [...(sourceAliases.get(target) ?? []), alias]);
  }
  const membership = new Map<string, string>();
  for (const group of groups) {
    const id = text(group.id) ?? text(group.name);
    if (id)
      for (const emoji of strings(group.emojis)) membership.set(emoji, id);
    if (id)
      for (const emoji of records(group.emojis)) {
        const emojiId = text(emoji.id) ?? text(emoji.name);
        if (emojiId) membership.set(emojiId, id);
      }
  }
  const items = entries.flatMap((row): EmojiIconItem<Row>[] => {
    const skinRows = records(row.skins);
    const firstSkin = skinRows[0];
    const native =
      text(row.native) ?? text(firstSkin?.native) ?? text(firstSkin?.emoji);
    const id = text(row.id) ?? text(row.name) ?? text(row.unified);
    const baseSrc = text(firstSkin?.src);
    if ((!native && !baseSrc) || !id) return [];
    const category =
      text(row.category) ?? text(row.group) ?? membership.get(id);
    const baseContent: EmojiIconContent = native
      ? {
          type: "emoji",
          text: native,
          ...(text(row.unified ?? firstSkin?.unified)
            ? { hexcode: text(row.unified ?? firstSkin?.unified) }
            : {}),
        }
      : {
          type: "image",
          src: baseSrc!,
          ...(text(firstSkin?.name) ? { alt: text(firstSkin?.name) } : {}),
        };
    const variants: EmojiIconVariant[] = skinRows.flatMap((skin, index) => {
      const skinNative = text(skin.native) ?? text(skin.emoji);
      const skinSrc = text(skin.src);
      if (
        (!skinNative && !skinSrc) ||
        (skinNative === native && !skinSrc) ||
        (skinSrc === baseSrc && index === 0)
      )
        return [];
      const rawTone = skin.skin_tone ?? skin.tone ?? skin.skinTone;
      const tone =
        rawTone !== undefined
          ? toneFrom(rawTone)
          : skinNative
            ? sequenceTone(
                text(skin.unified) ??
                  [...skinNative]
                    .map((char) => char.codePointAt(0)!.toString(16))
                    .join("-"),
              )
            : index >= 1 && index <= 5
              ? (index as EmojiIconTone)
              : undefined;
      const unified =
        text(skin.unified) ?? text(skin.id) ?? `${id}-skin-${index + 1}`;
      const hexcode = text(skin.unified);
      const content: EmojiIconContent = skinNative
        ? { type: "emoji", text: skinNative, ...(hexcode ? { hexcode } : {}) }
        : {
            type: "image",
            src: skinSrc!,
            ...(text(skin.name) ? { alt: text(skin.name) } : {}),
          };
      return [
        {
          id: unified.toLowerCase(),
          label: text(skin.name),
          ...(tone !== undefined ? { tone } : {}),
          content,
        },
      ];
    });
    const aliases = [
      id,
      ...(sourceAliases.get(id) ?? []),
      ...strings(row.aliases),
      ...strings(row.short_names),
      ...strings(row.shortcodes),
      ...strings(row.emoticons),
    ];
    if (text(row.shortcode)) aliases.push(row.shortcode as string);
    const keywords = [...strings(row.keywords), ...strings(row.tags)];
    return [
      {
        id,
        label: text(row.name) ?? id,
        content: baseContent,
        ...(category ? { category } : {}),
        keywords,
        shortcodes: aliases,
        ...(variants.length ? { variants } : {}),
        metadata: { ...row, source: "emoji-mart" },
      },
    ];
  });
  const categories = categoryNames.length
    ? categoryNames
    : [
        ...new Set(
          items.map((item) => item.category).filter((x): x is string => !!x),
        ),
      ];
  return Object.freeze({
    items: Object.freeze(items),
    categories: Object.freeze(categories),
  });
}

export function fromFrimousse(data: unknown): EmojiIconAdapterResult<Row> {
  const root = record(data);
  if (!root)
    return Object.freeze({
      items: Object.freeze([]),
      categories: Object.freeze([]),
    });
  const emojiRows = records(root.emojis);
  const categoryRows = records(root.categories);
  const labels = Object.fromEntries(
    categoryRows.flatMap((category) => {
      const index = category.index;
      const label = text(category.label);
      return typeof index === "number" && label ? [[String(index), label]] : [];
    }),
  );
  const items = emojiRows.flatMap((row): EmojiIconItem<Row>[] => {
    const native = text(row.emoji);
    const id = text(row.id) ?? text(row.hexcode)?.toLowerCase() ?? native;
    if (!native || !id) return [];
    const skinMap = record(row.skins) ?? {};
    const variants: EmojiIconVariant[] = Object.entries(skinMap).flatMap(
      ([key, value]) => {
        const skinEmoji = text(value);
        if (!skinEmoji) return [];
        const tone = toneFrom(key);
        return [
          {
            id: `tone-${key}`,
            ...(tone !== undefined ? { tone } : {}),
            content: { type: "emoji", text: skinEmoji },
          },
        ];
      },
    );
    return [
      {
        id,
        label: text(row.label) ?? id,
        content: {
          type: "emoji",
          text: native,
          ...(text(row.hexcode) ? { hexcode: text(row.hexcode) } : {}),
        },
        ...(categoryFrom(row.category, labels)
          ? { category: categoryFrom(row.category, labels) }
          : {}),
        keywords: strings(row.tags),
        shortcodes: [...strings(row.aliases), ...strings(row.shortcodes)],
        ...(variants.length ? { variants } : {}),
        metadata: { ...row, source: "frimousse" },
      },
    ];
  });
  const categories = categoryRows
    .map((category) => categoryFrom(category.index))
    .filter((id): id is string => !!id);
  return Object.freeze({
    items: Object.freeze(items),
    categories: Object.freeze(categories),
    categoryLabels: Object.freeze(labels),
  });
}
