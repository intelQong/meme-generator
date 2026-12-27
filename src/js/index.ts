import { $, closest, context2d, esc, icon, imageFrom, pickFile, pickFiles, toast, toBlob } from './ui.ts';
import { storage } from './utils/storage.ts';
import { uid } from './utils/uid.ts';
import { addAsset, deleteMeme, listMemes, openMeme, restoreFonts } from './editor/store.ts';
import { fetchOnline, merge, search } from './editor/templates.ts';
import type { SavedMeme } from './editor/store.ts';
import type { Template } from './editor/templates-data.ts';
import type { Doc, TextArea } from './editor/model.ts';
import { applyLayout } from './editor/layouts.ts';
import { addImageLayer, closeEditor, isEditing, makeCollage, openEditor, readPictures } from './editor/editor.ts';

let templates = merge([]);
let filter = 'all';
let mine: SavedMeme[] = [];

const searchInput = $<HTMLInputElement>('#search');

const favorites = new Set(storage.get<string[]>('favorites') ?? []);
const recent = storage.get<string[]>('recent') ?? [];

/* ---------- Starting a meme ---------- */

interface NewDoc {
  ratio: number;
  asset?: string;
  boxes?: TextArea[];
  bg?: string;
}

function newDoc({ ratio, asset, boxes, bg }: NewDoc): Doc {
  const doc: Doc = {
    v: 1,
    layout: 'classic',
    h: 1000 * ratio,
    bg: '#ffffff',
    bar: null,
    ratio,
    boxes: boxes ?? null,
    aspect: null,
    pad: '#ffffff',
    mark: '',
    layers: [],
    photo: { asset: asset ?? null, x: 0, y: 0, w: 1000, h: 1000 * ratio }
  };
  applyLayout(doc, doc.layout);
  if (bg) {
    doc.bg = bg;
  }
  return doc;
}

function edit(doc: Doc, name: string, id = uid('meme', Date.now().toString(36))) {
  $('#home').hidden = true;
  $('#editor').hidden = false;
  if (location.hash !== '#edit') {
    history.pushState(null, '', '#edit');
  }
  openEditor({ id, doc, name });
}

interface StartOptions {
  name?: string;
  boxes?: TextArea[];
  texts?: string[];
}

async function startFromBlob(blob: Blob, { name = 'My meme', boxes, texts }: StartOptions = {}) {
  let asset;
  try {
    asset = await addAsset(blob);
  } catch (err) {
    console.error(err);
    toast("That file couldn't be opened as a picture. Try a JPG, PNG or WebP.");
    return;
  }
  const doc = newDoc({ ratio: asset.ratio, asset: asset.id, boxes });
  texts?.forEach((text, i) => {
    const layer = doc.layers[i];
    if (layer?.type === 'text') {
      layer.text = text;
    }
  });
  edit(doc, name);
}

async function startFromTemplate(template: Template | undefined, texts?: string[]) {
  if (!template) {
    return;
  }
  document.body.classList.add('busy');
  try {
    const res = await fetch(template.url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    await startFromBlob(await res.blob(), { name: template.name, boxes: template.boxes, texts });
    recent.splice(0, recent.length, ...[template.id, ...recent.filter(id => id !== template.id)].slice(0, 24));
    storage.set('recent', recent);
  } catch (err) {
    console.error(err);
    toast(
      navigator.onLine
        ? "That template didn't load. Try again."
        : "You're offline, and this template hasn't been used before."
    );
  } finally {
    document.body.classList.remove('busy');
  }
}

async function startFromSaved(id: string) {
  try {
    const record = await openMeme(id);
    // Opening a saved template starts a fresh copy; opening a meme continues it.
    edit(structuredClone(record.doc), record.name, record.template ? undefined : record.id);
  } catch (err) {
    console.error(err);
    toast("That meme couldn't be opened.");
  }
}

/* ---------- Home ---------- */

const tile = (t: Template) => `
  <li class="tile">
    <button class="tile-open" data-template="${esc(t.id)}">
      <img src="${esc(t.url)}" alt="" loading="lazy" decoding="async" ${t.id.startsWith('online') ? 'crossorigin="anonymous"' : ''}>
      <span>${esc(t.name)}</span>
    </button>
    <button class="tile-fav" data-fav="${esc(t.id)}" aria-pressed="${favorites.has(t.id)}" aria-label="Favorite ${esc(t.name)}">${icon('heart')}</button>
  </li>`;

function renderTemplates() {
  const query = searchInput.value;
  let list = templates;
  if (filter === 'favorites') {
    list = list.filter(t => favorites.has(t.id));
  } else if (filter === 'recent') {
    list = recent.flatMap(id => templates.find(t => t.id === id) ?? []);
  }
  list = search(list, query);
  $('#templates').innerHTML = list.map(tile).join('');
  $('#noTemplates').hidden = list.length > 0;
  $('#noTemplates').textContent = query
    ? 'Nothing matches that. Try describing the picture differently, or start from your own photo.'
    : filter === 'favorites'
      ? 'Tap the heart on a template to keep it here.'
      : 'Templates you use will show up here.';
  const browsing = !query && filter === 'all';
  $('#newSection').hidden = !browsing;
  $('#mineSection').hidden = !browsing || !mine.length;
}

function renderNew() {
  const fresh = templates.filter(t => t.isNew).sort((a, b) => (a.isNew ?? 0) - (b.isNew ?? 0));
  $('#newTemplates').innerHTML = fresh.map(tile).join('');
}

async function renderMine() {
  try {
    mine = await listMemes();
  } catch (err) {
    console.error(err);
    mine = [];
  }
  $('#mineSection').hidden = !mine.length;
  $('#mine').innerHTML = mine
    .map(
      m => `
      <li class="tile">
        <button class="tile-open" data-mine="${esc(m.id)}">
          <img src="${esc(m.thumb)}" alt="">
          <span>${m.template ? 'Template: ' : ''}${esc(m.name)}</span>
        </button>
        <button class="tile-fav" data-delete="${esc(m.id)}" aria-label="Delete ${esc(m.name)}">${icon('trash')}</button>
      </li>`
    )
    .join('');
}

function removeMine(id: string) {
  // Hide first, delete for real only once the chance to undo has passed.
  const li = $(`[data-mine="${CSS.escape(id)}"]`).closest('li');
  if (!li) {
    return;
  }
  li.hidden = true;
  const pending = setTimeout(async () => {
    await deleteMeme(id).catch(console.error);
    if (!isEditing()) {
      renderMine();
    }
  }, 6000);
  toast('Deleted.', {
    label: 'Undo',
    run: () => {
      clearTimeout(pending);
      li.hidden = false;
    }
  });
}

const starters: Record<string, () => void> = {
  async photo() {
    const file = await pickFile('image/*');
    if (file) {
      startFromBlob(file);
    }
  },
  async camera() {
    // Phones have a better camera app than anything a web page can draw.
    if (matchMedia('(pointer: coarse)').matches) {
      const file = await pickFile('image/*', 'environment');
      if (file) {
        startFromBlob(file);
      }
    } else {
      openCamera();
    }
  },
  async collage() {
    const files = await pickFiles('image/*', { multiple: true });
    if (!files.length) {
      return;
    }
    document.body.classList.add('busy');
    const pictures = await readPictures(files);
    document.body.classList.remove('busy');
    if (pictures.length) {
      const doc = newDoc({ ratio: 1 });
      makeCollage(
        doc,
        pictures.map(p => p.id)
      );
      edit(doc, 'Collage');
    }
  },
  blank() {
    edit(newDoc({ ratio: 1, bg: '#ffd60a' }), 'Blank meme');
  },
  link() {
    $<HTMLDialogElement>('#linkDialog').showModal();
  },
  hero() {
    startFromTemplate(
      templates.find(t => t.id === 'x-x-everywhere'),
      ['Memes', 'Memes everywhere']
    );
  }
};

$('#home').addEventListener('click', evt => {
  const button = closest(evt, 'button');
  if (!button) {
    return;
  }
  const { template, fav, mine: mineId, delete: deleteId, filter: chip, start } = button.dataset;

  if (template) {
    startFromTemplate(templates.find(t => t.id === template));
  } else if (fav) {
    if (!favorites.delete(fav)) {
      favorites.add(fav);
    }
    storage.set('favorites', [...favorites]);
    document
      .querySelectorAll(`[data-fav="${CSS.escape(fav)}"]`)
      .forEach(b => b.setAttribute('aria-pressed', String(favorites.has(fav))));
    if (filter === 'favorites') {
      renderTemplates();
    }
  } else if (mineId) {
    startFromSaved(mineId);
  } else if (deleteId) {
    removeMine(deleteId);
  } else if (chip) {
    filter = chip;
    document.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    renderTemplates();
  } else if (start) {
    starters[start]?.();
  }
});

/* ---------- Picture from a link ---------- */

$('#linkForm').addEventListener('submit', async evt => {
  evt.preventDefault();
  const url = $<HTMLInputElement>('#linkInput').value.trim();
  const error = $('#linkError');
  error.hidden = true;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    if (!res.ok || !blob.type.startsWith('image/')) {
      throw new Error('Not a picture');
    }
    $<HTMLDialogElement>('#linkDialog').close();
    $<HTMLFormElement>('#linkForm').reset();
    startFromBlob(blob);
  } catch {
    error.textContent =
      "That site doesn't let other apps load its pictures, or the link isn't a picture. Save it to your device, then choose Your photo.";
    error.hidden = false;
  }
});

/* ---------- Webcam (computers) ---------- */

const cameraDialog = $<HTMLDialogElement>('#cameraDialog');
const cameraVideo = $<HTMLVideoElement>('#cameraVideo');

async function openCamera() {
  try {
    cameraVideo.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 } } });
    cameraDialog.showModal();
    await cameraVideo.play();
  } catch (err) {
    console.error(err);
    toast('No camera available. Check that one is connected and allowed for this site.');
  }
}

cameraDialog.addEventListener('close', () => {
  if (cameraVideo.srcObject instanceof MediaStream) {
    cameraVideo.srcObject.getTracks().forEach(track => track.stop());
  }
  cameraVideo.srcObject = null;
});

$('#cameraShoot').addEventListener('click', async () => {
  const canvas = document.createElement('canvas');
  canvas.width = cameraVideo.videoWidth;
  canvas.height = cameraVideo.videoHeight;
  context2d(canvas).drawImage(cameraVideo, 0, 0);
  const photo = await toBlob(canvas, 'image/jpeg', 0.92);
  cameraDialog.close();
  if (photo) {
    startFromBlob(photo);
  } else {
    toast("The photo didn't come through. Try again.");
  }
});

document.addEventListener('click', evt => {
  if (closest(evt, '[data-close]')) {
    closest<HTMLDialogElement>(evt, 'dialog')?.close();
  }
});

/* ---------- Drop and paste ---------- */

const receive = (file: File) => (isEditing() ? addImageLayer(file) : startFromBlob(file));

document.addEventListener('dragover', evt => evt.preventDefault());
document.addEventListener('drop', evt => {
  evt.preventDefault();
  const file = imageFrom(evt.dataTransfer);
  if (file) {
    receive(file);
  }
});
document.addEventListener('paste', evt => {
  const file = imageFrom(evt.clipboardData);
  if (file) {
    evt.preventDefault();
    receive(file);
  }
});

/* ---------- Navigation ---------- */

async function goHome() {
  await closeEditor();
  $('#editor').hidden = true;
  $('#home').hidden = false;
  await renderMine();
  renderTemplates();
}

window.addEventListener('popstate', () => {
  if (isEditing()) {
    goHome();
  }
});

$('#back').addEventListener('click', () => history.back());
searchInput.addEventListener('input', renderTemplates);

/* ---------- Boot ---------- */

if (location.hash) {
  history.replaceState(null, '', location.pathname + location.search);
}
renderNew();
renderTemplates();
renderMine();
restoreFonts().catch(console.error);
navigator.storage?.persist?.().catch(() => {});
fetchOnline()
  .then(online => {
    templates = merge(online);
    renderTemplates();
  })
  .catch(() => {
    // Offline or blocked: the built-in library is already on screen.
  });
