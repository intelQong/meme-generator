import assert from 'node:assert/strict';
import { test } from 'node:test';
import { frame, History, newText } from '../src/js/editor/model.ts';
import { layoutText, parseHighlights } from '../src/js/editor/text-layout.ts';
import type { Measurer } from '../src/js/editor/text-layout.ts';
import type { Doc, TextLayer } from '../src/js/editor/model.ts';
import { applyLayout, LAYOUTS, reflow } from '../src/js/editor/layouts.ts';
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
