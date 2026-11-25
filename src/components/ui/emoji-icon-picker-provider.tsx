import type { CSSProperties, ReactNode } from "react";
import type {
  EmojiIconContent,
  EmojiIconItem,
  EmojiIconProvider,
} from "../../lib/emoji-icon-picker";

export interface EmojiIconRenderOptions {
  readonly color?: string;
  readonly size?: number | string;
  readonly className?: string;
  readonly style?: CSSProperties;
}

export interface EmojiIconProviderDefinition<P extends object = EmojiIconRenderOptions> {
  readonly name: string;
  readonly label: string;
  readonly render: (props: P, content: Extract<EmojiIconContent, { type: "icon" }>) => ReactNode;
  readonly categories?: readonly string[];
  readonly tags?: readonly string[];
  readonly accent?: string;
  readonly metadata?: unknown;
  readonly style?: string;
  readonly weight?: string | number;
  readonly corners?: string;
  readonly strokeWidth?: number;
}

export interface CreateEmojiIconProviderOptions<P extends object = EmojiIconRenderOptions> {
  readonly id: string;
  readonly definitions: readonly EmojiIconProviderDefinition<P>[];
  readonly capabilities?: EmojiIconProvider["capabilities"];
}

export interface CreatedEmojiIconProvider<P extends object = EmojiIconRenderOptions> {
  readonly id: string;
  readonly items: readonly EmojiIconItem[];
  readonly categories: readonly string[];
  readonly capabilities?: EmojiIconProvider["capabilities"];
  renderIcon(content: EmojiIconContent, props: P): ReactNode;
}

/** Build a static, provider-neutral catalog over caller-owned native renderers. */
export function createEmojiIconProvider<P extends object = EmojiIconRenderOptions>(
  options: CreateEmojiIconProviderOptions<P>,
): CreatedEmojiIconProvider<P> {
  const { id, definitions } = options;
  if (!id?.trim()) throw new TypeError("Emoji icon provider ID must be non-empty");
  if (!Array.isArray(definitions)) throw new TypeError("Emoji icon definitions must be an array");

  const definitionsByName = new Map<string, { render: EmojiIconProviderDefinition<P>["render"]; content: Extract<EmojiIconContent, { type: "icon" }> }>();
  const categories: string[] = [];
  const items: EmojiIconItem[] = definitions.map((definition) => {
    const { name, label } = definition ?? {};
    if (!name?.trim() || !label?.trim()) throw new TypeError("Emoji icon definitions need non-empty names and labels");
    if (definitionsByName.has(name)) throw new TypeError(`Duplicate emoji icon name for ${id}: ${name}`);
    if (typeof definition.render !== "function") throw new TypeError(`Emoji icon ${id}:${name} needs a renderer`);
    for (const category of definition.categories ?? [])
      if (category && !categories.includes(category)) categories.push(category);
    const content: Extract<EmojiIconContent, { type: "icon" }> = {
      type: "icon",
      provider: id,
      name,
      ...(definition.style !== undefined ? { style: definition.style } : {}),
      ...(definition.weight !== undefined ? { weight: definition.weight } : {}),
      ...(definition.corners !== undefined ? { corners: definition.corners } : {}),
      ...(definition.strokeWidth !== undefined ? { strokeWidth: definition.strokeWidth } : {}),
    };
    definitionsByName.set(name, { render: definition.render, content });
    return Object.freeze({
      id: `${id}:${name}`,
      label,
      content: Object.freeze(content),
      ...(definition.categories?.[0] ? { category: definition.categories[0] } : {}),
      ...(definition.categories ? { categories: Object.freeze([...definition.categories]) } : {}),
      ...(definition.tags ? { keywords: Object.freeze([...definition.tags]) } : {}),
      shortcodes: Object.freeze([name]),
      ...(definition.accent !== undefined ? { accent: definition.accent } : {}),
      ...(definition.metadata !== undefined ? { metadata: definition.metadata } : {}),
    });
  });
  const frozenCategories = Object.freeze(categories);
  const frozenItems = Object.freeze(items);
  const capabilities = options.capabilities
    ? Object.freeze({
        ...options.capabilities,
        ...(options.capabilities.styles ? { styles: Object.freeze([...options.capabilities.styles]) } : {}),
        ...(options.capabilities.weights ? { weights: Object.freeze([...options.capabilities.weights]) } : {}),
        ...(options.capabilities.corners ? { corners: Object.freeze([...options.capabilities.corners]) } : {}),
      })
    : undefined;
  return Object.freeze({
    id,
    items: frozenItems,
    categories: frozenCategories,
    ...(capabilities ? { capabilities } : {}),
    renderIcon(content: EmojiIconContent, props: P): ReactNode {
      if (content.type !== "icon" || content.provider !== id) return null;
      const definition = definitionsByName.get(content.name);
      if (!definition) return null;
      if (content.style !== undefined && content.style !== definition.content.style) return null;
      if (content.weight !== undefined && content.weight !== definition.content.weight) return null;
      if (content.corners !== undefined && content.corners !== definition.content.corners) return null;
      return definition.render(props, content);
    },
  });
}
