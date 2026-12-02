// Zero-bundle DiceBear starters: demos use the HTTP API (no npm dep,
// only the requested SVG loads). Self-hosted/offline alternative is
// per-style JSON imports (`import dylan from '@dicebear/styles/dylan.json'`)
// — never `import *`, never bulk `@dicebear/collection`-style imports.
// Style licenses vary (CC0/CC-BY, etc.): see dicebear.com/licenses.
export const DICE_API_VERSION = '10.x';

export const DICE_SHOWCASE = ['dylan', 'gaze', 'glass', 'clay', 'critters', 'line-face', 'sprouts', 'thumbs', 'open-peeps'] as const;
export type DiceShowcaseStyle = (typeof DICE_SHOWCASE)[number];

// Full DiceBear 10.x catalog holds 61 styles; swap the style slug for the rest.
export const DICE_STYLE_COUNT = 61;

export type DiceStyle = DiceShowcaseStyle | (string & {});

export interface DiceOptions {
  seed?: string;
  backgroundColor?: string | string[];
  skinColor?: string;
  size?: number;
}

function normalizeColor(value: string): string {
  return value.replace(/^#+/, '');
}

export function diceAvatarUrl(
  style: DiceStyle,
  seedOrOptions?: string | DiceOptions,
  maybeOptions?: DiceOptions,
): string {
  const base: DiceOptions =
    typeof seedOrOptions === 'string' ? { ...maybeOptions, seed: seedOrOptions } : { ...seedOrOptions };
  const seed = base.seed ?? 'ghost';
  const params = new URLSearchParams();
  params.set('seed', seed);
  if (base.backgroundColor !== undefined) {
    const colors = Array.isArray(base.backgroundColor) ? base.backgroundColor : [base.backgroundColor];
    const csv = colors.map(normalizeColor).filter(Boolean).join(',');
    if (csv) params.set('backgroundColor', csv);
  }
  if (base.size !== undefined) params.set('size', String(base.size));
  if (base.skinColor) params.set('skinColor', normalizeColor(base.skinColor));
  return `https://api.dicebear.com/${DICE_API_VERSION}/${style}/svg?${params.toString()}`;
}

export function diceAvatarUrls(
  seeds: string[],
  style: DiceStyle,
  baseOptions?: Omit<DiceOptions, 'seed'>,
): string[] {
  return seeds.map((seed) => diceAvatarUrl(style, { ...baseOptions, seed }));
}
