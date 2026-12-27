import { $, closest, context2d, esc, icon, pickFile, pickFiles, toast } from '../ui.ts';
import { storage } from '../utils/storage.ts';
import { uid } from '../utils/uid.ts';
import { frame, History, newCensor, newDrawing, newImage, newProp, newText } from './model.ts';
import type {
  Bubble,
  DrawLayer,
  Pen,
  Stroke,
  Cell,
  CensorLayer,
  Collage,
  Crop,
  Doc,
  FilterId,
  Layer,
  LayoutId,
  Meme,
  TextLayer,
  TextStyle
} from './model.ts';
import { hitTest, layerSize, render } from './render.ts';
import { applyLayout, LAYOUTS, reflow } from './layouts.ts';
import { cellRects, COLLAGES, fillCells, layoutFor, mainAsset, MAX_CELLS, newCell, placeInCell } from './collage.ts';
import type { Rect } from './collage.ts';
import { extend, fitDrawing, isShape, isUntouched, toDrawing, touches } from './drawing.ts';
import { findProp, PROPS } from './props.ts';
import { FONTS, loadFont } from './fonts.ts';
import { isPlain, NO_EFFECTS, PRESETS, sourceOf, withEffects } from './effects.ts';
import { LOOK_KEYS, LOOKS } from './looks.ts';
import type { Look } from './looks.ts';
import { addAsset, COLLAGE_SIDE, getAsset, saveMeme, uploadFont, userFonts } from './store.ts';
import { bindGestures } from './gestures.ts';
import type { Point } from './gestures.ts';
import { openExport } from './export.ts';
import { cropLayer, cropPhoto } from './cropping.ts';
import { closeCropper, openCropper } from './cropper.ts';

type Tool = 'layout' | 'sticker' | 'draw' | 'effects' | 'size' | 'layers';
type TextTab = 'looks' | 'font' | 'color' | 'edge' | 'shape';
type Value = string | number | boolean;

const canvas = $<HTMLCanvasElement>('#canvas');
const ctx = context2d(canvas);
const stage = $('#stage');
const box = $('#selection');
const panel = $('#panel');
const textInput = $<HTMLTextAreaElement>('#textInput');

let meme: Meme | null = null;
let history: History<Doc> | null = null;
let selectedId: string | null = null;
let cellIndex: number | null = null;
const pen: { kind: Pen | 'erase'; color: string; size: number } = { kind: 'pen', color: '#e3122f', size: 14 };
let drawingId: string | null = null;
let stroke: Stroke | null = null;
let rubbedFrom: Point | null = null;
let tool: Tool = 'layout';
let textTab: TextTab = 'looks';
let view = { scale: 1, left: 0, top: 0 };
let guides = { x: false, y: false };
let queued = false;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

export const isEditing = () => meme !== null;
const doc = (): Doc => {
  if (!meme) {
    throw new Error('No meme is open');
  }
  return meme.doc;
};
const selected = (): Layer | null => meme?.doc.layers.find(l => l.id === selectedId) ?? null;
const selectedText = (): TextLayer | null => {
  const layer = selected();
  return layer?.type === 'text' ? layer : null;
};
const cell = (): Cell | null => (cellIndex === null ? null : (meme?.doc.collage?.cells[cellIndex] ?? null));
const cellRect = (): Rect | null => (cellIndex === null ? null : (cellRects(doc())[cellIndex] ?? null));
const ownLooks = (): Look[] => storage.get<Look[]>('looks') ?? [];

/* ---------- Drawing ---------- */

function draw() {
  if (queued) {
    return;
  }
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    if (meme) {
      paint();
    }
  });
}

function paint() {
  reflow(ctx, doc());
  const { w, h, ox, oy } = frame(doc());
  const room = stage.getBoundingClientRect();
  const margin = room.width > 700 ? 32 : 14;
  const scale = Math.max(0.05, Math.min((room.width - margin * 2) / w, (room.height - margin * 2) / h));
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const pw = Math.round(w * scale * dpr);
  const ph = Math.round(h * scale * dpr);

  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
    canvas.style.width = `${w * scale}px`;
    canvas.style.height = `${h * scale}px`;
  }
  const left = (room.width - w * scale) / 2;
  const top = (room.height - h * scale) / 2;
  canvas.style.transform = `translate(${left}px, ${top}px)`;
  view = { scale, left: left + ox * scale, top: top + oy * scale };

  render(ctx, doc(), getAsset, scale * dpr);
  drawHints(scale * dpr, ox, oy);
  placeSelection();
}

/** Empty text spots and snap lines: on screen only, never in the exported picture. */
function drawHints(scale: number, ox: number, oy: number) {
  ctx.setTransform(scale, 0, 0, scale, ox * scale, oy * scale);
  cellRects(doc()).forEach((rect, i) => {
    if (!doc().collage?.cells[i]?.asset) {
      drawEmptyCell(rect);
    }
  });
  for (const layer of doc().layers) {
    if (layer.type === 'text' && !layer.text && !layer.hidden) {
      const h = layer.maxH || layer.size * 1.3;
      ctx.save();
      ctx.translate(layer.x, layer.y);
      ctx.rotate((layer.rotate * Math.PI) / 180);
      ctx.fillStyle = 'rgba(10, 102, 255, 0.2)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.fillRect(-layer.w / 2, -h / 2, layer.w, h);
      ctx.strokeRect(-layer.w / 2, -h / 2, layer.w, h);
      ctx.setLineDash([12, 9]);
      ctx.strokeStyle = '#0a66ff';
      ctx.strokeRect(-layer.w / 2, -h / 2, layer.w, h);
      const size = Math.min(44, h * 0.5, layer.w / 6);
      ctx.font = `600 ${size}px "Helvetica Neue", Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.setLineDash([]);
      ctx.lineJoin = 'round';
      ctx.lineWidth = size * 0.2;
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#0a49b8';
      ctx.strokeText('Add text', 0, 0);
      ctx.fillText('Add text', 0, 0);
      ctx.restore();
    }
  }
  ctx.strokeStyle = '#ff2d78';
  ctx.lineWidth = 1.5 / view.scale;
  ctx.beginPath();
  if (guides.x) {
    ctx.moveTo(500, -oy);
    ctx.lineTo(500, doc().h + oy);
  }
  if (guides.y) {
    ctx.moveTo(-ox, doc().h / 2);
    ctx.lineTo(1000 + ox, doc().h / 2);
  }
  ctx.stroke();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function drawEmptyCell({ x, y, w, h }: Rect) {
  const arm = Math.min(w, h, 260) * 0.13;
  ctx.fillStyle = '#dbe3f1';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#0a49b8';
  ctx.lineWidth = Math.max(4, arm * 0.28);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - arm, y + h / 2);
  ctx.lineTo(x + w / 2 + arm, y + h / 2);
  ctx.moveTo(x + w / 2, y + h / 2 - arm);
  ctx.lineTo(x + w / 2, y + h / 2 + arm);
  ctx.stroke();
}

function boundsOf(layer: Layer) {
  const size = layerSize(ctx, layer);
  if (layer.type === 'text' && !layer.text) {
    size.h = layer.maxH || layer.size * 1.3;
  }
  return size;
}

function placeSelection() {
  const layer = selected();
  const frameOfCell = layer ? null : cellRect();
  if (frameOfCell) {
    const { x, y, w, h } = frameOfCell;
    box.hidden = false;
    box.classList.remove('is-locked');
    box.style.width = `${w * view.scale}px`;
    box.style.height = `${h * view.scale}px`;
    box.style.transform = `translate(${view.left + x * view.scale}px, ${view.top + y * view.scale}px)`;
    box.querySelectorAll<HTMLElement>('[data-handle]').forEach(handle => (handle.hidden = true));
    return;
  }
  box.hidden = !layer || !!layer.hidden;
  if (!layer || layer.hidden) {
    return;
  }
  const { w, h } = boundsOf(layer);
  const pw = w * view.scale + 8;
  const ph = h * view.scale + 8;
  box.style.width = `${pw}px`;
  box.style.height = `${ph}px`;
  box.style.transform = `translate(${view.left + layer.x * view.scale - pw / 2}px, ${view.top + layer.y * view.scale - ph / 2}px) rotate(${layer.rotate}deg)`;
  box.classList.toggle('is-locked', !!layer.locked);
  $('[data-handle="width"]', box).hidden =
    !!layer.locked || !(layer.type === 'censor' || (layer.type === 'text' && !layer.sticker));
  $('[data-handle="scale"]', box).hidden = !!layer.locked;
  $('[data-handle="remove"]', box).hidden = !!layer.locked;
}

/* ---------- Changes ---------- */

function changed(key?: string) {
  if (history?.commit(doc(), key)) {
    scheduleSave();
  }
  updateBar();
  draw();
}

function updateBar() {
  $<HTMLButtonElement>('#undo').disabled = !history?.canUndo;
  $<HTMLButtonElement>('#redo').disabled = !history?.canRedo;
}

function travel(direction: 'undo' | 'redo') {
  const next = history?.[direction]();
  if (!next || !meme) {
    return;
  }
  meme.doc = next;
  if (!selected()) {
    selectedId = null;
  }
  if (!cell()) {
    cellIndex = null;
  }
  scheduleSave();
  updateBar();
  renderPanel();
  draw();
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 700);
}

function thumbnail() {
  const { w, h } = frame(doc());
  const small = document.createElement('canvas');
  const scale = 320 / Math.max(w, h);
  small.width = Math.round(w * scale);
  small.height = Math.round(h * scale);
  render(context2d(small), doc(), getAsset, scale);
  return small.toDataURL('image/jpeg', 0.8);
}

let saveFailed = false;

async function save() {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  if (!meme) {
    return;
  }
  try {
    await saveMeme({
      id: meme.id,
      name: meme.name,
      doc: structuredClone(doc()),
      thumb: thumbnail(),
      updated: Date.now()
    });
    saveFailed = false;
  } catch (err) {
    console.error(err);
    if (!saveFailed) {
      toast("Drafts can't be saved on this device right now. Export your meme before leaving.");
    }
    saveFailed = true;
  }
}

async function saveAsTemplate() {
  if (!meme) {
    return;
  }
  try {
    await saveMeme({
      id: uid('template', Date.now().toString(36)),
      name: meme.name,
      doc: structuredClone(doc()),
      thumb: thumbnail(),
      updated: Date.now(),
      template: true
    });
    toast('Saved as a template. Find it under Your memes.');
  } catch (err) {
    console.error(err);
    toast("The template couldn't be saved. Your device may be out of space.");
  }
}

/* ---------- Selection and layers ---------- */

function select(id: string | null, { focus = false } = {}) {
  const same = id === selectedId && cellIndex === null;
  selectedId = id;
  cellIndex = null;
  if (!same) {
    renderPanel();
  }
  if (focus) {
    textInput.focus();
  }
  draw();
}

function addLayer(layer: Layer, options?: { focus: boolean }) {
  doc().layers.push(layer);
  loadFonts();
  changed();
  selectedId = null;
  select(layer.id, options);
}

function addText() {
  const size = 90;
  addLayer(newText({ x: 500, y: doc().h / 2, w: 800, size, caps: true }), { focus: true });
}

function addSticker(emoji: string) {
  const n = doc().layers.length % 5;
  addLayer(
    newText({
      text: emoji,
      x: 500 + n * 30,
      y: doc().h / 2 + n * 30,
      w: 260,
      size: 200,
      strokeWidth: 0,
      lineHeight: 1.2,
      sticker: true
    })
  );
}

function addCensor(mode: CensorLayer['mode']) {
  addLayer(newCensor({ x: 500, y: doc().h / 2, w: 300, h: mode === 'bar' ? 80 : 200, mode }));
}

function addProp(id: string) {
  const prop = findProp(id);
  if (!prop) {
    return;
  }
  const make = (x: number) =>
    newProp({ prop: id, x, y: doc().h / 2, w: prop.size, h: (prop.size * prop.height) / 100 });
  if (id === 'laser') {
    // One for each eye.
    doc().layers.push(make(390));
    addLayer(make(610));
  } else {
    addLayer(make(500));
  }
}

function addBubble(bubble: Bubble) {
  const look = { font: 'Comic Neue', fill: '#111111', accent: '#e3122f', strokeWidth: 0 };
  addLayer(newText({ ...look, bubble, x: 500, y: doc().h * 0.3, w: 420, size: 60 }), { focus: true });
}

/* ---------- Drawing ---------- */

/** Lines go on one layer until the tool is closed or that layer is changed some other way. */
function drawingLayer(): DrawLayer {
  const open = doc().layers.at(-1);
  if (open?.type === 'draw' && open.id === drawingId && isUntouched(open)) {
    return open;
  }
  const layer = newDrawing();
  drawingId = layer.id;
  doc().layers.push(layer);
  return layer;
}

function eraseAt({ x, y }: Point) {
  for (const layer of doc().layers) {
    if (layer.type === 'draw' && !layer.hidden && !layer.locked) {
      const at = toDrawing(layer, x, y);
      const kept = layer.strokes.filter(s => !touches(s, at.x, at.y, (pen.size / 2 + 8) / at.scale));
      layer.strokes = kept;
    }
  }
}

export async function addImageLayer(file: File): Promise<void> {
  if (cellIndex !== null) {
    await fillFrom(cellIndex, [file]);
    return;
  }
  try {
    const { id, ratio } = await addAsset(file);
    const w = Math.min(460, (doc().h * 0.6) / ratio);
    addLayer(newImage({ asset: id, x: 500, y: doc().h / 2, w, h: w * ratio }));
  } catch (err) {
    console.error(err);
    toast("That file couldn't be opened as a picture. Try a JPG, PNG or WebP.");
  }
}

async function changePhoto() {
  const file = await pickFile('image/*');
  if (!file) {
    return;
  }
  try {
    const { id, ratio } = await addAsset(file);
    Object.assign(doc(), { ratio, boxes: null });
    Object.assign(doc().photo, { asset: id, crop: undefined });
    applyLayout(doc(), doc().layout);
    changed();
    renderPanel();
  } catch (err) {
    console.error(err);
    toast("That file couldn't be opened as a picture. Try a JPG, PNG or WebP.");
  }
}

const croppedRatio = (image: HTMLImageElement, crop?: Crop) =>
  (image.naturalHeight * (crop?.h ?? 1)) / (image.naturalWidth * (crop?.w ?? 1));

/** Crop the selected picture, or the meme's own picture when nothing is selected. */
function cropPicture() {
  const layer = selected();
  const target = layer?.type === 'image' ? layer : doc().photo;
  const image = target.asset ? getAsset(target.asset) : undefined;
  if (!image) {
    return;
  }
  openCropper(image, target.crop, crop => {
    if (layer?.type === 'image') {
      cropLayer(layer, crop);
    } else {
      cropPhoto(doc(), crop, croppedRatio(image, crop));
    }
    changed();
    renderPanel();
  });
}

/* ---------- Collage ---------- */

/** Read pictures one at a time: decoding several big photos at once can crash a phone browser. */
export async function readPictures(files: File[]): Promise<{ id: string; ratio: number }[]> {
  const pictures = [];
  let failed = 0;
  for (const file of files.slice(0, MAX_CELLS)) {
    try {
      pictures.push(await addAsset(file, COLLAGE_SIDE));
    } catch (err) {
      console.error(err);
      failed++;
    }
  }
  if (failed) {
    toast(failed === 1 ? "One picture couldn't be opened." : `${failed} pictures couldn't be opened.`);
  } else if (files.length > MAX_CELLS) {
    toast(`A collage holds ${MAX_CELLS} pictures, so the rest were left out.`);
  }
  return pictures;
}

/** Turn a meme into a collage of these pictures. */
export function makeCollage(target: Doc, assets: string[]): void {
  const collage: Collage = {
    layout: layoutFor(Math.max(2, assets.length)),
    gap: 12,
    border: 12,
    radius: 0,
    color: '#ffffff',
    cells: assets.map(asset => newCell(asset)),
    photoRatio: target.ratio
  };
  fillCells(collage);
  target.collage = collage;
  target.ratio = 1;
  const typed = target.layers.some(l => l.type === 'text' && l.text);
  // Empty caption spots would sit on top of the frames and catch every tap.
  applyLayout(target, typed ? target.layout : 'free');
}

function endCollage() {
  const { collage } = doc();
  if (!collage) {
    return;
  }
  const asset = doc().photo.asset ?? mainAsset(doc());
  const image = asset ? getAsset(asset) : undefined;
  doc().ratio = image ? croppedRatio(image, doc().photo.crop) : collage.photoRatio;
  doc().photo.asset = asset;
  doc().collage = undefined;
  cellIndex = null;
  applyLayout(doc(), doc().layout);
  changed();
  renderPanel();
}

/** Fill the chosen frame, then any empty ones, with newly picked pictures. */
async function fillFrom(index: number, files: File[]) {
  const pictures = await readPictures(files);
  const collage = meme?.doc.collage;
  if (!collage || !pictures.length) {
    return;
  }
  const visible = cellRects(doc()).map((_, i) => i);
  const targets = [index, ...visible.filter(i => i !== index && !collage.cells[i]?.asset)];
  pictures.forEach(({ id }, n) => {
    const at = targets[n];
    if (at !== undefined) {
      collage.cells[at] = newCell(id);
    }
  });
  changed();
  renderPanel();
}

async function pickForCell() {
  if (cellIndex !== null) {
    const index = cellIndex;
    await fillFrom(index, await pickFiles('image/*', { multiple: !cell()?.asset }));
  }
}

function swapCell(by: number) {
  const { collage } = doc();
  if (!collage || cellIndex === null) {
    return;
  }
  const count = cellRects(doc()).length;
  const to = (cellIndex + by + count) % count;
  const [a, b] = [collage.cells[cellIndex], collage.cells[to]];
  if (a && b) {
    collage.cells[cellIndex] = b;
    collage.cells[to] = a;
    cellIndex = to;
    changed();
    renderPanel();
  }
}

function duplicate() {
  const layer = selected();
  if (!layer) {
    return;
  }
  // A copy is a free layer, not another holder of the layout's text slot.
  const copy: Layer = { ...structuredClone(layer), slot: undefined, preset: undefined, was: undefined };
  addLayer({ ...copy, id: uid(copy.type), x: copy.x + 40, y: copy.y + 40 });
}

function remove(id = selectedId) {
  const layers = doc().layers;
  layers.splice(
    layers.findIndex(l => l.id === id),
    1
  );
  if (id === selectedId) {
    selectedId = null;
  }
  changed();
  renderPanel();
}

function reorder(id: string | null, by: number) {
  const layers = doc().layers;
  const from = layers.findIndex(l => l.id === id);
  const to = Math.max(0, Math.min(layers.length - 1, from + by));
  layers.splice(to, 0, ...layers.splice(from, 1));
  changed();
  renderPanel();
}

/* ---------- Panel ---------- */

const PALETTE = [
  '#ffffff',
  '#111111',
  '#ffd60a',
  '#ff7a00',
  '#e3122f',
  '#ff1fa8',
  '#8a3ffc',
  '#0a66ff',
  '#59c8ff',
  '#19b36b',
  '#7dff5a',
  '#8b5a2b'
];

const swatches = (key: string, value: string, { none }: { none?: string } = {}) => `
  <div class="swatches" role="group">
    ${none ? `<button class="swatch swatch-none" data-color="${key}" data-value="" aria-pressed="${!value}" aria-label="${none}"></button>` : ''}
    <label class="swatch swatch-custom" style="--c:${esc(value || '#888888')}"><input type="color" data-set="${key}" value="${esc(value || '#888888')}" aria-label="Pick any color"></label>
    ${PALETTE.map(c => `<button class="swatch" style="--c:${c}" data-color="${key}" data-value="${c}" aria-pressed="${c === value}" aria-label="${c}"></button>`).join('')}
  </div>`;

const format = (value: number) => String(Math.round(value * 100) / 100);

const slider = (key: string, label: string, value: number, min: number, max: number, step = 1) => `
  <label class="slider"><span>${label}</span><input type="range" data-set="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${format(value)}</output></label>`;

const choice = (key: string, value: Value, options: [Value, string][]) => `
  <div class="segmented" role="group">${options
    .map(
      ([v, label]) =>
        `<button data-choice="${key}" data-value="${v}" aria-pressed="${String(value) === String(v)}">${label}</button>`
    )
    .join('')}</div>`;

const field = (label: string, body: string) => `<div class="field"><h3>${label}</h3>${body}</div>`;

function lookPreview(style: TextStyle) {
  const css = [
    `font-family:'${esc(style.font)}'`,
    `color:${style.fill2 && !style.strokeWidth ? style.fill2 : style.fill}`,
    style.strokeWidth
      ? `-webkit-text-stroke:${style.strokeWidth * 0.26}px ${style.stroke};paint-order:stroke fill`
      : '',
    style.bg ? `background:${style.bg}` : '',
    style.shadow === 'glow' ? `text-shadow:0 0 9px ${style.shadowColor},0 0 9px ${style.shadowColor}` : '',
    style.shadow === 'hard' ? `text-shadow:2px 2px 0 ${style.shadowColor}` : '',
    style.shadow === 'soft' ? `text-shadow:0 2px 5px ${style.shadowColor}` : ''
  ];
  return css.filter(Boolean).join(';');
}

const textTabs: Record<TextTab, (layer: TextLayer) => string> = {
  looks: layer => {
    const own = ownLooks();
    return `<div class="looks">
      ${[...own, ...LOOKS]
        .map((look, i) => {
          loadFont(look.style.font);
          return `<button class="look" data-look="${i}"><b style="${lookPreview(look.style)}">Aa</b><span>${esc(look.name)}</span></button>`;
        })
        .join('')}
      </div>
      <div class="row"><button class="soft" data-act="saveLook">${icon('plus')}Save this look</button>
      ${own.length ? `<button class="soft" data-act="clearLook">${icon('trash')}Remove last saved</button>` : ''}</div>
      ${layer.fill2 ? '' : '<p class="tip">Put *stars* around a word to highlight it.</p>'}`;
  },
  font: layer => `
    <div class="fonts">
      <button class="font" data-act="uploadFont">${icon('plus')}Your font</button>
      ${[...userFonts.map(family => ({ family, label: family })), ...FONTS]
        .map(f => {
          loadFont(f.family);
          return `<button class="font" data-font="${esc(f.family)}" aria-pressed="${f.family === layer.font}" style="font-family:'${esc(f.family)}'">${esc(f.label)}</button>`;
        })
        .join('')}
    </div>`,
  color: layer => `
    ${field('Text', swatches('fill', layer.fill))}
    ${field('Blend into', swatches('fill2', layer.fill2, { none: 'No blend' }))}
    ${field('*Starred* words', swatches('accent', layer.accent))}
    ${field('Background', swatches('bg', layer.bg, { none: 'No background' }))}`,
  edge: layer => `
    ${slider('strokeWidth', 'Outline', layer.strokeWidth, 0, 40)}
    ${field('Outline color', swatches('stroke', layer.stroke))}
    ${field(
      'Shadow',
      choice('shadow', layer.shadow, [
        ['none', 'None'],
        ['soft', 'Soft'],
        ['hard', 'Hard'],
        ['glow', 'Glow']
      ])
    )}
    ${field('Shadow color', swatches('shadowColor', layer.shadowColor))}`,
  shape: layer => `
    ${slider('size', 'Size', layer.size, 14, 400)}
    ${slider('curve', 'Curve', layer.curve, -100, 100)}
    ${slider('rotate', 'Tilt', layer.rotate, -180, 180)}
    ${field(
      'Bubble',
      choice('bubble', layer.bubble ?? '', [
        ['', 'None'],
        ['speech', 'Speech'],
        ['thought', 'Thought'],
        ['shout', 'Shout']
      ])
    )}
    ${layer.bubble ? slider('tail', 'Tail', layer.tail ?? 120, 0, 360) : ''}
    ${slider('lineHeight', 'Line gap', layer.lineHeight, 0.8, 2, 0.02)}
    ${slider('opacity', 'Opacity', layer.opacity, 0.1, 1, 0.05)}
    <div class="row">${choice('align', layer.align, [
      ['left', 'Left'],
      ['center', 'Center'],
      ['right', 'Right']
    ])}
    ${choice('caps', layer.caps, [
      [false, 'Aa'],
      [true, 'AA']
    ])}</div>`
};

const TEXT_TABS: [TextTab, string][] = [
  ['looks', 'Looks'],
  ['font', 'Font'],
  ['color', 'Color'],
  ['edge', 'Outline'],
  ['shape', 'Shape']
];

const layerActions = (layer: Layer) => `
  <div class="row">
    <button class="soft" data-act="duplicate">${icon('copy')}Duplicate</button>
    <button class="soft" data-act="front">${icon('front')}To front</button>
    <button class="soft" data-act="lock" aria-pressed="${!!layer.locked}">${icon('lock')}${layer.locked ? 'Unlock' : 'Lock'}</button>
    <button class="soft" data-act="remove">${icon('trash')}Delete</button>
  </div>`;

const censorControls = (layer: CensorLayer) => `
  ${choice('mode', layer.mode, [
    ['pixel', 'Pixelate'],
    ['blur', 'Blur'],
    ['bar', 'Black bar']
  ])}
  ${layer.mode === 'bar' ? '' : slider('amount', 'Strength', layer.amount, 1, 100)}`;

const STICKERS =
  '😂 🤣 😭 💀 😎 🤡 😏 🙃 😬 🤔 🧐 😳 🥺 😤 😡 🤯 🥴 😴 🤢 🥶 🥵 😈 👻 👽 🤖 💩 🐸 🐶 🐱 🐒 🐔 🐐 🦍 🐍 👀 👁️ 👄 🧠 💪 👍 👎 👏 🙏 🤝 🤌 👌 ✌️ 🖕 👉 👈 👆 👇 ❤️ 💔 🔥 💯 💥 💢 💦 💨 ✨ ⭐ ⚡ 🌈 ❌ ✅ ❓ ❗ 🚫 ⚠️ 🔴 ⬆️ ⬇️ ➡️ ⬅️ 👑 🎩 🧢 🕶️ 💎 💰 💸 📈 📉 🏆 🎉 🍿 🍕 🍔 🌶️ ☕ 🍺 🚀 🚗 🚨 📸 📱 💻 🎮 ⏰ 🗿 🤏'.split(
    ' '
  );

const ASPECTS: [string, string, number][] = [
  ['', 'Original', 1],
  ['1', 'Square', 1],
  ['0.8', 'Portrait 4:5', 0.8],
  ['0.5625', 'Story 9:16', 0.5625],
  ['1.7778', 'Wide 16:9', 1.7778]
];

const layerName = (layer: Layer) =>
  layer.type === 'text'
    ? layer.text || 'Empty text'
    : {
        image: 'Picture',
        censor: 'Hidden area',
        rect: 'Layout shape',
        draw: 'Drawing',
        prop: (layer.type === 'prop' && findProp(layer.prop)?.name) || 'Prop'
      }[layer.type];

const LAYER_ICONS = { text: 'text', image: 'image', censor: 'eyeoff', rect: 'layout', draw: 'pencil', prop: 'smile' };

let propPictures: string[] | null = null;

function propSamples(): string[] {
  propPictures ??= PROPS.map(prop => {
    const small = document.createElement('canvas');
    small.width = 132;
    small.height = 108;
    const sctx = context2d(small);
    const scale = Math.min(120 / 100, 96 / prop.height);
    sctx.translate(66 - 50 * scale, 54 - (prop.height / 2) * scale);
    sctx.scale(scale, scale);
    prop.draw(sctx);
    return small.toDataURL();
  });
  return propPictures;
}

const effects = () => doc().effects ?? NO_EFFECTS;

/** Small previews of the open picture, made once per picture. */
let samples: { key: string; urls: string[] } | null = null;

function presetSamples(): string[] {
  const asset = mainAsset(doc());
  const image = asset ? getAsset(asset) : undefined;
  if (!asset || !image) {
    return [];
  }
  const crop = doc().collage ? undefined : doc().photo.crop;
  const key = asset + JSON.stringify(crop);
  if (samples?.key !== key) {
    const small = document.createElement('canvas');
    small.width = 132;
    small.height = 100;
    const sctx = context2d(small);
    const iw = image.naturalWidth * (crop?.w ?? 1);
    const ih = image.naturalHeight * (crop?.h ?? 1);
    const cover = Math.max(small.width / iw, small.height / ih);
    const [w, h] = [iw * cover, ih * cover];
    const urls = PRESETS.map(({ filter, fry }) => {
      const picture = withEffects(image, { ...NO_EFFECTS, filter, fry }, w, crop);
      sctx.drawImage(picture, ...sourceOf(picture, crop), (small.width - w) / 2, (small.height - h) / 2, w, h);
      return small.toDataURL('image/jpeg', 0.8);
    });
    samples = { key, urls };
  }
  return samples.urls;
}

const SHAPES: [number, string][] = [
  [1, 'Square'],
  [1.25, 'Portrait'],
  [0.75, 'Landscape'],
  [16 / 9, 'Tall'],
  [9 / 16, 'Wide']
];

const collageControls = (collage: Collage) => `
  <div class="collages">${COLLAGES.map(
    l => `<button class="collage" data-collage="${l.id}" aria-pressed="${l.id === collage.layout}" aria-label="${l.cells.length} pictures, ${l.id.slice(2)}">
      ${l.cells.map(([x, y, w, h]) => `<i style="left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%"></i>`).join('')}</button>`
  ).join('')}</div>
  <p class="tip">Tap a frame to choose it. Drag or pinch to move the picture inside it.</p>
  ${slider('collage.gap', 'Gap', collage.gap, 0, 80)}
  ${slider('collage.border', 'Border', collage.border, 0, 80)}
  ${slider('collage.radius', 'Corners', collage.radius, 0, 1, 0.05)}
  ${field('Gap and border color', swatches('collage.color', collage.color))}
  ${field('Shape', `<div class="row">${SHAPES.map(([r, label]) => `<button class="soft" data-shape="${r}" aria-pressed="${Math.abs(r - doc().ratio) < 0.001}">${label}</button>`).join('')}</div>`)}
  <h3 class="panel-title">Meme layout</h3>`;

const cellControls = (picture: Cell) => `
  <div class="row">
    <button class="soft" data-act="pickForCell">${icon('image')}${picture.asset ? 'Change picture' : 'Add pictures'}</button>
    <button class="soft" data-act="cellBack">${icon('back')}Swap back</button>
    <button class="soft" data-act="cellForward">${icon('forward')}Swap forward</button>
    ${picture.asset ? `<button class="soft" data-act="clearCell">${icon('trash')}Remove</button>` : ''}
  </div>
  ${picture.asset ? slider('cell.zoom', 'Zoom', picture.zoom, 1, 5, 0.05) + '<p class="tip">Drag the picture to move it inside its frame.</p>' : ''}`;

const cropButton = () =>
  doc().photo.asset && !doc().collage
    ? `<button class="soft" data-act="crop">${icon('crop')}Crop picture</button>`
    : '';

const tools: Record<Tool, () => string> = {
  layout: () => `
    ${doc().collage ? collageControls(doc().collage!) : ''}
    <div class="layouts">${LAYOUTS.map(l => `<button class="layout" data-layout="${l.id}" aria-pressed="${l.id === doc().layout}"><i class="lay lay-${l.id}" aria-hidden="true"><u></u><u></u><u></u></i><span>${l.name}</span></button>`).join('')}</div>
    ${
      doc().collage
        ? `<div class="row"><button class="soft" data-act="endCollage">${icon('image')}Back to one picture</button></div>`
        : `<div class="row"><button class="soft" data-act="changePhoto">${icon('image')}${doc().photo.asset ? 'Change picture' : 'Add a background picture'}</button>
      ${cropButton()}
      <button class="soft" data-act="startCollage">${icon('grid')}Make a collage</button></div>`
    }`,
  sticker: () => `
    <div class="row"><button class="soft" data-act="addImage">${icon('image')}Add your own picture</button></div>
    ${field('Speech bubbles', `<div class="row"><button class="soft" data-bubble="speech">Speech</button><button class="soft" data-bubble="thought">Thought</button><button class="soft" data-bubble="shout">Shout</button></div>`)}
    <div class="props">${propSamples()
      .map(
        (url, i) =>
          `<button class="prop" data-prop="${PROPS[i]!.id}"><img src="${url}" alt=""><span>${PROPS[i]!.name}</span></button>`
      )
      .join('')}</div>
    <div class="stickers">${STICKERS.map(s => `<button data-sticker="${s}" aria-label="Add ${s}">${s}</button>`).join('')}</div>`,
  draw: () => `
    <div class="pens">${choice('pen', pen.kind, [
      ['pen', 'Pen'],
      ['highlight', 'Marker'],
      ['neon', 'Neon'],
      ['arrow', 'Arrow'],
      ['oval', 'Circle'],
      ['erase', 'Eraser']
    ])}</div>
    <p class="tip">${pen.kind === 'erase' ? 'Rub over a line to remove it.' : isShape(pen.kind) ? 'Drag on the picture from one end to the other.' : 'Draw on the picture with one finger.'}</p>
    ${slider('pen.size', pen.kind === 'erase' ? 'Eraser size' : 'Thickness', pen.size, 3, 80)}
    ${pen.kind === 'erase' ? '' : field('Color', swatches('pen.color', pen.color))}`,
  effects: () => {
    const fx = effects();
    const hide = field(
      'Hide something',
      `<div class="row">
        <button class="soft" data-censor="pixel">Pixelate</button>
        <button class="soft" data-censor="blur">Blur</button>
        <button class="soft" data-censor="bar">Black bar</button>
      </div>`
    );
    if (!mainAsset(doc())) {
      return `<p class="tip">Filters work on a picture, and this meme doesn't have one yet.</p>
        <div class="row"><button class="soft" data-act="changePhoto">${icon('image')}Add a background picture</button></div>${hide}`;
    }
    const urls = presetSamples();
    return `
      <div class="filters">${PRESETS.map((p, i) => `<button class="filter" data-preset="${i}" aria-pressed="${p.filter === fx.filter && p.fry === fx.fry}"><img src="${urls[i]}" alt=""><span>${esc(p.name)}</span></button>`).join('')}</div>
      ${hide}
      ${slider('fx.fry', 'Deep fry', fx.fry, 0, 100)}
      ${slider('fx.brightness', 'Brightness', fx.brightness, -100, 100)}
      ${slider('fx.contrast', 'Contrast', fx.contrast, -100, 100)}
      ${slider('fx.saturation', 'Color', fx.saturation, -100, 100)}
      ${slider('fx.warmth', 'Warmth', fx.warmth, -100, 100)}
      ${slider('fx.blur', 'Blur', fx.blur, 0, 100)}
      ${slider('fx.pixelate', 'Pixelate', fx.pixelate, 0, 100)}
      ${slider('fx.vignette', 'Dark edges', fx.vignette, 0, 100)}
      ${slider('fx.grain', 'Grain', fx.grain, 0, 100)}
      <div class="row"><button class="soft" data-act="resetEffects" ${isPlain(fx) ? 'disabled' : ''}>${icon('undo')}Reset effects</button></div>`;
  },
  size: () => `
    ${cropButton() && `<div class="row">${cropButton()}</div>`}
    <div class="aspects">${ASPECTS.map(([v, label, r]) => `<button class="aspect" data-aspect="${v}" aria-pressed="${String(doc().aspect ?? '') === v}"><i style="aspect-ratio:${r}" class="${v ? '' : 'orig'}" aria-hidden="true"></i><span>${label}</span></button>`).join('')}</div>
    ${doc().aspect ? field('Fill the edges', `<div class="row"><button class="soft" data-act="blur" aria-pressed="${doc().pad === 'blur'}">Blurred picture</button></div>${swatches('doc.pad', doc().pad === 'blur' ? '' : doc().pad)}`) : ''}
    ${field('Background', swatches('doc.bg', doc().bg))}`,
  layers: () => `
    <ol class="layers">${[...doc().layers]
      .reverse()
      .map(
        l => `<li class="${l.id === selectedId ? 'on' : ''}">
        <button class="layer-name" data-pick="${l.id}">${icon(LAYER_ICONS[l.type])}<span>${esc(layerName(l))}</span></button>
        <button data-up="${l.id}" aria-label="Move forward">${icon('up')}</button>
        <button data-down="${l.id}" aria-label="Move back">${icon('down')}</button>
        <button data-hide="${l.id}" aria-pressed="${!!l.hidden}" aria-label="${l.hidden ? 'Show' : 'Hide'}">${icon(l.hidden ? 'eyeoff' : 'eye')}</button>
        <button data-lock="${l.id}" aria-pressed="${!!l.locked}" aria-label="${l.locked ? 'Unlock' : 'Lock'}">${icon('lock')}</button>
      </li>`
      )
      .join('')}</ol>
    ${doc().layers.length ? '' : '<p class="tip">Nothing on the picture yet. Add text or a sticker.</p>'}`
};

function renderPanel() {
  if (!meme) {
    return;
  }
  const layer = selected();
  const text = selectedText();
  const editingText = text && !text.sticker ? text : null;
  const keep = panel.dataset.view;
  const picture = layer ? null : cell();
  const now = layer ? `${layer.id}:${textTab}` : picture ? `cell:${cellIndex}` : tool;
  const scroll = panel.scrollTop;

  $('#textRow').hidden = !editingText;
  if (editingText && textInput.value !== editingText.text) {
    textInput.value = editingText.text;
  }
  $('#tabs').innerHTML = layer
    ? `<button class="tab-back" data-act="done" aria-label="Done with this layer">${icon('check')}</button>` +
      (editingText
        ? TEXT_TABS.map(
            ([id, label]) => `<button data-tab="${id}" aria-pressed="${id === textTab}">${label}</button>`
          ).join('')
        : `<strong>${text?.sticker ? 'Sticker' : layerName(layer)}</strong>`)
    : picture
      ? `<button class="tab-back" data-act="done" aria-label="Done with this picture">${icon('check')}</button><strong>Picture ${(cellIndex ?? 0) + 1}</strong>`
      : [
          ['layout', 'layout', 'Layout'],
          ['text', 'text', 'Text'],
          ['sticker', 'smile', 'Stickers'],
          ['draw', 'pencil', 'Draw'],
          ['effects', 'wand', 'Effects'],
          ['size', 'crop', 'Size'],
          ['layers', 'layers', 'Layers']
        ]
          .map(
            ([id, glyph, label]) =>
              `<button class="tool" data-tool="${id}" aria-pressed="${id === tool}">${icon(glyph)}<span>${label}</span></button>`
          )
          .join('');

  if (editingText) {
    panel.innerHTML = textTabs[textTab](editingText) + (textTab === 'shape' ? layerActions(editingText) : '');
  } else if (layer) {
    panel.innerHTML = `
      ${layer.type === 'censor' ? censorControls(layer) : ''}
      ${layer.type === 'image' ? `<div class="row"><button class="soft" data-act="crop">${icon('crop')}Crop</button></div>` : ''}
      ${layerActions(layer)}
      ${slider('rotate', 'Tilt', layer.rotate, -180, 180)}
      ${layer.type === 'censor' ? '' : slider('opacity', 'Opacity', layer.opacity, 0.1, 1, 0.05)}
      ${layer.type === 'image' ? slider('radius', 'Corners', layer.radius, 0, 1, 0.05) : ''}
      ${layer.type === 'image' || layer.type === 'prop' ? `<div class="row"><button class="soft" data-act="flip">${icon('flip')}Flip</button></div>` : ''}
      ${layer.type === 'rect' ? field('Fill', swatches('fill', layer.fill?.startsWith('#') ? layer.fill : '')) : ''}`;
  } else if (picture) {
    panel.innerHTML = cellControls(picture);
  } else {
    panel.innerHTML = tools[tool]();
  }
  panel.dataset.view = now;
  panel.scrollTop = keep === now ? scroll : 0;
  // Rebuilding the panel rewinds its sideways strips, so bring the chosen item back into view.
  const chosen = panel.querySelector<HTMLElement>('.collages [aria-pressed="true"], .filters [aria-pressed="true"]');
  if (chosen?.parentElement) {
    const strip = chosen.parentElement;
    strip.scrollLeft = chosen.offsetLeft - strip.offsetLeft - (strip.clientWidth - chosen.offsetWidth) / 2;
  }
}

/** Controls name the setting they change in the markup, so this is the one place types can't follow. */
const assign = <T extends object>(target: T, key: string, value: Value): T => Object.assign(target, { [key]: value });

function setValue(key: string, value: Value) {
  if (key.startsWith('doc.')) {
    assign(doc(), key.slice(4), value);
  } else if (key.startsWith('collage.')) {
    assign(doc().collage ?? {}, key.slice(8), value);
  } else if (key.startsWith('pen.')) {
    assign(pen, key.slice(4), value);
  } else if (key.startsWith('cell.')) {
    assign(cell() ?? {}, key.slice(5), value);
  } else if (key.startsWith('fx.')) {
    doc().effects = assign({ ...effects() }, key.slice(3), value);
  } else {
    const layer = selected();
    if (!layer) {
      return;
    }
    assign(layer, key, value);
    if (key === 'size' && layer.type === 'text') {
      layer.maxH = 0; // A size picked by hand beats shrink-to-fit.
    }
  }
}

panel.addEventListener('input', evt => {
  const input = closest<HTMLInputElement>(evt, 'input[data-set]');
  const key = input?.dataset.set;
  if (!input || !key) {
    return;
  }
  if (input.type === 'range') {
    setValue(key, input.valueAsNumber);
    input.nextElementSibling?.replaceChildren(format(input.valueAsNumber));
  } else {
    setValue(key, input.value);
    input.parentElement?.style.setProperty('--c', input.value);
  }
  changed(`${selectedId}:${key}`);
});

const acts: Record<string, () => void> = {
  done: () => select(null),
  duplicate,
  remove: () => remove(),
  front: () => reorder(selectedId, Infinity),
  lock: () => {
    const layer = selected();
    if (layer) {
      layer.locked = !layer.locked;
      changed();
      renderPanel();
    }
  },
  flip: () => {
    const layer = selected();
    if (layer?.type === 'image' || layer?.type === 'prop') {
      layer.flip = !layer.flip;
      changed();
    }
  },
  blur: () => {
    doc().pad = 'blur';
    changed();
    renderPanel();
  },
  startCollage() {
    const { asset, crop } = doc().photo;
    makeCollage(doc(), asset ? [asset] : []);
    const first = doc().collage?.cells[0];
    if (first && crop) {
      // Frames have their own shape, so start from the same part of the picture.
      Object.assign(first, { cx: crop.x + crop.w / 2, cy: crop.y + crop.h / 2 });
      first.zoom = Math.min(5, 1 / Math.max(crop.w, crop.h));
    }
    changed();
    renderPanel();
  },
  endCollage,
  pickForCell,
  cellBack: () => swapCell(-1),
  cellForward: () => swapCell(1),
  clearCell() {
    if (doc().collage && cellIndex !== null) {
      doc().collage!.cells[cellIndex] = newCell();
      changed();
      renderPanel();
    }
  },
  resetEffects: () => {
    doc().effects = undefined;
    changed();
    renderPanel();
  },
  changePhoto,
  crop: cropPicture,
  async addImage() {
    const file = await pickFile('image/*');
    if (file) {
      addImageLayer(file);
    }
  },
  async uploadFont() {
    const file = await pickFile('.ttf,.otf,.woff,.woff2');
    if (!file) {
      return;
    }
    try {
      setValue('font', await uploadFont(file));
      changed();
      renderPanel();
    } catch (err) {
      console.error(err);
      toast("That font couldn't be read. Use a TTF, OTF or WOFF file.");
    }
  },
  saveLook() {
    const layer = selectedText();
    if (!layer) {
      return;
    }
    const looks = ownLooks();
    const style = Object.fromEntries(LOOK_KEYS.map(k => [k, layer[k]])) as unknown as TextStyle;
    looks.unshift({ name: `Mine ${looks.length + 1}`, style });
    storage.set('looks', looks);
    renderPanel();
    toast('Look saved. It comes first in the list.');
  },
  clearLook() {
    storage.set('looks', ownLooks().slice(1));
    renderPanel();
  }
};

$('#dock').addEventListener('click', evt => {
  const button = closest(evt, 'button');
  if (!button || !meme) {
    return;
  }
  const d = button.dataset;
  const byId = (id: string) => doc().layers.find(l => l.id === id);

  if (d.act) {
    acts[d.act]?.();
  } else if (d.tool === 'text') {
    addText();
  } else if (d.tool) {
    tool = d.tool as Tool;
    drawingId = null;
    renderPanel();
  } else if (d.tab) {
    textTab = d.tab as TextTab;
    textInput.blur();
    renderPanel();
  } else if (d.look) {
    const look = [...ownLooks(), ...LOOKS][Number(d.look)];
    const layer = selectedText();
    if (!look || !layer) {
      return;
    }
    Object.assign(layer, look.style);
    loadFont(look.style.font).then(draw);
    changed();
    renderPanel();
  } else if (d.font) {
    setValue('font', d.font);
    loadFont(d.font).then(draw);
    changed();
    renderPanel();
  } else if (d.color) {
    setValue(d.color, d.value ?? '');
    changed();
    renderPanel();
  } else if (d.choice === 'pen') {
    pen.kind = d.value as Pen | 'erase';
    renderPanel();
  } else if (d.choice) {
    setValue(d.choice, d.choice === 'caps' ? d.value === 'true' : (d.value ?? ''));
    changed();
    renderPanel();
  } else if (d.collage) {
    const { collage } = doc();
    if (collage) {
      collage.layout = d.collage;
      fillCells(collage);
    }
    changed();
    renderPanel();
  } else if (d.shape) {
    doc().ratio = Number(d.shape);
    applyLayout(doc(), doc().layout);
    changed();
    renderPanel();
  } else if (d.preset) {
    const { filter, fry }: { filter: FilterId; fry: number } = PRESETS[Number(d.preset)] ?? NO_EFFECTS;
    doc().effects = { ...effects(), filter, fry };
    changed();
    renderPanel();
  } else if (d.censor) {
    addCensor(d.censor as CensorLayer['mode']);
  } else if (d.prop) {
    addProp(d.prop);
  } else if (d.bubble) {
    addBubble(d.bubble as Bubble);
  } else if (d.sticker) {
    addSticker(d.sticker);
  } else if (d.layout) {
    applyLayout(doc(), d.layout as LayoutId);
    loadFonts();
    changed();
    renderPanel();
  } else if (d.aspect != null) {
    doc().aspect = Number(d.aspect) || null;
    if (doc().aspect && mainAsset(doc()) && doc().pad === '#ffffff') {
      doc().pad = 'blur';
    }
    changed();
    renderPanel();
  } else if (d.pick) {
    select(d.pick);
  } else if (d.up) {
    reorder(d.up, 1);
  } else if (d.down) {
    reorder(d.down, -1);
  } else if (d.hide || d.lock) {
    const layer = byId(d.hide ?? d.lock ?? '');
    const key = d.hide ? 'hidden' : 'locked';
    if (!layer) {
      return;
    }
    layer[key] = !layer[key];
    changed();
    renderPanel();
  }
});

textInput.addEventListener('input', () => {
  const layer = selectedText();
  if (layer) {
    layer.text = textInput.value;
    changed(`${layer.id}:text`);
  }
});

/* ---------- Touch, mouse, keyboard ---------- */

const toDoc = (x: number, y: number): Point => {
  const room = stage.getBoundingClientRect();
  return { x: (x - room.left - view.left) / view.scale, y: (y - room.top - view.top) / view.scale };
};

bindGestures(stage, {
  toDoc,
  selected,
  pick(point) {
    const slack = 14 / view.scale;
    const hit = [...doc().layers].reverse().find(l => {
      if (l.hidden || l.locked) {
        return false;
      }
      if (l.type === 'text' && !l.text) {
        return hitTest(ctx, { ...l, type: 'rect', h: boundsOf(l).h, radius: 0 }, point.x, point.y);
      }
      return hitTest(ctx, l, point.x, point.y, slack);
    });
    return hit ?? null;
  },
  select,
  isDrawing: () => tool === 'draw' && !selected() && !cell(),
  penDown({ x, y }) {
    if (pen.kind === 'erase') {
      rubbedFrom = { x, y };
      eraseAt(rubbedFrom);
    } else {
      stroke = { pen: pen.kind, color: pen.color, size: pen.size, points: isShape(pen.kind) ? [x, y, x, y] : [x, y] };
      const layer = drawingLayer();
      layer.strokes.push(stroke);
      fitDrawing(layer);
    }
    draw();
  },
  penMove(point) {
    if (pen.kind === 'erase') {
      // Fill in between touch reports, or a fast rub would jump over lines.
      const from = rubbedFrom ?? point;
      const steps = Math.max(1, Math.ceil(Math.hypot(point.x - from.x, point.y - from.y) / 10));
      for (let i = 1; i <= steps; i++) {
        eraseAt({ x: from.x + ((point.x - from.x) * i) / steps, y: from.y + ((point.y - from.y) * i) / steps });
      }
      rubbedFrom = point;
    } else if (stroke) {
      extend(stroke, point.x, point.y);
      fitDrawing(drawingLayer());
    }
    draw();
  },
  penUp(keep) {
    const layers = doc().layers;
    const layer = layers.at(-1);
    const [x0, y0, x1, y1] = stroke?.points ?? [];
    const tooSmall = stroke && isShape(stroke.pen) && Math.hypot(x1! - x0!, y1! - y0!) < 12;
    if (stroke && layer?.type === 'draw' && (!keep || tooSmall)) {
      layer.strokes.pop();
      if (layer.strokes.length) {
        fitDrawing(layer);
      }
    }
    stroke = null;
    doc().layers = layers.filter(l => l.type !== 'draw' || l.strokes.length);
    changed();
  },
  cell,
  pickCell(point) {
    const index = cellRects(doc()).findIndex(
      r => point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h
    );
    if (index < 0) {
      return null;
    }
    if (index !== cellIndex || selectedId) {
      selectedId = null;
      cellIndex = index;
      renderPanel();
      draw();
    }
    return cell();
  },
  frameCell(from, dx, dy, zoom) {
    const picture = cell();
    const rect = cellRect();
    const image = picture?.asset ? getAsset(picture.asset) : undefined;
    if (!picture || !rect || !image) {
      return;
    }
    picture.zoom = Math.min(5, Math.max(1, from.zoom * zoom));
    const at = placeInCell({ ...from, zoom: picture.zoom }, rect, image.naturalWidth, image.naturalHeight);
    const moved = placeInCell(
      { ...picture, cx: at.cx - dx / at.w, cy: at.cy - dy / at.h },
      rect,
      image.naturalWidth,
      image.naturalHeight
    );
    picture.cx = moved.cx;
    picture.cy = moved.cy;
  },
  tapCell() {
    if (!cell()?.asset) {
      pickForCell();
    }
  },
  edit: () => textInput.focus(),
  snap(layer) {
    const near = 9 / view.scale;
    guides = { x: Math.abs(layer.x - 500) < near, y: Math.abs(layer.y - doc().h / 2) < near };
    if (guides.x) {
      layer.x = 500;
    }
    if (guides.y) {
      layer.y = doc().h / 2;
    }
  },
  moved: draw,
  finished() {
    guides = { x: false, y: false };
    changed();
    renderPanel();
  },
  remove: () => remove()
});

document.addEventListener('keydown', evt => {
  if (!meme || closest(evt, 'input, textarea, dialog')) {
    return;
  }
  const mod = evt.metaKey || evt.ctrlKey;
  const layer = selected();
  const step = evt.shiftKey ? 20 : 4;
  const arrows: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -step],
    ArrowDown: [0, step]
  };
  const nudge = arrows[evt.key];

  if (mod && evt.key.toLowerCase() === 'z') {
    travel(evt.shiftKey ? 'redo' : 'undo');
  } else if (mod && evt.key.toLowerCase() === 'y') {
    travel('redo');
  } else if (mod && evt.key.toLowerCase() === 'd' && layer) {
    duplicate();
  } else if (evt.key === 'Escape') {
    select(null);
  } else if ((evt.key === 'Delete' || evt.key === 'Backspace') && layer && !layer.locked) {
    remove();
  } else if (nudge && layer && !layer.locked) {
    layer.x += nudge[0];
    layer.y += nudge[1];
    changed(`${layer.id}:nudge`);
  } else {
    return;
  }
  evt.preventDefault();
});

$('#undo').addEventListener('click', () => travel('undo'));
$('#redo').addEventListener('click', () => travel('redo'));
$('#export').addEventListener('click', () => {
  if (!meme) {
    return;
  }
  textInput.blur();
  openExport(meme, { onMark: () => changed('mark'), onTemplate: saveAsTemplate });
});

new ResizeObserver(draw).observe(stage);

/* The iPhone keyboard covers the page instead of resizing it, so size the editor to what's visible. */
const viewport = window.visualViewport;
const fitViewport = () => {
  if (!viewport) {
    return;
  }
  const root = document.documentElement;
  root.style.setProperty('--vh', `${viewport.height}px`);
  root.style.setProperty('--vtop', `${viewport.offsetTop}px`);
  $('#editor').classList.toggle('keyboard', window.innerHeight - viewport.height > 140);
};
viewport?.addEventListener('resize', fitViewport);
viewport?.addEventListener('scroll', fitViewport);

document.addEventListener('visibilitychange', () => {
  // iOS may close a backgrounded app without warning, so don't wait for the timer.
  if (document.hidden && saveTimer) {
    save();
  }
});

/* ---------- Open and close ---------- */

function loadFonts() {
  const fonts = new Set(doc().layers.flatMap(l => (l.type === 'text' ? [l.font] : [])));
  return Promise.all([...fonts].map(loadFont)).then(draw);
}

export function openEditor(next: Meme): void {
  meme = next;
  history = new History(meme.doc);
  selectedId = null;
  cellIndex = null;
  drawingId = null;
  tool = 'layout';
  textTab = 'looks';
  guides = { x: false, y: false };
  $('#memeName').textContent = meme.name;
  updateBar();
  renderPanel();
  loadFonts();
  draw();
}

export async function closeEditor(): Promise<void> {
  textInput.blur();
  closeCropper();
  if (saveTimer) {
    await save();
  }
  meme = null;
  selectedId = null;
  cellIndex = null;
}
