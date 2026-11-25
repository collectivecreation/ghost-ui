import type { EmojiIconItem } from "./emoji-icon-picker";

/** A small offline starter collection. Full and localized data are optional imports. */
export const emojiIconPickerDefaultItems: readonly EmojiIconItem[] = [
  ["😀", "grinning face", "happy smile"],
  ["🙂", "slightly smiling face", "smile"],
  ["😊", "smiling face with smiling eyes", "happy blush"],
  ["😂", "face with tears of joy", "laugh funny"],
  ["❤️", "red heart", "love"],
  ["👍", "thumbs up", "like approve"],
  ["🎉", "party popper", "celebration"],
  ["🚀", "rocket", "launch space"],
  ["🔬", "microscope", "science lab research"],
  ["✨", "sparkles", "magic shine"],
  ["✅", "check mark button", "done complete"],
  ["👀", "eyes", "look notice"],
  ["🙏", "folded hands", "thanks please"],
  ["💡", "light bulb", "idea"],
  ["🤔", "thinking face", "consider"],
  ["🔥", "fire", "hot great"],
].map(([text, label, keywords], index) => ({
  id: label.replaceAll(" ", "-"),
  label,
  content: { type: "emoji" as const, text },
  keywords: keywords.split(" "),
  shortcodes: [label.replaceAll(" ", "_")],
  category:
    index < 4 || index === 14
      ? "smileys"
      : index === 5 || index === 12
        ? "people"
        : "objects",
  accent:
    index < 4 || index === 14
      ? "#e7b52b"
      : text === "❤️" || text === "🔥"
        ? "#e75b52"
        : undefined,
  ...(text === "👍" || text === "🙏"
    ? {
        variants: ["🏻", "🏼", "🏽", "🏾", "🏿"].map((modifier, tone) => ({
          id: `tone-${tone + 1}`,
          tone: (tone + 1) as 1 | 2 | 3 | 4 | 5,
          content: { type: "emoji" as const, text: `${text}${modifier}` },
        })),
      }
    : {}),
}));

export const emojiIconPickerDefaultCategories = [
  { id: "smileys", label: "Smileys & emotion" },
  { id: "people", label: "People & body" },
  { id: "objects", label: "Objects" },
] as const;
