import { $, esc, icon, imageFrom, pickFile, toast } from './ui.js';
import { storage } from './utils/storage.js';
import { uid } from './utils/uid.js';
import { addAsset, deleteMeme, listMemes, openMeme, restoreFonts } from './editor/store.js';
import { fetchOnline, merge, search } from './editor/templates.js';
import { applyLayout } from './editor/layouts.js';
import { addImageLayer, closeEditor, isEditing, openEditor } from './editor/editor.js';

let templates = merge([]);
let filter = 'all';
let mine = [];

const favorites = new Set(storage.get('favorites') ?? []);
const recent = storage.get('recent') ?? [];

/* ---------- Starting a meme ---------- */

function newDoc({ ratio, asset = null, boxes = null, layout = 'classic', bg }) {
  const doc = {
    v: 1,
    ratio,
    boxes,
    aspect: null,
    pad: '#ffffff',
    mark: '',
    layers: [],
    photo: { asset, x: 0, y: 0, w: 1000, h: 1000 * ratio }
  };
  applyLayout(doc, layout);
  if (bg) {
    doc.bg = bg;
  }
  return doc;
}

function edit(doc, name, id = uid('meme', Date.now().toString(36))) {
  $('#home').hidden = true;
  $('#editor').hidden = false;
  if (location.hash !== '#edit') {
    history.pushState(null, '', '#edit');
  }
  openEditor({ id, doc, name });
}

async function startFromBlob(blob, { name = 'My meme', boxes, texts } = {}) {
  let asset;
  try {
    asset = await addAsset(blob);
  } catch (err) {
    console.error(err);
    toast("That file couldn't be opened as a picture. Try a JPG, PNG or WebP.");
    return;
  }
  const doc = newDoc({ ratio: asset.ratio, asset: asset.id, boxes });
  texts?.forEach((text, i) => doc.layers[i] && (doc.layers[i].text = text));
  edit(doc, name);
}

async function startFromTemplate(template, texts) {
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

async function startFromSaved(id) {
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

const tile = t => `
  <li class="tile">
    <button class="tile-open" data-template="${esc(t.id)}">
      <img src="${esc(t.url)}" alt="" loading="lazy" decoding="async" ${t.id.startsWith('online') ? 'crossorigin="anonymous"' : ''}>
      <span>${esc(t.name)}</span>
    </button>
    <button class="tile-fav" data-fav="${esc(t.id)}" aria-pressed="${favorites.has(t.id)}" aria-label="Favorite ${esc(t.name)}">${icon('heart')}</button>
  </li>`;

function renderTemplates() {
  const query = $('#search').value;
  let list = templates;
  if (filter === 'favorites') {
    list = list.filter(t => favorites.has(t.id));
  } else if (filter === 'recent') {
    list = recent.map(id => templates.find(t => t.id === id)).filter(Boolean);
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
  const fresh = templates.filter(t => t.isNew).sort((a, b) => a.isNew - b.isNew);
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

async function removeMine(id) {
  // Hide first, delete for real only once the chance to undo has passed.
  const li = $(`[data-mine="${CSS.escape(id)}"]`).closest('li');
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

const starters = {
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
  blank() {
    edit(newDoc({ ratio: 1, bg: '#ffd60a' }), 'Blank meme');
  },
  link() {
    $('#linkDialog').showModal();
  },
  hero() {
    startFromTemplate(
      templates.find(t => t.id === 'x-x-everywhere'),
      ['Memes', 'Memes everywhere']
    );
  }
};

$('#home').addEventListener('click', evt => {
  const button = evt.target.closest('button');
  if (!button) {
    return;
  }
  const { template, fav, mine: mineId, delete: deleteId, filter: chip, start } = button.dataset;

  if (template) {
    startFromTemplate(templates.find(t => t.id === template));
  } else if (fav) {
    favorites[favorites.has(fav) ? 'delete' : 'add'](fav);
    storage.set('favorites', [...favorites]);
    document
      .querySelectorAll(`[data-fav="${CSS.escape(fav)}"]`)
      .forEach(b => b.setAttribute('aria-pressed', favorites.has(fav)));
    if (filter === 'favorites') {
      renderTemplates();
    }
  } else if (mineId) {
    startFromSaved(mineId);
  } else if (deleteId) {
    removeMine(deleteId);
  } else if (chip) {
    filter = chip;
    document.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b === button));
    renderTemplates();
  } else if (start) {
    starters[start]();
  }
});

/* ---------- Picture from a link ---------- */

$('#linkForm').addEventListener('submit', async evt => {
  evt.preventDefault();
  const url = $('#linkInput').value.trim();
  const error = $('#linkError');
  error.hidden = true;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    if (!res.ok || !blob.type.startsWith('image/')) {
      throw new Error('Not a picture');
    }
    $('#linkDialog').close();
    $('#linkForm').reset();
    startFromBlob(blob);
  } catch {
    error.textContent =
      "That site doesn't let other apps load its pictures, or the link isn't a picture. Save it to your device, then choose Your photo.";
    error.hidden = false;
  }
});

/* ---------- Webcam (computers) ---------- */

async function openCamera() {
  const dialog = $('#cameraDialog');
  const video = $('#cameraVideo');
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 } } });
    dialog.showModal();
    await video.play();
  } catch (err) {
    console.error(err);
    toast('No camera available. Check that one is connected and allowed for this site.');
  }
}

$('#cameraDialog').addEventListener('close', () => {
  $('#cameraVideo')
    .srcObject?.getTracks()
    .forEach(track => track.stop());
  $('#cameraVideo').srcObject = null;
});

$('#cameraShoot').addEventListener('click', () => {
  const video = $('#cameraVideo');
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  canvas.toBlob(
    blob => {
      $('#cameraDialog').close();
      startFromBlob(blob);
    },
    'image/jpeg',
    0.92
  );
});

document.addEventListener('click', evt => {
  if (evt.target.closest('[data-close]')) {
    evt.target.closest('dialog').close();
  }
});

/* ---------- Drop and paste ---------- */

const receive = file => (isEditing() ? addImageLayer(file) : startFromBlob(file));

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
$('#search').addEventListener('input', renderTemplates);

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
