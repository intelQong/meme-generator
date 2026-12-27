import { $, toast } from '../ui.js';
import { frame } from './model.js';
import { render } from './render.js';
import { getAsset } from './store.js';
import { loadFont } from './fonts.js';

const MAX_PIXELS = 16000000; // iPhone canvas limit is 16,777,216
const MIN_WIDTH = 1080;

/** Full resolution: match the original picture's pixels, never below 1080 wide, never above what a phone can handle. */
export function exportScale(doc, naturalWidth) {
  const { w, h } = frame(doc);
  const native = naturalWidth ? naturalWidth / doc.photo.w : 0;
  return Math.min(Math.max(native, MIN_WIDTH / w), Math.sqrt(MAX_PIXELS / (w * h)), 4096 / Math.max(w, h));
}

let current = null; // { file, url }
let job = 0;
let session = null;

async function prepare() {
  const mine = ++job;
  const { meme } = session;
  const { doc } = meme;
  const type = $('#exportForm').elements.format.value;
  setReady(false);

  await Promise.all(doc.layers.filter(l => l.font).map(l => loadFont(l.font)));
  const { w, h } = frame(doc);
  const scale = exportScale(doc, getAsset(doc.photo.asset)?.naturalWidth);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  render(canvas.getContext('2d'), doc, getAsset, scale);

  const blob = await new Promise(resolve => canvas.toBlob(resolve, type, 0.93));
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
  $('#exportPreview').src = current.url;
  const size = blob.size > 1e6 ? `${(blob.size / 1e6).toFixed(1)} MB` : `${Math.round(blob.size / 1e3)} KB`;
  $('#exportInfo').textContent = `${canvas.width} × ${canvas.height} pixels, ${size}`;
  $('#download').href = current.url;
  $('#download').download = file.name;
  $('#share').hidden = !navigator.canShare?.({ files: [file] });
  $('#copy').hidden = !(window.ClipboardItem && navigator.clipboard?.write);
  setReady(true);
}

function setReady(ready) {
  $('#share').disabled = !ready;
  $('#copy').disabled = !ready;
  $('#download').toggleAttribute('aria-disabled', !ready);
}

export function openExport(meme, handlers) {
  session = { meme, ...handlers };
  $('#exportForm').elements.mark.value = meme.doc.mark ?? '';
  $('#exportDialog').showModal();
  prepare();
}

$('#exportForm').addEventListener('change', prepare);
$('#exportForm').addEventListener('submit', evt => evt.preventDefault());
$('#exportForm').elements.mark.addEventListener('input', evt => {
  session.meme.doc.mark = evt.target.value;
  session.onMark();
});

// The file is ready before the tap: Safari refuses to share if work happens in between.
$('#share').addEventListener('click', async () => {
  try {
    await navigator.share({ files: [current.file] });
  } catch (err) {
    if (err.name !== 'AbortError') {
      console.error(err);
      toast("Sharing didn't work. Use Download instead.");
    }
  }
});

$('#copy').addEventListener('click', async () => {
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

async function toPng(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext('2d').drawImage(image, 0, 0);
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}

$('#saveTemplate').addEventListener('click', () => session.onTemplate());
