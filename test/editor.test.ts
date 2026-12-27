import assert from 'node:assert/strict';
import { test } from 'node:test';
import { censorGrid, frame, History, newCensor, newDrawing, newImage, newText } from '../src/js/editor/model.ts';
import { layoutText, parseHighlights } from '../src/js/editor/text-layout.ts';
import type { Measurer } from '../src/js/editor/text-layout.ts';
import type { Doc, TextLayer } from '../src/js/editor/model.ts';
import { applyLayout, LAYOUTS, reflow } from '../src/js/editor/layouts.ts';
import { NO_EFFECTS, PRESETS, isPlain, processPixels } from '../src/js/editor/effects.ts';
import { makeOpaque } from '../src/js/editor/render.ts';
import { cellRects, COLLAGES, fillCells, layoutFor, newCell, placeInCell } from '../src/js/editor/collage.ts';
import { extend, fitDrawing, isUntouched, toDrawing, touches } from '../src/js/editor/drawing.ts';
import { cropLayer, cropPhoto, dragCrop, fitShape } from '../src/js/editor/cropping.ts';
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

test('crop handles stay inside the picture and hold a fixed shape', () => {
  const from = { x: 0.2, y: 0.2, w: 0.5, h: 0.5 };
  for (const handle of ['move', 'n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw']) {
    for (const d of [-3, -0.3, 0, 0.3, 3]) {
      for (const shape of handle.length === 2 ? [null, 0.4, 1, 2.5] : [null]) {
        const c = dragCrop(shape ? fitShape(from, shape) : from, handle, d, -d, shape);
        assert.ok(c.x > -1e-9 && c.y > -1e-9 && c.x + c.w < 1 + 1e-9 && c.y + c.h < 1 + 1e-9, `${handle} ${d}`);
        assert.ok(c.w > 0.049 && c.h > 0.049, `${handle} ${d} too small`);
        assert.ok(!shape || Math.abs(c.w / c.h - shape) < 1e-9, `${handle} ${d} lost its shape`);
      }
    }
  }
});

test('cropping keeps styles and keeps a hidden area over the same thing', () => {
  for (const { id } of LAYOUTS) {
    const doc = applyLayout(makeDoc(), id);
    const spot = (fx: number, fy: number) => ({ x: doc.photo.x + fx * doc.photo.w, y: doc.photo.y + fy * doc.photo.h });
    const caption = texts(doc).find(l => l.slot === 0);
    Object.assign(caption ?? {}, { text: 'hello', fill: '#123456' });
    doc.layers.push(newCensor({ ...spot(0.75, 0.5), w: 100, h: 50 }));
    reflow(ctx, doc);
    const start = structuredClone(doc);
    cropPhoto(doc, { x: 0.5, y: 0, w: 0.5, h: 1 }, 1.5);
    reflow(ctx, doc);
    const censor = doc.layers.find(l => l.type === 'censor')!;
    assert.ok(Math.abs(censor.x - doc.photo.x - doc.photo.w / 2) < 0.01, `${id} x`);
    assert.ok(Math.abs(censor.y - doc.photo.y - doc.photo.h / 2) < 0.01, `${id} y`);
    assert.ok(Math.abs(censor.w - (200 * doc.photo.w) / start.photo.w) < 0.01, `${id} size`);
    if (caption) {
      assert.equal(inSlot(doc, 0).fill, '#123456');
    }
    cropPhoto(doc, undefined, 0.75);
    reflow(ctx, doc);
    assert.ok(Math.abs(doc.h - start.h) < 0.01, `${id} height comes back`);
    doc.layers.forEach((l, i) => {
      const was = start.layers[i]!;
      assert.ok(Math.hypot(l.x - was.x, l.y - was.y, l.w - was.w) < 0.01, `${id} layer ${i} comes back`);
    });
  }
});

test('text spots outside the crop go, but typed words stay and return to their spot', () => {
  const doc = makeDoc();
  doc.boxes = [
    [0.5, 0, 0.5, 0.5, 'k'],
    [0.5, 0.5, 0.5, 0.5, 'k']
  ];
  applyLayout(doc, 'classic');
  inSlot(doc, 1).text = 'bottom';
  cropPhoto(doc, { x: 0, y: 0, w: 1, h: 0.5 }, 0.375);
  assert.deepEqual(texts(doc).map(l => [l.text, l.slot]), [['', 0], ['bottom', undefined]]); // prettier-ignore
  assert.ok(texts(doc)[1]!.y < doc.h);
  assert.deepEqual(texts(applyLayout(structuredClone(doc), 'classic')).map(l => l.slot), [0, undefined]); // prettier-ignore
  cropPhoto(doc, { x: 0, y: 0.5, w: 1, h: 0.5 }, 0.375);
  assert.equal(inSlot(doc, 1).text, 'bottom');
  assert.equal(texts(doc).length, 1);
  cropPhoto(doc, undefined, 0.75);
  assert.equal(texts(doc).length, 2);
});

test('cropping an added picture leaves the visible part where it was', () => {
  const layer = newImage({ asset: 'a', x: 500, y: 500, w: 400, h: 200, rotate: 90, flip: true });
  cropLayer(layer, { x: 0.5, y: 0, w: 0.5, h: 1 });
  assert.deepEqual([layer.x, layer.y, layer.w, layer.h].map(Math.round), [500, 400, 200, 200]);
  cropLayer(layer, undefined);
  assert.deepEqual([layer.x, layer.y, layer.w, layer.h].map(Math.round), [500, 500, 400, 200]);
});

test('a hidden area never shows finer detail after cropping or changing layout', () => {
  const doc = makeDoc();
  doc.layers.push(newCensor({ x: 500, y: 375, w: 300, h: 200 }));
  const grid = () => censorGrid(doc.layers.find(l => l.type === 'censor')!);
  const start = grid();
  cropPhoto(doc, { x: 0.35, y: 0.35, w: 0.3, h: 0.3 }, 0.75);
  assert.deepEqual(grid(), start);
  for (const { id } of LAYOUTS) {
    applyLayout(doc, id);
    assert.deepEqual(grid(), start, id);
  }
});
