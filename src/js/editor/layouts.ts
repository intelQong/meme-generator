import { DOC_WIDTH, newRect, newText } from './model.ts';
import type { Doc, Layer, LayoutId, Photo, RectLayer, Slot, TextArea, TextLayer } from './model.ts';
import { layoutText } from './text-layout.ts';
import type { Measurer } from './text-layout.ts';
import { lookStyle } from './looks.ts';

/**
 * Meme layouts. Each returns the canvas, the picture's place and "slot" text layers.
 * `r` is the picture's height divided by its width.
 */
interface Built {
  h: number;
  bg: string;
  bar?: { top: number; bottom: number };
  photo: Omit<Photo, 'asset'>;
  layers: Layer[];
}

interface Layout {
  id: LayoutId;
  name: string;
  /** A text spot that was cropped away is null, so the others keep their numbers. */
  build(r: number, boxes: (TextArea | null)[] | null): Built;
}

const slot = (n: Slot, look: string, props: Partial<TextLayer>) => newText({ ...lookStyle(look), slot: n, ...props });
const deco = (props: Pick<RectLayer, 'x' | 'y' | 'w' | 'h'> & Partial<RectLayer>) => newRect({ deco: true, ...props });

export const LAYOUTS: Layout[] = [
  {
    id: 'classic',
    name: 'Classic',
    build(r, boxes) {
      const h = DOC_WIDTH * r;
      const areas: (TextArea | null)[] = boxes ?? [
        [0.02, 0.02, 0.96, Math.min(0.3, 0.2 / r)],
        [0.02, 1 - Math.min(0.3, 0.2 / r) - 0.02, 0.96, Math.min(0.3, 0.2 / r)]
      ];
      return {
        h,
        bg: '#ffffff',
        photo: { x: 0, y: 0, w: DOC_WIDTH, h },
        layers: areas.flatMap((area, i) => {
          if (!area) {
            return [];
          }
          const [x, y, w, bh, dark] = area;
          return slot(i, dark ? 'Plain' : 'Classic', {
            x: (x + w / 2) * DOC_WIDTH,
            y: (y + bh / 2) * h,
            w: w * DOC_WIDTH,
            maxH: bh * h,
            size: Math.min(110, bh * h * 0.62)
          });
        })
      };
    }
  },
  {
    id: 'caption',
    name: 'Caption bar',
    build(r) {
      return {
        h: 1000 * r + 160,
        bg: '#ffffff',
        bar: { top: 34, bottom: 34 },
        photo: { x: 0, y: 160, w: DOC_WIDTH, h: DOC_WIDTH * r },
        layers: [slot(0, 'Plain', { x: 500, y: 80, w: 920, size: 66, align: 'left' })]
      };
    }
  },
  {
    id: 'post',
    name: 'Social post',
    build(r) {
      const h = 900 * r;
      return {
        h: 270 + h + 50,
        bg: '#ffffff',
        bar: { top: 184, bottom: 30 },
        photo: { x: 50, y: 270, w: 900, h },
        layers: [
          slot(0, 'Plain', { x: 500, y: 230, w: 900, size: 46, align: 'left', font: 'Open Sans' }),
          deco({ x: 105, y: 105, w: 110, h: 110, radius: 1, fill: '#ffd60a' }),
          slot('name', 'Plain', { text: 'Your name', x: 560, y: 82, w: 740, size: 40, align: 'left' }),
          slot('handle', 'Plain', {
            text: '@yourhandle',
            x: 560,
            y: 132,
            w: 740,
            size: 34,
            align: 'left',
            font: 'Open Sans',
            fill: '#5b6470'
          })
        ]
      };
    }
  },
  {
    id: 'demotivational',
    name: 'Poster',
    build(r) {
      const w = 820;
      const h = w * r;
      return {
        h: h + 380,
        bg: '#000000',
        photo: { x: 90, y: 80, w, h },
        layers: [
          deco({ x: 500, y: 80 + h / 2, w: w + 22, h: h + 22, line: '#ffffff', lineWidth: 4 }),
          slot(0, 'Epic', { x: 500, y: h + 180, w: 900, maxH: 120, size: 96, fill2: '', shadow: 'none' }),
          slot(1, 'Plain', {
            x: 500,
            y: h + 290,
            w: 860,
            maxH: 110,
            size: 38,
            fill: '#ffffff',
            font: 'Libre Baskerville'
          })
        ]
      };
    }
  },
  {
    id: 'news',
    name: 'Breaking news',
    build(r) {
      const h = DOC_WIDTH * r;
      return {
        h,
        bg: '#000000',
        photo: { x: 0, y: 0, w: DOC_WIDTH, h },
        layers: [
          deco({ x: 500, y: h - 125, w: 1000, h: 110, fill: '#ffffff' }),
          deco({ x: 205, y: h - 208, w: 410, h: 66, fill: '#c8001e' }),
          deco({ x: 500, y: h - 35, w: 1000, h: 70, fill: '#10141c' }),
          slot(0, 'Plain', { x: 500, y: h - 125, w: 960, maxH: 96, size: 66, align: 'left', font: 'Oswald' }),
          slot('tag', 'Plain', {
            text: 'BREAKING NEWS',
            x: 205,
            y: h - 208,
            w: 380,
            maxH: 60,
            size: 46,
            fill: '#ffffff',
            font: 'Oswald'
          }),
          slot('ticker', 'Plain', {
            text: 'More on this story as it develops',
            x: 500,
            y: h - 35,
            w: 960,
            maxH: 60,
            size: 32,
            align: 'left',
            fill: '#ffffff',
            font: 'Roboto'
          })
        ]
      };
    }
  },
  {
    id: 'quote',
    name: 'Quote',
    build(r) {
      const h = DOC_WIDTH * r;
      return {
        h,
        bg: '#1b2233',
        photo: { x: 0, y: 0, w: DOC_WIDTH, h },
        layers: [
          deco({ x: 500, y: h / 2, w: 1000, h, fill: 'rgba(8, 12, 22, 0.6)' }),
          slot(0, 'Plain', {
            x: 500,
            y: h * 0.44,
            w: 820,
            maxH: h * 0.6,
            size: 78,
            fill: '#ffffff',
            accent: '#ffd60a',
            font: 'Playfair Display'
          }),
          slot(1, 'Plain', {
            x: 500,
            y: h * 0.86,
            w: 820,
            maxH: h * 0.12,
            size: 36,
            fill: '#ffffff',
            font: 'Montserrat'
          })
        ]
      };
    }
  },
  {
    id: 'free',
    name: 'Freestyle',
    build(r) {
      const h = DOC_WIDTH * r;
      return { h, bg: '#ffffff', photo: { x: 0, y: 0, w: DOC_WIDTH, h }, layers: [] };
    }
  }
];

/** The template's own text spots, as they fall on the cropped picture. */
export function boxesIn(doc: Doc): (TextArea | null)[] | null {
  const { boxes, photo } = doc;
  if (!boxes || doc.layout !== 'classic' || doc.collage) {
    return null;
  }
  const { crop } = photo;
  if (!crop) {
    return boxes;
  }
  const kept = boxes.map(([x, y, w, h, dark]): TextArea | null => {
    const left = Math.max(x, crop.x);
    const top = Math.max(y, crop.y);
    const width = Math.min(x + w, crop.x + crop.w) - left;
    const height = Math.min(y + h, crop.y + crop.h) - top;
    // Less than half a spot left isn't worth writing in.
    if (width <= 0 || height <= 0 || width * height < (w * h) / 2) {
      return null;
    }
    return [(left - crop.x) / crop.w, (top - crop.y) / crop.h, width / crop.w, height / crop.h, dark];
  });
  return kept.some(Boolean) ? kept : null;
}

/** Switch layout, carrying typed text across and keeping added layers in place over the picture. */
export function applyLayout(doc: Doc, id: LayoutId): Doc {
  const layout = LAYOUTS.find(l => l.id === id);
  if (!layout) {
    throw new Error(`Unknown layout ${id}`);
  }
  const built = layout.build(doc.ratio, boxesIn({ ...doc, layout: id }));
  const old = doc.photo;
  const k = built.photo.w / old.w;

  // `was` remembers the slot a text came from, so switching back restores it.
  const origin = (l: Layer) => l.slot ?? l.was;
  const typed = doc.layers.filter(
    (l): l is TextLayer => l.type === 'text' && origin(l) != null && !!l.text && l.preset !== l.text
  );
  const extras = doc.layers.filter(l => origin(l) == null && !l.deco);

  for (const layer of built.layers) {
    if (layer.type !== 'text') {
      continue;
    }
    layer.preset = layer.text;
    const match = typed.findIndex(l => origin(l) === layer.slot);
    if (match >= 0) {
      layer.text = typed.splice(match, 1)[0].text;
    }
  }
  // Text with no slot in the new layout becomes an ordinary layer instead of vanishing.
  const orphans = typed.map(l => ({ ...l, was: origin(l), slot: undefined, preset: undefined }));
  const moved = [...orphans, ...extras].map((layer): Layer => {
    const place = {
      x: built.photo.x + (layer.x - old.x) * k,
      y: built.photo.y + (layer.y - old.y) * k,
      w: layer.w * k
    };
    return layer.type === 'text'
      ? { ...layer, ...place, size: layer.size * k, maxH: layer.maxH * k }
      : { ...layer, ...place, h: layer.h * k };
  });

  return Object.assign(doc, {
    layout: id,
    h: built.h,
    bg: built.bg,
    bar: built.bar ?? null,
    photo: { ...built.photo, asset: doc.photo.asset, crop: doc.photo.crop },
    layers: [...built.layers, ...moved]
  });
}

/** In caption-style layouts the bar grows with its text and pushes the picture down. */
export function reflow(ctx: Measurer, doc: Doc): void {
  if (!doc.bar) {
    return;
  }
  const caption = doc.layers.find((l): l is TextLayer => l.type === 'text' && l.slot === 0);
  if (!caption) {
    return;
  }
  const { height } = layoutText(ctx, caption);
  caption.y = doc.bar.top + height / 2;
  const delta = doc.bar.top + height + doc.bar.bottom - doc.photo.y;
  if (Math.abs(delta) < 0.5) {
    return;
  }
  doc.photo.y += delta;
  doc.h += delta;
  for (const layer of doc.layers) {
    if (layer.slot == null && !layer.deco) {
      layer.y += delta;
    }
  }
}
