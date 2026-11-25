import compactEmojis from "emojibase-data/en/compact.json";
import githubShortcodes from "emojibase-data/en/shortcodes/github.json";
import { fromEmojibase } from "./emoji-icon-picker-adapters";
import { createEmojiIconCatalog } from "./emoji-icon-picker";

/** Optional English Unicode17 data. No React, CSS, network, or persistent state. */
const data = fromEmojibase(
  compactEmojis.filter((item) => item.group !== undefined && item.group !== 2),
  githubShortcodes,
);
export const emojiIconPickerData = data.items;
export const emojiIconPickerCategories = [
  { id: "0", label: "Smileys & emotion" },
  { id: "1", label: "People & body" },
  { id: "3", label: "Animals & nature" },
  { id: "4", label: "Food & drink" },
  { id: "5", label: "Travel & places" },
  { id: "6", label: "Activities" },
  { id: "7", label: "Objects" },
  { id: "8", label: "Symbols" },
  { id: "9", label: "Flags" },
] as const;
export const emojiIconPickerCatalog = createEmojiIconCatalog(
  emojiIconPickerData,
  emojiIconPickerCategories.map((group) => group.id),
);
