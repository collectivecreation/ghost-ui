// Compatibility import. Canonical commits are owned by the shared TagInput policy.
export {
  commitTagInput,
  findCaseInsensitive,
  normalizeAcceptedValues,
  normalizeSuggestions,
  normalizeTagMax,
  splitTagInput,
} from "@/components/ui/internal/tag-input-policy";
export type {
  TagCommitResult,
  TagRejectionKind,
  TagValidation,
} from "@/components/ui/internal/tag-input-policy";
