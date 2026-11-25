export type TagValidation = (value: string, acceptedValues: readonly string[]) => boolean | string | undefined;
export type TagRejectionKind = "invalid" | "limit" | "configuration";

export const splitTagInput = (raw: string): string[] => raw.split(/[\n,]+/u).map(value => value.trim()).filter(Boolean);

export const normalizeTagMax = (max: number | undefined): number | undefined =>
  max !== undefined && Number.isFinite(max) && Number.isInteger(max) && max >= 0 ? max : undefined;

export const findCaseInsensitive = (values: readonly string[], value: string): string | undefined =>
  values.find(item => item.toLowerCase() === value.toLowerCase());

export function normalizeAcceptedValues(values: readonly string[]): string[] {
  return [...new Set(values.map(value => value.trim()).filter(Boolean))];
}

export function normalizeSuggestions(values: readonly string[]): string[] {
  return normalizeAcceptedValues(values).filter((value, index, all) =>
    all.findIndex(item => item.toLowerCase() === value.toLowerCase()) === index);
}

export interface TagCommitResult {
  accepted: string[];
  rejected: string[];
  message?: string;
  rejectionKind?: TagRejectionKind;
}

export function commitTagInput(raw: string, acceptedValues: readonly string[],
  options: { max?: number; validate?: TagValidation } = {}): TagCommitResult {
  const accepted = normalizeAcceptedValues(acceptedValues);
  const tokens = splitTagInput(raw);
  const max = normalizeTagMax(options.max);
  if (options.max !== undefined && max === undefined) {
    return { accepted, rejected: tokens, message: "Limit must be a non-negative whole number.", rejectionKind: "configuration" };
  }
  for (const [index, entry] of tokens.entries()) {
    if (accepted.includes(entry)) continue;
    if (max !== undefined && accepted.length >= max) {
      return { accepted, rejected: tokens.slice(index), message: `Choose up to ${max} labels.`, rejectionKind: "limit" };
    }
    const validation = options.validate?.(entry, accepted);
    if (validation === false || typeof validation === "string") {
      return { accepted, rejected: tokens.slice(index), message: typeof validation === "string" && validation.trim()
        ? validation : `“${entry}” is not a valid label.`, rejectionKind: "invalid" };
    }
    accepted.push(entry);
  }
  return { accepted, rejected: [] };
}
