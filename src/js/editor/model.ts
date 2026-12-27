import { uid } from '../utils/uid.ts';

/**
 * A meme is a plain, JSON-safe object measured in units where the picture area is always 1000 wide.
 * Pictures are referenced by asset id, so undo snapshots stay tiny.
 */
export const DOC_WIDTH = 1000;

/** [x, y, width, height] as fractions of the picture; 'k' means black text for a light panel. */
export type TextArea = [number, number, number, number, 'k'?];

export type LayoutId = 'classic' | 'caption' | 'post' | 'demotivational' | 'news' | 'quote' | 'free';
export type Slot = number | 'name' | 'handle' | 'tag' | 'ticker';
export type Shadow = 'none' | 'soft' | 'hard' | 'glow';
export type Bubble = 'speech' | 'thought' | 'shout';
export type Align = 'left' | 'center' | 'right';

interface LayerBase {
  id: string;
  /** Centre of the layer. */
  x: number;
  y: number;
  w: number;
  rotate: number;
  opacity: number;
  locked?: boolean;
  hidden?: boolean;
  /** Part of the layout's artwork; replaced when the layout changes. */
  deco?: boolean;
  /** Which of the layout's text spots this fills. */
  slot?: Slot;
  /** The slot this came from, if the current layout has no such spot. */
  was?: Slot;
  /** Text the layout put there itself. */
  preset?: string;
}

/** Everything a ready-made look controls. */
export interface TextStyle {
  font: string;
  fill: string;
  fill2: string;
  accent: string;
  stroke: string;
  strokeWidth: number;
  shadow: Shadow;
  shadowColor: string;
  caps: boolean;
  bg: string;
  lineHeight: number;
}

export interface TextLayer extends LayerBase, TextStyle {
  type: 'text';
  text: string;
  maxH: number;
  size: number;
  align: Align;
  curve: number;
  sticker?: boolean;
  bubble?: Bubble;
  /** Direction the bubble's tail points, in degrees: 0 is right, 90 is down. */
  tail?: number;
}

export interface ImageLayer extends LayerBase {
  type: 'image';
  asset: string;
  crop?: Crop;
  h: number;
  radius: number;
  flip: boolean;
}

export interface RectLayer extends LayerBase {
  type: 'rect';
  h: number;
  radius: number;
  fill?: string;
  line?: string;
  lineWidth?: number;
}

/** Hides whatever is underneath it: a face, a name, a number plate. */
export interface CensorLayer extends LayerBase {
  type: 'censor';
  h: number;
  mode: 'pixel' | 'blur' | 'bar';
  /** 1 to 100: how coarse the hiding is. */
  amount: number;
  /** How much the picture under it has been enlarged since; the blocks must grow with it. */
  scale?: number;
}

/** A ready-made prop from props.ts. */
export interface PropLayer extends LayerBase {
  type: 'prop';
  prop: string;
  h: number;
  flip: boolean;
}

export type Pen = 'pen' | 'highlight' | 'neon' | 'arrow' | 'oval';

export interface Stroke {
  pen: Pen;
  color: string;
  size: number;
  /** x, y, x, y… Arrows and ovals have just a start and an end. */
  points: number[];
}

export interface DrawLayer extends LayerBase {
  type: 'draw';
  h: number;
  strokes: Stroke[];
  /** Where and how wide the layer was when drawn; moving or resizing it leaves the points alone. */
  origin: { x: number; y: number; w: number };
}

export type Layer = TextLayer | ImageLayer | RectLayer | CensorLayer | PropLayer | DrawLayer;

export type FilterId =
  | 'none'
  | 'mono'
  | 'noir'
  | 'sepia'
  | 'vivid'
  | 'faded'
  | 'warm'
  | 'cold'
  | 'negative'
  | 'night'
  | 'thermal'
  | 'poster';

/** Photo effects. Every number is 0 for "off"; the colour ones run -100 to 100, the rest 0 to 100. */
export interface Effects {
  filter: FilterId;
  fry: number;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  blur: number;
  pixelate: number;
  vignette: number;
  grain: number;
}

/** The part of a picture that shows, as fractions of the whole. The picture itself is never cut. */
export interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Photo {
  asset: string | null;
  crop?: Crop;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One picture in a collage. */
export interface Cell {
  asset: string | null;
  /** 1 just covers the frame. */
  zoom: number;
  /** The point of the picture (0 to 1) shown at the middle of the frame. */
  cx: number;
  cy: number;
}

export interface Collage {
  layout: string;
  gap: number;
  border: number;
  /** 0 to 1: square corners to fully round. */
  radius: number;
  color: string;
  cells: Cell[];
  /** The single picture's shape, for turning the collage off again. */
  photoRatio: number;
}

export interface Doc {
  v: 1;
  layout: LayoutId;
  h: number;
  /** The picture's height divided by its width, after cropping. */
  ratio: number;
  /** Text spots on the whole, uncropped picture. */
  boxes: TextArea[] | null;
  bg: string;
  /** Finished shape as width / height; null keeps the natural shape. */
  aspect: number | null;
  /** Colour of the edges added to reach `aspect`, or 'blur'. */
  pad: string;
  bar: { top: number; bottom: number } | null;
  mark: string;
  photo: Photo;
  /** Missing on memes saved before effects existed. */
  effects?: Effects;
  /** Replaces the single picture when present. */
  collage?: Collage;
  layers: Layer[];
}

export interface Meme {
  id: string;
  name: string;
  doc: Doc;
}

export const TEXT_DEFAULTS: Omit<TextLayer, 'id' | 'x' | 'y'> = {
  type: 'text',
  text: '',
  w: 940,
  maxH: 0, // 0 = grow freely, otherwise shrink the text to fit this height
  size: 96,
  rotate: 0,
  font: 'Anton',
  fill: '#ffffff',
  fill2: '', // second colour = gradient
  accent: '#ffd60a', // colour of *starred* words
  stroke: '#000000',
  strokeWidth: 14, // percent of the font size
  shadow: 'none',
  shadowColor: '#000000',
  align: 'center',
  caps: false,
  bg: '',
  curve: 0,
  lineHeight: 1.12,
  opacity: 1
};

export const newText = (props: Partial<TextLayer>): TextLayer => ({
  ...TEXT_DEFAULTS,
  id: uid('text'),
  x: 500,
  y: 500,
  ...props
});
export const newImage = (
  props: Pick<ImageLayer, 'asset' | 'x' | 'y' | 'w' | 'h'> & Partial<ImageLayer>
): ImageLayer => ({
  type: 'image',
  id: uid('image'),
  rotate: 0,
  opacity: 1,
  radius: 0,
  flip: false,
  ...props
});
export const newRect = (props: Pick<RectLayer, 'x' | 'y' | 'w' | 'h'> & Partial<RectLayer>): RectLayer => ({
  type: 'rect',
  id: uid('rect'),
  rotate: 0,
  opacity: 1,
  radius: 0,
  locked: true,
  ...props
});

export const newCensor = (props: Pick<CensorLayer, 'x' | 'y' | 'w' | 'h'> & Partial<CensorLayer>): CensorLayer => ({
  type: 'censor',
  id: uid('censor'),
  rotate: 0,
  opacity: 1,
  mode: 'pixel',
  amount: 50,
  ...props
});

export const newProp = (props: Pick<PropLayer, 'prop' | 'x' | 'y' | 'w' | 'h'> & Partial<PropLayer>): PropLayer => ({
  type: 'prop',
  id: uid('prop'),
  rotate: 0,
  opacity: 1,
  flip: false,
  ...props
});

export const newDrawing = (): DrawLayer => ({
  type: 'draw',
  id: uid('draw'),
  x: 0,
  y: 0,
  w: 1,
  h: 1,
  rotate: 0,
  opacity: 1,
  strokes: [],
  origin: { x: 0, y: 0, w: 1 }
});

/** A layer enlarged together with the picture under it. A hidden area must never show finer detail afterwards. */
export function enlarge<T extends Exclude<Layer, TextLayer>>(layer: T, k: number): T {
  const bigger = { ...layer, w: layer.w * k, h: layer.h * k };
  return bigger.type === 'censor' ? { ...bigger, scale: (bigger.scale ?? 1) * k } : bigger;
}

/** How many blocks a hidden area is reduced to. */
export const censorGrid = ({ w, h, amount, scale = 1 }: CensorLayer) => {
  const block = (10 + amount * 0.7) * scale;
  return { across: Math.max(2, Math.round(w / block)), down: Math.max(2, Math.round(h / block)) };
};

/** The finished picture, including any padding added to reach a chosen shape (square, story…). */
export function frame(doc: Pick<Doc, 'aspect' | 'h'>) {
  if (!doc.aspect) {
    return { w: DOC_WIDTH, h: doc.h, ox: 0, oy: 0 };
  }
  const w = Math.max(DOC_WIDTH, doc.h * doc.aspect);
  const h = w / doc.aspect;
  return { w, h, ox: (w - DOC_WIDTH) / 2, oy: (h - doc.h) / 2 };
}

export class History<T> {
  #past: string[] = [];
  #future: string[] = [];
  #current: string;
  #lastKey: string | null = null;

  constructor(doc: T) {
    this.#current = JSON.stringify(doc);
  }

  /** Repeated commits with the same key (typing, dragging a slider) collapse into one undo step. */
  commit(doc: T, key: string | null = null): boolean {
    const next = JSON.stringify(doc);
    if (next === this.#current) {
      return false;
    }
    if (!key || key !== this.#lastKey) {
      this.#past.push(this.#current);
      if (this.#past.length > 100) {
        this.#past.shift();
      }
    }
    this.#lastKey = key;
    this.#current = next;
    this.#future = [];
    return true;
  }

  undo(): T | null {
    return this.#step(this.#past, this.#future);
  }

  redo(): T | null {
    return this.#step(this.#future, this.#past);
  }

  get canUndo() {
    return this.#past.length > 0;
  }

  get canRedo() {
    return this.#future.length > 0;
  }

  #step(from: string[], to: string[]): T | null {
    const next = from.pop();
    if (next === undefined) {
      return null;
    }
    to.push(this.#current);
    this.#current = next;
    this.#lastKey = null;
    return JSON.parse(this.#current) as T;
  }
}
