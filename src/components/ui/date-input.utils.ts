import { addDateDays, isValidDateOnly, parseDisplayDate, resolveDateFormat, type DatePickerFormatOptions } from "./date-picker";

export type DateInputParseOptions = DatePickerFormatOptions & { naturalLanguage?: boolean; referenceDate?: string };

function localToday() {
  const now = new Date();
  return `${String(now.getFullYear()).padStart(4, "0")}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function shiftReference(reference: string, amount: number): string | null {
  const [year, month, day] = reference.split("-").map(Number);
  const target = new Date(0);
  target.setUTCFullYear(year, month - 1, day + amount);
  return target.getUTCFullYear() >= 1 && target.getUTCFullYear() <= 9999 ? addDateDays(reference, amount) : null;
}

export function parseDateInput(text: string, options: DateInputParseOptions = {}): string | null {
  const input = text.trim();
  if (!input) return null;
  if (isValidDateOnly(input)) return input;
  const numeric = parseDisplayDate(input, options);
  if (numeric) return numeric;
  if (options.naturalLanguage === false) return null;
  const reference = options.referenceDate ?? localToday();
  if (!isValidDateOnly(reference)) return null;
  const phrase = input.toLocaleLowerCase("en").replace(/\s+/g, " ");
  if (phrase === "today") return reference;
  if (phrase === "yesterday") return shiftReference(reference, -1);
  if (phrase === "tomorrow") return shiftReference(reference, 1);
  if (phrase === "next week") return shiftReference(reference, 7);
  if (phrase === "last week") return shiftReference(reference, -7);
  const relative = /^in (\d{1,4}) (day|days|week|weeks)$/.exec(phrase);
  if (relative) return shiftReference(reference, Number(relative[1]) * (relative[2].startsWith("week") ? 7 : 1));
  const weekday = /^next (monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/.exec(phrase);
  if (weekday) {
    const target = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"].indexOf(weekday[1]);
    const [year, month, day] = reference.split("-").map(Number);
    const current = new Date(0); current.setUTCFullYear(year, month - 1, day);
    const delta = ((target - current.getUTCDay() + 7) % 7) || 7;
    return shiftReference(reference, delta);
  }
  return null;
}

export const dateInputFormat = resolveDateFormat;

/** Preserve the caret by its digit position; punctuation never consumes a date digit. */
export function maskDateInput(text: string, caret: number, options: DatePickerFormatOptions = {}) {
  if (isValidDateOnly(text) || /[^\d\s/.-]/.test(text)) return { text, caret };
  const format = /^\d{4,}-\d+-\d+$/.test(text) ? "YYYY-MM-DD" : dateInputFormat(options);
  const tokens = [...format.matchAll(/YYYY|YY|MM|DD/g)];
  const capacity=tokens.reduce((n,t)=>n+t[0].length,0);
  const groups=[...text.matchAll(/\d+/g)];
  const normalized=groups.length===tokens.length?text.replace(/\d+/g,(part,offset)=>part.slice(0,tokens[groups.findIndex(g=>g.index===offset)][0].length)):text;
  const digits = (normalized.match(/\d/g) ?? []).join("").slice(0,capacity);
  if (!digits && text) return { text, caret };
  let offset = 0, out = format.slice(0, tokens[0]?.index ?? 0);
  for (let index = 0; index < tokens.length && offset < digits.length; index++) {
    const token = tokens[index];
    out += digits.slice(offset, offset + token[0].length);
    offset += token[0].length;
    if (offset < digits.length && index < tokens.length - 1) {
      out += format.slice(token.index! + token[0].length, tokens[index + 1].index!);
    }
  }
  const last = tokens.at(-1);
  if (digits.length === capacity && last) out += format.slice(last.index! + last[0].length);
  const beforeCaret = text.slice(0, caret);
  const digitCount = (beforeCaret.match(/\d/g) ?? []).length;
  const outputDigits = [...out.matchAll(/\d/g)];
  let mappedCaret = digitCount ? (outputDigits[digitCount - 1]?.index ?? out.length - 1) + 1 : 0;
  if (/[^\d]$/.test(beforeCaret)) while (mappedCaret < out.length && !/\d/.test(out[mappedCaret])) mappedCaret++;
  return { text: out, caret: caret === text.length ? out.length : mappedCaret };
}
