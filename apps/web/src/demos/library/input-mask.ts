/** Example policy. Formatting is optional and is not part of InputGroup. */
import creditCardType from "credit-card-type";

export const PHONE_FORMATS = {
  "US +1": { format: "(###) ###-####", placeholder: "(415) 555-0123" },
  "UK +44": { format: "#### ######", placeholder: "7700 900123" },
  "ID +62": { format: "### #### #####", placeholder: "812 3456 78901" },
} as const;

export const CURRENCY_FORMATS = {
  USD: { prefix: "$", thousandSeparator: ",", decimalSeparator: "." },
  IDR: { prefix: "Rp ", thousandSeparator: ".", decimalSeparator: "," },
  EUR: { prefix: "€ ", thousandSeparator: ".", decimalSeparator: "," },
} as const;

export function cardDetails(text: string) {
  const digits = text.replace(/\D/g, "");
  const candidates = digits ? creditCardType(digits) : [];
  const card = candidates.length === 1 ? candidates[0] : undefined;
  const length = card ? Math.max(...card.lengths) : 19;
  const gaps = [...(card?.gaps ?? [4, 8, 12])];
  if (card?.type !== "american-express") {
    for (let gap = (gaps.at(-1) ?? 0) + 4; gap < Math.min(length, digits.length); gap += 4) gaps.push(gap);
  }
  const format = Array.from({ length }, (_, index) => `${gaps.includes(index) ? " " : ""}#`).join("");
  return { network: card?.niceType, format, mask: "" };
}

export function parseDate(text: string) {
  const match = text.match(/^(\d{2}) \/ (\d{2}) \/ (\d{4})$/);
  if (!match) return null;
  const [, dayText, monthText, yearText] = match;
  const day = Number(dayText), month = Number(monthText), year = Number(yearText);
  const date = new Date(Date.UTC(year, month - 1, day));
  return year >= 1000 && date.getUTCFullYear() === year && date.getUTCMonth() + 1 === month && date.getUTCDate() === day ? text : null;
}

export function parseTime(text: string) {
  const match = text.match(/^(\d{2}):(\d{2})$/);
  return match && Number(match[1]) < 24 && Number(match[2]) < 60 ? text : null;
}
