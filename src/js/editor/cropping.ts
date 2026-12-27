import { frame } from './model.ts';
import type { Crop, Doc, ImageLayer, Layer, TextLayer } from './model.ts';
import { boxesIn, LAYOUTS } from './layouts.ts';

export const WHOLE: Crop = { x: 0, y: 0, w: 1, h: 1 };
const SMALLEST = 0.05;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(min, max), Math.max(min, value));
const near = (a: number, b: number) => Math.abs(a - b) < 0.5;

/** Cropping to (almost) everything is the same as not cropping. */
export const tidy = (c: Crop): Crop | undefined => (c.w > 0.995 && c.h > 0.995 ? undefined : c);

/** The largest crop of a shape around the same middle. `shape` is width / height, both as fractions of the picture. */
export function fitShape(from: Crop, shape: number): Crop {
  const w = Math.min(1, shape);
  const h = w / shape;
  return {
    x: clamp(from.x + from.w / 2 - w / 2, 0, 1 - w),
    y: clamp(from.y + from.h / 2 - h / 2, 0, 1 - h),
    w,
    h
  };
}

/** Drag the whole crop ('move') or the sides named in `handle` ('n', 'se'…). A fixed shape needs a corner. */
export function dragCrop(from: Crop, handle: string, dx: number, dy: number, shape: number | null): Crop {
  if (handle === 'move') {
    return { ...from, x: clamp(from.x + dx, 0, 1 - from.w), y: clamp(from.y + dy, 0, 1 - from.h) };
  }
  const west = handle.includes('w');
  const north = handle.includes('n');
  const right = from.x + from.w;
  const bottom = from.y + from.h;
  const roomW = west ? right : 1 - from.x;
  const roomH = north ? bottom : 1 - from.y;
  let w = west ? from.w - dx : handle.includes('e') ? from.w + dx : from.w;
  let h = north ? from.h - dy : handle.includes('s') ? from.h + dy : from.h;
  if (shape) {
    w = clamp(Math.max(w, h * shape), Math.max(SMALLEST, SMALLEST * shape), Math.min(roomW, roomH * shape));
    h = w / shape;
  } else {
    w = clamp(w, SMALLEST, roomW);
    h = clamp(h, SMALLEST, roomH);
  }
  return { x: west ? right - w : from.x, y: north ? bottom - h : from.y, w, h };
}

/** Crop an added picture. What stays visible doesn't move or change size. */
export function cropLayer(layer: ImageLayer, crop: Crop | undefined): void {
  const from = layer.crop ?? WHOLE;
  const to = crop ?? WHOLE;
  const fullW = layer.w / from.w;
  const fullH = layer.h / from.h;
  const dx = (to.x + to.w / 2 - from.x - from.w / 2) * fullW * (layer.flip ? -1 : 1);
  const dy = (to.y + to.h / 2 - from.y - from.h / 2) * fullH;
  const angle = (layer.rotate * Math.PI) / 180;
  layer.x += dx * Math.cos(angle) - dy * Math.sin(angle);
  layer.y += dx * Math.sin(angle) + dy * Math.cos(angle);
  layer.w = to.w * fullW;
  layer.h = to.h * fullH;
  layer.crop = crop;
}

/**
 * Crop the meme's main picture; `ratio` is the new height / width. Unlike switching layout this keeps every
 * style: captions stay in their spots, and things added on top stay on the same part of the picture.
 */
export function cropPhoto(doc: Doc, crop: Crop | undefined, ratio: number): void {
  const layout = LAYOUTS.find(l => l.id === doc.layout) ?? LAYOUTS[0]!;
  const old = doc.photo;
  const from = old.crop ?? WHOLE;
  const to = crop ?? WHOLE;
  const before = layout.build(doc.ratio, boxesIn(doc));
  doc.photo = { ...old, crop };
  doc.ratio = ratio;
  const after = layout.build(ratio, boxesIn(doc));

  // A long caption may have pushed the picture down.
  const pushed = old.y - before.photo.y;
  const photo = { ...doc.photo, ...after.photo, y: after.photo.y + pushed };
  doc.photo = photo;
  doc.h = after.h + pushed;

  const k = (photo.w * from.w) / (old.w * to.w);
  const left = old.x + ((to.x - from.x) / from.w) * old.w;
  const top = old.y + ((to.y - from.y) / from.h) * old.h;
  const { w: fw, h: fh, ox, oy } = frame(doc);

  /** Words are never cropped away: they slide back inside the edge. */
  const inside = (l: TextLayer): TextLayer => {
    const halfW = Math.min(l.w, fw) / 2;
    const halfH = Math.min(l.maxH || l.size * 1.3, fh) / 2;
    return { ...l, x: clamp(l.x, halfW - ox, fw - ox - halfW), y: clamp(l.y, halfH - oy, fh - oy - halfH) };
  };
  const follow = (l: Layer): Layer => {
    const place = { x: photo.x + (l.x - left) * k, y: photo.y + (l.y - top) * k };
    if (l.type !== 'text') {
      return { ...l, ...place, w: l.w * k, h: l.h * k };
    }
    const grow = l.sticker ? k : Math.min(k, Math.max(1, 960 / l.w));
    const moved = { ...l, ...place, w: l.w * grow, size: l.size * grow, maxH: l.maxH * grow };
    return l.sticker ? moved : inside(moved);
  };

  const spots = (layers: Layer[]) =>
    new Map(layers.flatMap(l => (l.type === 'text' && l.slot != null ? [[l.slot, l] as const] : [])));
  const oldSpots = spots(before.layers);
  const newSpots = spots(after.layers);
  const filled = new Set(doc.layers.flatMap(l => l.slot ?? []));

  const layers = doc.layers.flatMap((l): Layer[] => {
    if (l.deco) {
      const at = before.layers.findIndex(b => b.deco && near(b.x, l.x) && near(b.y, l.y) && near(b.w, l.w));
      const target = after.layers[at];
      return [l.type === 'rect' && target?.type === 'rect' ? { ...l, x: target.x, y: target.y, w: target.w, h: target.h } : l]; // prettier-ignore
    }
    if (l.type === 'text' && l.slot != null) {
      const a = oldSpots.get(l.slot);
      const b = newSpots.get(l.slot);
      if (!b) {
        return l.text ? [follow({ ...l, was: l.slot, slot: undefined, preset: undefined })] : [];
      }
      if (!a) {
        return [l];
      }
      return [
        inside({
          ...l,
          x: b.x + l.x - a.x,
          y: b.y + l.y - a.y,
          w: (b.w * l.w) / a.w,
          size: (b.size * l.size) / a.size,
          maxH: a.maxH ? (b.maxH * l.maxH) / a.maxH : l.maxH
        })
      ];
    }
    const back =
      l.type === 'text' && l.was != null && !oldSpots.has(l.was) && !filled.has(l.was) && newSpots.get(l.was);
    if (back) {
      // Its spot is in the picture again.
      filled.add(back.slot!);
      const { x, y, w, size, maxH, slot } = back;
      return [{ ...l, x, y, w, size, maxH, slot, was: undefined, preset: '' } as TextLayer];
    }
    return [follow(l)];
  });
  for (const [slot, spot] of newSpots) {
    if (!oldSpots.has(slot) && !filled.has(slot)) {
      layers.push(spot);
    }
  }
  doc.layers = layers;
}
