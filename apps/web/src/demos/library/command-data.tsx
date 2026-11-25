/** Caller-owned saved prompt records used by the compact Command gallery example. */
export type SavedPrompt = {
  id: string;
  title: string;
  content: string;
  group: "Saved prompts" | "Actions";
  disabled?: boolean;
};

export const SAVED_PROMPTS: SavedPrompt[] = [
  { id: "meeting-recap", title: "Meeting recap", content: "Turn these meeting notes into a short recap. Start with the decision, then list owners and due dates.", group: "Saved prompts" },
  { id: "weekly-update", title: "Weekly update", content: "Write a weekly update with progress, next steps, and any blockers.", group: "Saved prompts" },
  { id: "rewrite", title: "Rewrite clearly", content: "Rewrite this draft in clear, direct language and keep its meaning.", group: "Saved prompts" },
  { id: "delete", title: "Delete conversation", content: "Delete the current conversation.", group: "Actions", disabled: true },
];
