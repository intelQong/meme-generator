import type { Crop, Effects, FilterId } from './model.ts';
import { context2d } from '../ui.ts';

/** Safari's canvas filters aren't dependable, so every effect here works on the pixels directly. */

/** Three rows of [red, green, blue, offset]: each output channel as a mix of the input channels. */
type Matrix = readonly number[];

type Rgb = readonly [number, number, number];

const IDENTITY: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

const saturation = (s: number): Matrix => {
  const [r, g, b] = [0.299 * (1 - s), 0.587 * (1 - s), 0.114 * (1 - s)];
  return [r + s, g, b, 0, r, g + s, b, 0, r, g, b + s, 0];
};
const contrast = (c: number): Matrix => {
  const o = 128 * (1 - c);
  return [c, 0, 0, o, 0, c, 0, o, 0, 0, c, o];
};
const shift = (r: number, g: number, b: number): Matrix => [1, 0, 0, r, 0, 1, 0, g, 0, 0, 1, b];

/** One matrix that does `first`, then `next`. */
function then(first: Matrix, next: Matrix): Matrix {
  const out: number[] = [];
  for (let row = 0; row < 3; row++) {
    const [a, b, c, o] = next.slice(row * 4, row * 4 + 4) as [number, number, number, number];
    for (let col = 0; col < 4; col++) {
      out.push(a * first[col]! + b * first[col + 4]! + c * first[col + 8]! + (col === 3 ? o : 0));
    }
  }
  return out;
}
const chain = (...steps: Matrix[]) => steps.reduce(then, IDENTITY);

interface Filter {
  matrix: Matrix;
  /** Colours for shadows, middle and highlights, replacing the picture's own. */
  map?: readonly [Rgb, Rgb, Rgb];
}

const FILTERS: Record<FilterId, Filter> = {
  none: { matrix: IDENTITY },
  mono: { matrix: saturation(0) },
  noir: { matrix: chain(saturation(0), contrast(1.7), shift(-12, -12, -12)) },
  sepia: { matrix: [0.393, 0.769, 0.189, -10, 0.349, 0.686, 0.168, -10, 0.272, 0.534, 0.131, -10] },
  vivid: { matrix: chain(saturation(1.55), contrast(1.15)) },
  faded: { matrix: chain(saturation(0.7), contrast(0.75), shift(18, 14, 16)) },
  warm: { matrix: chain(saturation(1.15), shift(22, 6, -24)) },
  cold: { matrix: chain(saturation(0.9), shift(-20, 2, 26)) },
  negative: { matrix: [-1, 0, 0, 255, 0, -1, 0, 255, 0, 0, -1, 255] },
  night: { matrix: contrast(1.3), map: [[0, 12, 4], [20, 150, 50], [190, 255, 190]] }, // prettier-ignore
  thermal: { matrix: contrast(1.25), map: [[20, 0, 110], [225, 30, 80], [255, 245, 90]] }, // prettier-ignore
  poster: { matrix: contrast(1.5), map: [[24, 18, 74], [232, 40, 92], [255, 226, 120]] } // prettier-ignore
};

export const NO_EFFECTS: Effects = {
  filter: 'none',
  fry: 0,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  blur: 0,
  pixelate: 0,
  vignette: 0,
  grain: 0
};

export const PRESETS: { name: string; filter: FilterId; fry: number }[] = [
  { name: 'Original', filter: 'none', fry: 0 },
  { name: 'Deep fried', filter: 'none', fry: 60 },
  { name: 'Nuked', filter: 'none', fry: 100 },
  { name: 'Vivid', filter: 'vivid', fry: 0 },
  { name: 'B&W', filter: 'mono', fry: 0 },
  { name: 'Noir', filter: 'noir', fry: 0 },
  { name: 'Sepia', filter: 'sepia', fry: 0 },
  { name: 'Faded', filter: 'faded', fry: 0 },
  { name: 'Warm', filter: 'warm', fry: 0 },
  { name: 'Cold', filter: 'cold', fry: 0 },
  { name: 'Night cam', filter: 'night', fry: 0 },
  { name: 'Thermal', filter: 'thermal', fry: 0 },
  { name: 'Pop art', filter: 'poster', fry: 0 },
  { name: 'Negative', filter: 'negative', fry: 0 }
];

export const isPlain = (fx: Effects | undefined): boolean =>
  !fx || (Object.keys(NO_EFFECTS) as (keyof Effects)[]).every(key => fx[key] === NO_EFFECTS[key]);

/** Repeatable noise from -1 to 1, so the preview and the export get the same grain. */
function noise(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 2147483647.5 - 1;
}

/** Apply colour, blur, grain and frying in place. */
export function processPixels(data: Uint8ClampedArray, w: number, h: number, fx: Effects): void {
  if (fx.blur) {
    const radius = Math.max(1, Math.round((fx.blur / 100) * 0.035 * Math.max(w, h)));
    boxBlur(data, w, h, radius);
    boxBlur(data, w, h, radius);
  }

  const fry = fx.fry / 100;
  const { matrix, map } = FILTERS[fx.filter];
  const m = chain(
    matrix,
    saturation(1 + fx.saturation / 100),
    contrast(1 + (fx.contrast / 100) * (fx.contrast > 0 ? 1.5 : 0.8)),
    shift(fx.brightness + fx.warmth * 0.5, fx.brightness, fx.brightness - fx.warmth * 0.5),
    fry ? chain(saturation(1 + 2.4 * fry), contrast(1 + 1.1 * fry), shift(38 * fry, 8 * fry, -30 * fry)) : IDENTITY
  );
  const [a, b, c, d, e, f, g, i, j, k, l, o] = m as [
    number, number, number, number, number, number, number, number, number, number, number, number
  ]; // prettier-ignore

  for (let p = 0; p < data.length; p += 4) {
    const red = data[p]!;
    const green = data[p + 1]!;
    const blue = data[p + 2]!;
    data[p] = a * red + b * green + c * blue + d;
    data[p + 1] = e * red + f * green + g * blue + i;
    data[p + 2] = j * red + k * green + l * blue + o;
  }

  if (map) {
    recolor(data, map);
  }
  if (fry) {
    sharpen(data, w, h, 2.2 * fry);
    smearColor(data, w, h, fry);
  }

  const grain = fx.grain * 0.7 + fry * 26;
  const vignette = fx.vignette / 100;
  if (grain || vignette) {
    // Grain keeps the same apparent size whatever the resolution.
    const cell = Math.max(1, Math.max(w, h) / 900);
    for (let y = 0, p = 0; y < h; y++) {
      const dy = (y / h) * 2 - 1;
      for (let x = 0; x < w; x++, p += 4) {
        const dx = (x / w) * 2 - 1;
        const shade = 1 - vignette * Math.min(1, Math.max(0, (dx * dx + dy * dy - 0.35) / 1.4));
        const add = grain ? noise(Math.floor(x / cell), Math.floor(y / cell)) * grain : 0;
        data[p] = data[p]! * shade + add;
        data[p + 1] = data[p + 1]! * shade + add;
        data[p + 2] = data[p + 2]! * shade + add;
      }
    }
  }
}

function recolor(data: Uint8ClampedArray, [low, mid, high]: readonly [Rgb, Rgb, Rgb]): void {
  for (let p = 0; p < data.length; p += 4) {
    const light = (0.299 * data[p]! + 0.587 * data[p + 1]! + 0.114 * data[p + 2]!) / 127.5;
    const [from, to, t] = light < 1 ? [low, mid, light] : [mid, high, light - 1];
    data[p] = from[0] + (to[0] - from[0]) * t;
    data[p + 1] = from[1] + (to[1] - from[1]) * t;
    data[p + 2] = from[2] + (to[2] - from[2]) * t;
  }
}

/** Running-sum blur: the cost doesn't grow with the radius. */
function boxBlur(data: Uint8ClampedArray, w: number, h: number, radius: number): void {
  const pass = (count: number, length: number, stride: number, step: number) => {
    const line = new Float32Array(length);
    const last = length - 1;
    for (let n = 0; n < count; n++) {
      for (let channel = 0; channel < 3; channel++) {
        const start = n * step + channel;
        for (let q = 0; q < length; q++) {
          line[q] = data[start + q * stride]!;
        }
        let sum = 0;
        for (let q = -radius; q <= radius; q++) {
          sum += line[Math.min(last, Math.max(0, q))]!;
        }
        for (let q = 0; q < length; q++) {
          data[start + q * stride] = sum / (radius * 2 + 1);
          sum += line[Math.min(last, q + radius + 1)]! - line[Math.max(0, q - radius)]!;
        }
      }
    }
  };
  pass(h, w, 4, w * 4);
  pass(w, h, w * 4, 4);
}

function sharpen(data: Uint8ClampedArray, w: number, h: number, amount: number): void {
  const from = data.slice();
  for (let y = 0; y < h; y++) {
    const up = y ? -w * 4 : 0;
    const down = y < h - 1 ? w * 4 : 0;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const left = x ? -4 : 0;
      const right = x < w - 1 ? 4 : 0;
      for (let q = p; q < p + 3; q++) {
        const around = (from[q + up]! + from[q + down]! + from[q + left]! + from[q + right]!) / 4;
        data[q] = from[q]! + amount * (from[q]! - around);
      }
    }
  }
}

/** Colour averaged over 8×8 blocks while brightness stays sharp: the look of a JPG saved a hundred times. */
function smearColor(data: Uint8ClampedArray, w: number, h: number, amount: number): void {
  const luma = (p: number) => 0.299 * data[p]! + 0.587 * data[p + 1]! + 0.114 * data[p + 2]!;
  for (let by = 0; by < h; by += 8) {
    for (let bx = 0; bx < w; bx += 8) {
      const endX = Math.min(w, bx + 8);
      const endY = Math.min(h, by + 8);
      const tint = [0, 0, 0];
      for (let y = by; y < endY; y++) {
        for (let x = bx; x < endX; x++) {
          const p = (y * w + x) * 4;
          const light = luma(p);
          tint[0]! += data[p]! - light;
          tint[1]! += data[p + 1]! - light;
          tint[2]! += data[p + 2]! - light;
        }
      }
      const count = (endX - bx) * (endY - by);
      for (let y = by; y < endY; y++) {
        for (let x = bx; x < endX; x++) {
          const p = (y * w + x) * 4;
          const light = luma(p);
          for (let q = 0; q < 3; q++) {
            data[p + q] = data[p + q]! * (1 - amount) + (light + tint[q]! / count) * amount;
          }
        }
      }
    }
  }
}

/* ---------- Pictures ---------- */

const SIZES = [160, 640, 1280, 2560, 4096];
const KEEP_UP_TO = 1280; // Only preview sizes are worth holding in memory.
const cache = new Map<string, HTMLCanvasElement>();
const imageIds = new WeakMap<HTMLImageElement, number>();
let nextId = 0;

function idOf(image: HTMLImageElement): number {
  const id = imageIds.get(image) ?? nextId++;
  imageIds.set(image, id);
  return id;
}

/** The part of a picture to draw, in its own pixels. */
const partOf = ({ naturalWidth: iw, naturalHeight: ih }: HTMLImageElement, crop?: Crop) =>
  [(crop?.x ?? 0) * iw, (crop?.y ?? 0) * ih, (crop?.w ?? 1) * iw, (crop?.h ?? 1) * ih] as const;

/** What to copy from a result of `withEffects`: finished copies are cropped already, the original isn't. */
export const sourceOf = (picture: HTMLImageElement | HTMLCanvasElement, crop?: Crop) =>
  picture instanceof HTMLImageElement ? partOf(picture, crop) : ([0, 0, picture.width, picture.height] as const);

/**
 * The picture with its effects, about as large as it will be drawn (`width` in real pixels).
 * Without effects that is the picture itself (see `sourceOf`), or a smaller copy when it is far bigger than needed.
 */
export function withEffects(
  image: HTMLImageElement,
  fx: Effects | undefined,
  width: number,
  crop?: Crop
): HTMLImageElement | HTMLCanvasElement {
  const [, , iw, ih] = partOf(image, crop);
  const longest = Math.max(iw, ih);
  const wanted = (width * longest) / iw;
  let side = Math.min(longest, SIZES.find(size => size >= wanted) ?? SIZES.at(-1)!);
  if (!fx || isPlain(fx)) {
    // Redrawing a huge photo on every touch is slow, so previews use a smaller copy.
    if (side > KEEP_UP_TO || longest < side * 1.5) {
      return image;
    }
    fx = NO_EFFECTS;
  }
  if (fx.blur) {
    side = Math.min(side, 900); // Nothing sharper than this survives a blur.
  }
  if (fx.fry) {
    // Fried pictures are small on purpose, and the same size everywhere so the export matches the preview.
    side = Math.min(longest, Math.round(900 - 5 * fx.fry));
  }

  const key = `${idOf(image)}:${side}:${JSON.stringify([fx, crop])}`;
  const ready = cache.get(key);
  if (ready) {
    return ready;
  }

  const base = shrunk(image, side, fx.pixelate, crop);
  const pixels = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height);
  if (fx !== NO_EFFECTS) {
    processPixels(pixels.data, pixels.width, pixels.height, fx);
  }
  const canvas = document.createElement('canvas');
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  context2d(canvas).putImageData(pixels, 0, 0);

  if (side <= KEEP_UP_TO) {
    cache.set(key, canvas);
    if (cache.size > 12) {
      cache.delete(cache.keys().next().value!);
    }
  }
  return canvas;
}

/** Preview-sized copies: shrinking a big photo is the slow part, and a slider needs it on every step. */
const shrunkCopies = new Map<string, ImageData>();

function shrunk(image: HTMLImageElement, side: number, pixelate: number, crop?: Crop): ImageData {
  const key = `${idOf(image)}:${side}:${pixelate}:${JSON.stringify(crop)}`;
  const ready = shrunkCopies.get(key);
  if (ready) {
    return ready;
  }
  const part = partOf(image, crop);
  const [, , iw, ih] = part;
  const longest = Math.max(iw, ih);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round((iw * side) / longest));
  canvas.height = Math.max(1, Math.round((ih * side) / longest));
  const ctx = context2d(canvas);
  if (pixelate) {
    const across = Math.max(4, Math.round(160 * (1 - pixelate / 100) ** 1.6));
    drawPixelated(ctx, image, part, across, Math.max(1, Math.round((across * ih) / iw)));
  } else {
    ctx.drawImage(image, ...part, 0, 0, canvas.width, canvas.height);
  }
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  if (side <= KEEP_UP_TO) {
    shrunkCopies.set(key, data);
    if (shrunkCopies.size > 9) {
      shrunkCopies.delete(shrunkCopies.keys().next().value!);
    }
  }
  return data;
}

function drawPixelated(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  part: ReturnType<typeof partOf>,
  across: number,
  down: number
): void {
  const small = document.createElement('canvas');
  small.width = across;
  small.height = down;
  context2d(small).drawImage(image, ...part, 0, 0, across, down);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, ctx.canvas.width, ctx.canvas.height);
}
