import assert from 'node:assert/strict';
import { test } from 'node:test';
import { frame, History, newDrawing, newText } from '../src/js/editor/model.ts';
import { layoutText, parseHighlights } from '../src/js/editor/text-layout.ts';
import type { Measurer } from '../src/js/editor/text-layout.ts';
import type { Doc, TextLayer } from '../src/js/editor/model.ts';
import { applyLayout, LAYOUTS, reflow } from '../src/js/editor/layouts.ts';
import { NO_EFFECTS, PRESETS, isPlain, processPixels } from '../src/js/editor/effects.ts';
import { makeOpaque } from '../src/js/editor/render.ts';
import { cellRects, COLLAGES, fillCells, layoutFor, newCell, placeInCell } from '../src/js/editor/collage.ts';
import { extend, fitDrawing, isUntouched, toDrawing, touches } from '../src/js/editor/drawing.ts';
import { merge, search } from '../src/js/editor/templates.ts';

// Stand-in canvas: every character is half the font size wide.
const ctx: Measurer = {
  font: '',
  measureText(text: string) {
    return { width: Array.from(text).length * parseFloat(this.font) * 0.5 };
  }
};
const makeDoc = () => {
  const doc: Doc = {
    v: 1,
    layout: 'classic',
    h: 750,
    ratio: 0.75,
    boxes: null,
    bg: '#fff',
    aspect: null,
    pad: '#fff',
    bar: null,
    mark: '',
    layers: [],
    photo: { asset: 'a', x: 0, y: 0, w: 1000, h: 750 }
  };
  return applyLayout(doc, 'classic');
};

const texts = (doc: Doc) => doc.layers.filter((l): l is TextLayer => l.type === 'text');
const inSlot = (doc: Doc, slot: number) => {
  const layer = texts(doc).find(l => l.slot === slot);
  assert.ok(layer, `slot ${slot}`);
  return layer;
};

test('text wraps to its width and shrinks to its height limit', () => {
  const layer = newText({ text: 'one two three four five six', w: 300, size: 60 });
  const free = layoutText(ctx, layer);
  assert.ok(free.lines.length > 1);
  assert.ok(free.lines.every(l => l.width <= 300));
  const fitted = layoutText(ctx, { ...layer, maxH: 100 });
  assert.ok(fitted.size < 60 && fitted.height <= 100);
});

test('a word wider than the box is broken, never lost', () => {
  const { lines } = layoutText(ctx, newText({ text: 'a'.repeat(50), w: 200, size: 40 }));
  assert.equal(lines.flatMap(l => l.runs.map(r => r.text)).join(''), 'a'.repeat(50));
});

test('starred words are highlighted, lone stars are kept', () => {
  assert.deepEqual(parseHighlights('so *very* good'), [
    { text: 'so ', hot: false },
    { text: 'very', hot: true },
    { text: ' good', hot: false }
  ]);
  assert.deepEqual(parseHighlights('5 * 3'), [{ text: '5 * 3', hot: false }]);
});

test('switching through every layout and back keeps what was typed', () => {
  const doc = makeDoc();
  inSlot(doc, 0).text = 'top';
  inSlot(doc, 1).text = 'bottom';
  doc.layers.push(newText({ id: 'extra', text: 'extra' }));
  for (const { id } of LAYOUTS) {
    applyLayout(doc, id);
    for (const text of ['top', 'bottom', 'extra']) {
      assert.equal(texts(doc).filter(l => l.text === text).length, 1, `${text} in ${id}`);
    }
  }
  applyLayout(doc, 'classic');
  assert.equal(inSlot(doc, 0).text, 'top');
  assert.equal(inSlot(doc, 1).text, 'bottom');
  const extra = doc.layers.find(l => l.id === 'extra');
  assert.ok(extra && Math.abs(extra.x - 500) < 0.01);
});

test('the caption bar grows with its text and stays put when nothing changes', () => {
  const doc = applyLayout(makeDoc(), 'caption');
  reflow(ctx, doc);
  const before = doc.h;
  inSlot(doc, 0).text = 'a long caption '.repeat(12);
  reflow(ctx, doc);
  const grown = doc.h;
  assert.ok(grown > before);
  assert.ok(Math.abs(doc.h - doc.photo.y - doc.photo.h) < 0.01);
  reflow(ctx, doc);
  assert.equal(doc.h, grown);
});

test('padding to a shape never crops the meme', () => {
  for (const aspect of [0.5625, 0.8, 1, 1.7778]) {
    const f = frame({ aspect, h: 750 });
    assert.ok(f.w >= 1000 && f.h >= 749.99);
    assert.ok(Math.abs(f.w / f.h - aspect) < 0.001);
  }
});

test('undo, redo, and typing as one step', () => {
  const history = new History({ n: 0 });
  history.commit({ n: 1 }, 'typing');
  history.commit({ n: 2 }, 'typing');
  history.commit({ n: 3 });
  assert.deepEqual(history.undo(), { n: 2 });
  assert.deepEqual(history.undo(), { n: 0 });
  assert.equal(history.undo(), null);
  assert.deepEqual(history.redo(), { n: 2 });
  history.commit({ n: 9 });
  assert.equal(history.canRedo, false);
});

test('templates are found by describing the picture', () => {
  const all = merge([]);
  const first = (q: string) => search(all, q)[0]?.id;
  assert.equal(first('man looking back at another woman'), 'distracted-boyfriend');
  assert.equal(first('dog in burning room'), 'this-is-fine');
  assert.equal(first('drake'), 'drake-hotline-bling');
  assert.equal(search(all, 'qqqqzz').length, 0);
  assert.equal(search(all, '').length, all.length);
});

test('the online list adds new formats without duplicating built-in ones', () => {
  const online = [
    { id: '1', name: 'Drake Hotline Bling', url: 'https://i.imgflip.com/a.jpg', box_count: 2 },
    { id: '2', name: 'Brand New Format', url: 'https://i.imgflip.com/b.jpg', box_count: 4 }
  ];
  const all = merge(online);
  assert.equal(all[0]?.id, 'drake-hotline-bling');
  assert.equal(all.length, merge([]).length + 1);
  assert.equal(all[1]?.boxes?.length, 4);
});

const pixels = (w: number, h: number) => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data.set([(i * 37) % 256, (i * 91) % 256, (i * 13) % 256, 255], i * 4);
  }
  return data;
};

test('effects at zero leave the picture untouched', () => {
  const data = pixels(20, 10);
  processPixels(data, 20, 10, NO_EFFECTS);
  assert.deepEqual(data, pixels(20, 10));
  assert.ok(isPlain(undefined) && isPlain({ ...NO_EFFECTS }) && !isPlain({ ...NO_EFFECTS, blur: 1 }));
});

test('every filter gives the same result each time and never touches transparency', () => {
  for (const { name, filter, fry } of PRESETS) {
    const fx = { ...NO_EFFECTS, filter, fry, grain: 30, vignette: 40, blur: 10 };
    const [one, two] = [pixels(24, 18), pixels(24, 18)];
    processPixels(one, 24, 18, fx);
    processPixels(two, 24, 18, fx);
    assert.deepEqual(one, two, name);
    assert.ok(
      one.every((v, i) => i % 4 !== 3 || v === 255),
      name
    );
  }
});

test('black and white removes color, blur evens out detail', () => {
  const mono = pixels(8, 8);
  processPixels(mono, 8, 8, { ...NO_EFFECTS, filter: 'mono' });
  for (let p = 0; p < mono.length; p += 4) {
    assert.ok(Math.abs(mono[p]! - mono[p + 1]!) <= 1 && Math.abs(mono[p]! - mono[p + 2]!) <= 1);
  }
  const range = (d: Uint8ClampedArray) => {
    const reds = d.filter((_, i) => i % 4 === 0);
    return Math.max(...reds) - Math.min(...reds);
  };
  const blurred = pixels(60, 60);
  processPixels(blurred, 60, 60, { ...NO_EFFECTS, blur: 100 });
  assert.ok(range(blurred) < range(pixels(60, 60)) * 0.6);
});

test('a hiding box is never see-through, even hanging off the picture', () => {
  const data = new Uint8ClampedArray([200, 100, 50, 255, 200, 100, 50, 128, 0, 0, 0, 0]);
  makeOpaque(data);
  assert.deepEqual([...data], [200, 100, 50, 255, 200, 100, 50, 255, 200, 100, 50, 255]);
  const empty = new Uint8ClampedArray(8);
  makeOpaque(empty);
  assert.ok(empty[3] === 255 && empty[7] === 255);
});

test('every collage arrangement tiles the picture exactly, with no overlap', () => {
  const doc = makeDoc();
  for (const { id, cells } of COLLAGES) {
    doc.collage = { layout: id, gap: 0, border: 0, radius: 0, color: '#fff', cells: [], photoRatio: 1 };
    fillCells(doc.collage);
    assert.equal(doc.collage.cells.length, cells.length);
    const rects = cellRects(doc);
    const area = rects.reduce((sum, r) => sum + r.w * r.h, 0);
    assert.ok(Math.abs(area - 1000 * 750) < 1, id);
    rects.forEach((a, i) =>
      rects.slice(i + 1).forEach(b => {
        const apart =
          a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01;
        assert.ok(apart, id);
      })
    );
  }
  for (let n = 1; n <= 9; n++) {
    assert.ok((COLLAGES.find(l => l.id === layoutFor(n))?.cells.length ?? 0) >= n);
  }
});

test('a collage picture always covers its frame, however far it is dragged', () => {
  const rect = { x: 10, y: 20, w: 300, h: 200 };
  for (const [cx, cy, zoom] of [
    [0, 0, 1],
    [1, 1, 3],
    [-5, 9, 1.5],
    [0.5, 0.5, 0.2]
  ] as const) {
    const at = placeInCell({ ...newCell('a'), cx, cy, zoom }, rect, 400, 900);
    assert.ok(at.x <= rect.x + 0.01 && at.y <= rect.y + 0.01);
    assert.ok(at.x + at.w >= rect.x + rect.w - 0.01 && at.y + at.h >= rect.y + rect.h - 0.01);
  }
});

test('a drawing can be erased by touch, even after it is moved, resized and turned', () => {
  const layer = newDrawing();
  layer.strokes.push({ pen: 'pen', color: '#f00', size: 10, points: [100, 100] });
  for (let x = 110; x <= 300; x += 10) {
    extend(layer.strokes[0]!, x, 100);
  }
  extend(layer.strokes[0]!, 300.5, 100); // too close to matter
  assert.equal(layer.strokes[0]!.points.length, 42);
  fitDrawing(layer);
  assert.deepEqual([layer.x, layer.y, layer.w, layer.h], [200, 100, 210, 10]);
  assert.ok(isUntouched(layer));

  Object.assign(layer, { x: 500, y: 500, w: 420, h: 20, rotate: 90 });
  assert.ok(!isUntouched(layer));
  // The line's right end now points straight down, twice as far out.
  const end = toDrawing(layer, 500, 700);
  assert.ok(Math.abs(end.x - 300) < 0.01 && Math.abs(end.y - 100) < 0.01);
  assert.ok(touches(layer.strokes[0]!, end.x, end.y, 2));
  const beside = toDrawing(layer, 600, 700);
  assert.ok(!touches(layer.strokes[0]!, beside.x, beside.y, 2));
});

test('a circle is erased by its line, not its empty middle', () => {
  const oval = { pen: 'oval' as const, color: '#f00', size: 10, points: [0, 0, 200, 100] };
  assert.ok(touches(oval, 200, 50, 2));
  assert.ok(!touches(oval, 100, 50, 2));
});
