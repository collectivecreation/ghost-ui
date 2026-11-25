/** Opt-in browser accent extraction. Importing this module is safe during SSR. */
const SAMPLE_LIMIT = 4096;

function colorQuality(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const saturation = max === 0 ? 0 : (max - min) / max;
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  if (luminance < 0.12 || luminance > 0.94 || saturation < 0.28) return 0;
  const midTone = Math.max(0, 1 - Math.abs(luminance - 0.54) / 0.55);
  return saturation * midTone;
}

/** Choose an accent from a bounded pixel sample, ignoring transparent and neutral noise. */
export function accentFromPixels(pixels: Uint8ClampedArray): string | null {
  if (
    !(pixels instanceof Uint8ClampedArray) ||
    pixels.length === 0 ||
    pixels.length % 4 !== 0
  )
    return null;
  const total = pixels.length / 4;
  const stride = Math.max(1, Math.ceil(total / SAMPLE_LIMIT));
  const candidates: { r: number; g: number; b: number; quality: number }[] = [];
  for (let pixel = 0; pixel < total; pixel += stride) {
    const offset = pixel * 4;
    if (pixels[offset + 3]! < 96) continue;
    const r = pixels[offset]!;
    const g = pixels[offset + 1]!;
    const b = pixels[offset + 2]!;
    const quality = colorQuality(r, g, b);
    if (quality > 0) candidates.push({ r, g, b, quality });
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.quality - a.quality);
  const chosen = candidates.slice(
    0,
    Math.max(1, Math.ceil(candidates.length * 0.25)),
  );
  const weight = chosen.reduce((sum, pixel) => sum + pixel.quality, 0);
  const channels = ["r", "g", "b"] as const;
  const rgb = channels.map((channel) =>
    Math.round(
      chosen.reduce((sum, pixel) => sum + pixel[channel] * pixel.quality, 0) /
        weight,
    ),
  );
  return `#${rgb.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

export type EmojiIconAccentSource =
  | { readonly emoji: string }
  | { readonly src: string };
export interface DetectEmojiIconAccentOptions {
  readonly signal?: AbortSignal;
  readonly size?: number;
}

function canvasAccent(
  draw: (context: CanvasRenderingContext2D, size: number) => void,
  size: number,
): string | null {
  if (
    typeof document === "undefined" ||
    typeof document.createElement !== "function"
  )
    return null;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;
    draw(context, size);
    return accentFromPixels(context.getImageData(0, 0, size, size).data);
  } catch {
    // Canvas may be unsupported or tainted by a cross-origin image.
    return null;
  }
}

/**
 * Explicitly sample a native glyph or caller supplied image. Image colors can be
 * unavailable when the host blocks cross-origin canvas access; that returns null.
 */
export function detectEmojiIconAccent(
  source: EmojiIconAccentSource,
  options: DetectEmojiIconAccentOptions = {},
): Promise<string | null> {
  if (options.signal?.aborted) return Promise.resolve(null);
  const size = Number.isFinite(options.size)
    ? Math.min(128, Math.max(16, Math.floor(options.size!)))
    : 64;
  if ("emoji" in source) {
    return Promise.resolve(
      canvasAccent((context, canvasSize) => {
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.font = `${Math.floor(canvasSize * 0.76)}px sans-serif`;
        context.fillText(source.emoji, canvasSize / 2, canvasSize / 2);
      }, size),
    );
  }
  if (typeof document === "undefined" || typeof Image === "undefined")
    return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    let image: HTMLImageElement;
    try {
      image = new Image();
    } catch {
      resolve(null);
      return;
    }
    image.crossOrigin = "anonymous";
    const cleanup = () => {
      image.onload = null;
      image.onerror = null;
      options.signal?.removeEventListener("abort", onAbort);
    };
    const finish = (value: string | null) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };
    const onAbort = () => finish(null);
    options.signal?.addEventListener("abort", onAbort, { once: true });
    image.onload = () =>
      finish(
        canvasAccent((context, canvasSize) => {
          context.drawImage(image, 0, 0, canvasSize, canvasSize);
        }, size),
      );
    image.onerror = () => finish(null);
    try {
      image.src = source.src;
    } catch {
      finish(null);
    }
  });
}
