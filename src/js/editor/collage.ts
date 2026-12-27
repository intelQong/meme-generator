import type { Cell, Collage, Doc } from './model.ts';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface CollageLayout {
  id: string;
  /** Frames as [x, y, width, height] fractions of the picture area. */
  cells: [number, number, number, number][];
}

export const MAX_CELLS = 9;

const grid = (columns: number, rows: number, x = 0, y = 0, w = 1, h = 1): CollageLayout['cells'] =>
  Array.from({ length: columns * rows }, (_, i) => [
    x + ((i % columns) * w) / columns,
    y + (Math.floor(i / columns) * h) / rows,
    w / columns,
    h / rows
  ]);

export const COLLAGES: CollageLayout[] = [
  { id: '2-side', cells: grid(2, 1) },
  { id: '2-stack', cells: grid(1, 2) },
  { id: '2-left', cells: [...grid(1, 1, 0, 0, 2 / 3), ...grid(1, 1, 2 / 3, 0, 1 / 3)] },
  { id: '2-top', cells: [...grid(1, 1, 0, 0, 1, 2 / 3), ...grid(1, 1, 0, 2 / 3, 1, 1 / 3)] },
  { id: '3-left', cells: [...grid(1, 1, 0, 0, 0.5), ...grid(1, 2, 0.5, 0, 0.5)] },
  { id: '3-top', cells: [...grid(1, 1, 0, 0, 1, 0.5), ...grid(2, 1, 0, 0.5, 1, 0.5)] },
  { id: '3-right', cells: [...grid(1, 2, 0, 0, 0.5), ...grid(1, 1, 0.5, 0, 0.5)] },
  { id: '3-bottom', cells: [...grid(2, 1, 0, 0, 1, 0.5), ...grid(1, 1, 0, 0.5, 1, 0.5)] },
  { id: '3-side', cells: grid(3, 1) },
  { id: '3-stack', cells: grid(1, 3) },
  { id: '4-grid', cells: grid(2, 2) },
  { id: '4-left', cells: [...grid(1, 1, 0, 0, 2 / 3), ...grid(1, 3, 2 / 3, 0, 1 / 3)] },
  { id: '4-top', cells: [...grid(1, 1, 0, 0, 1, 2 / 3), ...grid(3, 1, 0, 2 / 3, 1, 1 / 3)] },
  { id: '4-stack', cells: grid(1, 4) },
  { id: '4-side', cells: grid(4, 1) },
  { id: '5-top', cells: [...grid(2, 1, 0, 0, 1, 0.5), ...grid(3, 1, 0, 0.5, 1, 0.5)] },
  { id: '5-left', cells: [...grid(1, 1, 0, 0, 0.5), ...grid(2, 2, 0.5, 0, 0.5)] },
  { id: '6-wide', cells: grid(3, 2) },
  { id: '6-tall', cells: grid(2, 3) },
  { id: '6-corner', cells: [...grid(1, 1, 0, 0, 2 / 3, 2 / 3), ...grid(1, 2, 2 / 3, 0, 1 / 3, 2 / 3), ...grid(3, 1, 0, 2 / 3, 1, 1 / 3)] }, // prettier-ignore
  { id: '7-mid', cells: [...grid(2, 1, 0, 0, 1, 1 / 3), ...grid(3, 1, 0, 1 / 3, 1, 1 / 3), ...grid(2, 1, 0, 2 / 3, 1, 1 / 3)] }, // prettier-ignore
  { id: '8-tall', cells: grid(2, 4) },
  { id: '9-grid', cells: grid(3, 3) }
];

export const newCell = (asset: string | null = null): Cell => ({ asset, zoom: 1, cx: 0.5, cy: 0.5 });

const layoutOf = (collage: Collage) => COLLAGES.find(l => l.id === collage.layout) ?? COLLAGES[0]!;

/** The first arrangement that holds this many pictures. */
export const layoutFor = (count: number): string =>
  (COLLAGES.find(l => l.cells.length >= count) ?? COLLAGES.at(-1)!).id;

/** Frames of the current arrangement, in document units. */
export function cellRects(doc: Doc): Rect[] {
  const { collage, photo } = doc;
  if (!collage) {
    return [];
  }
  const { gap, border } = collage;
  const area = { x: photo.x + border, y: photo.y + border, w: photo.w - border * 2, h: photo.h - border * 2 };
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  return layoutOf(collage).cells.map(([x, y, w, h]) => {
    // Gaps sit between frames only; the outside edge belongs to the border.
    const left = near(x, 0) ? 0 : gap / 2;
    const top = near(y, 0) ? 0 : gap / 2;
    const right = near(x + w, 1) ? 0 : gap / 2;
    const bottom = near(y + h, 1) ? 0 : gap / 2;
    return {
      x: area.x + x * area.w + left,
      y: area.y + y * area.h + top,
      w: Math.max(1, w * area.w - left - right),
      h: Math.max(1, h * area.h - top - bottom)
    };
  });
}

/** Make sure every visible frame has a cell. Pictures beyond the arrangement are kept for later. */
export function fillCells(collage: Collage): void {
  while (collage.cells.length < layoutOf(collage).cells.length) {
    collage.cells.push(newCell());
  }
}

/** Where the whole picture goes so that it always covers its frame. */
export function placeInCell(cell: Cell, rect: Rect, iw: number, ih: number): Rect & { cx: number; cy: number } {
  const scale = Math.max(rect.w / iw, rect.h / ih) * Math.max(1, cell.zoom);
  const w = iw * scale;
  const h = ih * scale;
  const clamp = (c: number, half: number) => Math.min(1 - half, Math.max(half, c));
  const cx = clamp(cell.cx, rect.w / w / 2);
  const cy = clamp(cell.cy, rect.h / h / 2);
  return { x: rect.x + rect.w / 2 - cx * w, y: rect.y + rect.h / 2 - cy * h, w, h, cx, cy };
}

/** Every picture in use, in frame order. */
export const collageAssets = (doc: Doc): string[] => (doc.collage?.cells ?? []).flatMap(c => c.asset ?? []);

/** The picture that stands for the whole meme: filter previews, blurred edges. */
export const mainAsset = (doc: Doc): string | null => (doc.collage ? (collageAssets(doc)[0] ?? null) : doc.photo.asset);
