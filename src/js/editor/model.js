import { uid } from '../utils/uid.js';

/**
 * A meme is a plain, JSON-safe object measured in units where the picture area is always 1000 wide.
 * Pictures are referenced by asset id, so undo snapshots stay tiny.
 */
export const DOC_WIDTH = 1000;

export const TEXT_DEFAULTS = {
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

export const newText = props => ({ ...TEXT_DEFAULTS, id: uid('text'), x: 500, y: 500, ...props });
export const newImage = props => ({
  type: 'image',
  id: uid('image'),
  rotate: 0,
  opacity: 1,
  radius: 0,
  flip: false,
  ...props
});
export const newRect = props => ({
  type: 'rect',
  id: uid('rect'),
  rotate: 0,
  opacity: 1,
  radius: 0,
  locked: true,
  ...props
});

/** The finished picture, including any padding added to reach a chosen shape (square, story…). */
export function frame(doc) {
  if (!doc.aspect) {
    return { w: DOC_WIDTH, h: doc.h, ox: 0, oy: 0 };
  }
  const w = Math.max(DOC_WIDTH, doc.h * doc.aspect);
  const h = w / doc.aspect;
  return { w, h, ox: (w - DOC_WIDTH) / 2, oy: (h - doc.h) / 2 };
}

export class History {
  #past = [];
  #future = [];
  #current;
  #lastKey = null;

  constructor(doc) {
    this.#current = JSON.stringify(doc);
  }

  /** Repeated commits with the same key (typing, dragging a slider) collapse into one undo step. */
  commit(doc, key = null) {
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

  undo() {
    return this.#step(this.#past, this.#future);
  }

  redo() {
    return this.#step(this.#future, this.#past);
  }

  get canUndo() {
    return this.#past.length > 0;
  }

  get canRedo() {
    return this.#future.length > 0;
  }

  #step(from, to) {
    if (!from.length) {
      return null;
    }
    to.push(this.#current);
    this.#current = from.pop();
    this.#lastKey = null;
    return JSON.parse(this.#current);
  }
}
