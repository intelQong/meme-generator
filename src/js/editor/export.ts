import { $, context2d, toast, toBlob } from '../ui.ts';
import { frame } from './model.ts';
import type { Doc, Meme } from './model.ts';
import { render } from './render.ts';
import { cellRects, placeInCell } from './collage.ts';
import { getAsset } from './store.ts';
import { loadFont } from './fonts.ts';

interface Session {
  meme: Meme;
  onMark(): void;
  onTemplate(): void;
}

const form = $<HTMLFormElement>('#exportForm');
const markInput = $<HTMLInputElement>('[name="mark"]', form);
const download = $<HTMLAnchorElement>('#download');
const share = $<HTMLButtonElement>('#share');
const copy = $<HTMLButtonElement>('#copy');

const MAX_PIXELS = 16000000; // iPhone canvas limit is 16,777,216
const MIN_WIDTH = 1080;

/** Real pixels per document unit in the sharpest picture used. */
function nativeScale(doc: Doc): number {
  if (!doc.collage) {
    const image = doc.photo.asset ? getAsset(doc.photo.asset) : undefined;
    return image ? (image.naturalWidth * (doc.photo.crop?.w ?? 1)) / doc.photo.w : 0;
  }
  const { cells } = doc.collage;
  const scales = cellRects(doc).map((rect, i) => {
    const cell = cells[i];
    const image = cell?.asset ? getAsset(cell.asset) : undefined;
    return cell && image ? image.naturalWidth / placeInCell(cell, rect, image.naturalWidth, image.naturalHeight).w : 0;
  });
  return Math.max(0, ...scales);
}

/** Full resolution: match the original picture's pixels, never below 1080 wide, never above what a phone can handle. */

export function exportScale(doc: Doc, native: number): number {
  const { w, h } = frame(doc);
  return Math.min(Math.max(native, MIN_WIDTH / w), Math.sqrt(MAX_PIXELS / (w * h)), 4096 / Math.max(w, h));
}

let current: { file: File; url: string } | null = null;
let job = 0;
let session: Session | null = null;

async function prepare() {
  if (!session) {
    return;
  }
  const mine = ++job;
  const { meme } = session;
  const { doc } = meme;
  const type = String(new FormData(form).get('format'));
  setReady(false);

  await Promise.all(doc.layers.map(l => (l.type === 'text' ? loadFont(l.font) : null)));
  const { w, h } = frame(doc);
  const scale = exportScale(doc, nativeScale(doc));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  render(context2d(canvas), doc, getAsset, scale);

  const blob = await toBlob(canvas, type, 0.93);
  if (mine !== job) {
    return;
  }
  if (!blob) {
    toast('This device ran out of memory making the picture. Try a smaller photo.');
    return;
  }
  const slug =
    meme.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'meme';
  const file = new File([blob], `${slug}.${type === 'image/png' ? 'png' : 'jpg'}`, { type });
  if (current) {
    URL.revokeObjectURL(current.url);
  }
  current = { file, url: URL.createObjectURL(blob) };
  $<HTMLImageElement>('#exportPreview').src = current.url;
  const size = blob.size > 1e6 ? `${(blob.size / 1e6).toFixed(1)} MB` : `${Math.round(blob.size / 1e3)} KB`;
  $('#exportInfo').textContent = `${canvas.width} × ${canvas.height} pixels, ${size}`;
  download.href = current.url;
  download.download = file.name;
  share.hidden = !navigator.canShare?.({ files: [file] });
  copy.hidden = !(window.ClipboardItem && navigator.clipboard?.write);
  setReady(true);
}

function setReady(ready: boolean) {
  share.disabled = !ready;
  copy.disabled = !ready;
  download.toggleAttribute('aria-disabled', !ready);
}

export function openExport(meme: Meme, handlers: Omit<Session, 'meme'>): void {
  session = { meme, ...handlers };
  markInput.value = meme.doc.mark;
  $<HTMLDialogElement>('#exportDialog').showModal();
  prepare();
}

form.addEventListener('change', prepare);
form.addEventListener('submit', evt => evt.preventDefault());
markInput.addEventListener('input', () => {
  if (!session) {
    return;
  }
  session.meme.doc.mark = markInput.value;
  session.onMark();
});

// The file is ready before the tap: Safari refuses to share if work happens in between.
share.addEventListener('click', async () => {
  if (!current) {
    return;
  }
  try {
    await navigator.share({ files: [current.file] });
  } catch (err) {
    if (!(err instanceof DOMException && err.name === 'AbortError')) {
      console.error(err);
      toast("Sharing didn't work. Use Download instead.");
    }
  }
});

copy.addEventListener('click', async () => {
  if (!current) {
    return;
  }
  try {
    // Clipboards only accept PNG.
    const png = current.file.type === 'image/png' ? current.file : toPng(current.url);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    toast('Copied. Paste it anywhere.');
  } catch (err) {
    console.error(err);
    toast("This browser didn't allow copying. Use Download instead.");
  }
});

async function toPng(url: string): Promise<Blob> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  context2d(canvas).drawImage(image, 0, 0);
  const png = await toBlob(canvas, 'image/png');
  if (!png) {
    throw new Error('Could not make a PNG');
  }
  return png;
}

$('#saveTemplate').addEventListener('click', () => session?.onTemplate());
