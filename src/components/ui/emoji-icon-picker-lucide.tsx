import type { LucideIcon, LucideProps } from "lucide-react";
import type { EmojiIconContent } from "../../lib/emoji-icon-picker";
import { createEmojiIconProvider } from "./emoji-icon-picker-provider";

export interface LucideEmojiIconDefinition {
  name: string;
  label: string;
  icon: LucideIcon;
  /** Use the icon library's metadata; the first category owns its grid group. */
  categories?: readonly string[];
  tags?: readonly string[];
}

/** Static imports only. The caller chooses its icon collection and metadata. */
export function createLucideEmojiIconProvider(
  definitions: readonly LucideEmojiIconDefinition[],
) {
  const provider = createEmojiIconProvider<LucideProps>({
    id: "lucide",
    definitions: definitions.map(({ name, label, icon: Icon, categories, tags }) => ({
      name,
      label,
      categories,
      tags,
      style: "outline",
      corners: "round",
      render(props, content) {
        const iconContent = content as Extract<EmojiIconContent, { type: "icon" }>;
        const supported =
          (!iconContent.style || iconContent.style === "outline") &&
          (!iconContent.corners || iconContent.corners === "round") &&
          iconContent.weight === undefined;
        if (!supported) return null;
        const stroke =
          props.strokeWidth ?? iconContent.strokeWidth ?? "var(--icon-stroke)";
        const size = Number(props.size ?? 24);
        const width =
          props.absoluteStrokeWidth && Number.isFinite(size) && size > 0
            ? typeof stroke === "number"
              ? (stroke * 24) / size
              : `calc(${stroke} * ${24 / size})`
            : stroke;
        return (
          <Icon
            aria-hidden="true"
            {...props}
            strokeWidth={props.strokeWidth ?? iconContent.strokeWidth}
            style={{ strokeWidth: width, ...props.style }}
          />
        );
      },
    })),
    capabilities: {
      strokeWidth: true,
      absoluteStrokeWidth: true,
      styles: ["outline"],
      corners: ["round"],
    },
  });
  return {
    ...provider,
    renderIcon(
      content: EmojiIconContent,
      props: LucideProps = {},
    ) {
      return provider.renderIcon(content, props);
    },
  };
}
