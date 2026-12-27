import { uid } from '../utils/uid.js';
import { addFont } from './fonts.js';

const MAX_SIDE = 4096; // iPhones refuse canvases above roughly 16 megapixels.

let opening = null;

function open() {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('meme-generator', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('memes', { keyPath: 'id' });
      req.result.createObjectStore('assets');
      req.result.createObjectStore('fonts');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      opening = null;
      reject(req.error);
    };
  });
  return opening;
}

async function run(stores, mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    const req = work(tx);
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/* Pictures: decoded in memory, original bytes in the database. */
const images = new Map();
const blobs = new Map();

export const getAsset = id => images.get(id);

async function decode(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    // The decoded image stays usable; keep the URL alive briefly for Safari's lazy decoding.
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}

export async function addAsset(blob) {
  let image = await decode(blob);
  const longest = Math.max(image.naturalWidth, image.naturalHeight);
  if (!longest) {
    throw new Error('Picture has no size');
  }
  if (longest > MAX_SIDE) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round((image.naturalWidth * MAX_SIDE) / longest);
    canvas.height = Math.round((image.naturalHeight * MAX_SIDE) / longest);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    blob = await new Promise(resolve =>
      canvas.toBlob(resolve, blob.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.92)
    );
    image = await decode(blob);
  }
  const id = uid('asset', Date.now().toString(36));
  images.set(id, image);
  blobs.set(id, blob);
  return { id, ratio: image.naturalHeight / image.naturalWidth };
}

export const assetIds = doc => [doc.photo?.asset, ...doc.layers.map(l => l.asset)].filter(Boolean);

export async function saveMeme(record) {
  const fresh = assetIds(record.doc).filter(id => blobs.has(id));
  // Safari can refuse to store Blobs (always, in private windows), but takes raw bytes.
  const bytes = await Promise.all(
    fresh.map(async id => ({ id, type: blobs.get(id).type, data: await blobs.get(id).arrayBuffer() }))
  );
  await run(['memes', 'assets'], 'readwrite', tx => {
    for (const { id, type, data } of bytes) {
      tx.objectStore('assets').put({ type, data }, id);
    }
    tx.objectStore('memes').put(record);
  });
  // Safely stored now, so no need to write the same bytes on every autosave.
  fresh.forEach(id => blobs.delete(id));
}

export async function listMemes() {
  const all = await run('memes', 'readonly', tx => tx.objectStore('memes').getAll());
  return all.sort((a, b) => b.updated - a.updated);
}

export async function openMeme(id) {
  const record = await run('memes', 'readonly', tx => tx.objectStore('memes').get(id));
  await Promise.all(
    assetIds(record.doc)
      .filter(asset => !images.has(asset))
      .map(async asset => {
        const { type, data } = await run('assets', 'readonly', tx => tx.objectStore('assets').get(asset));
        images.set(asset, await decode(new Blob([data], { type })));
      })
  );
  return record;
}

export async function deleteMeme(id) {
  const all = await listMemes();
  const gone = all.find(m => m.id === id);
  const inUse = new Set(all.filter(m => m.id !== id).flatMap(m => assetIds(m.doc)));
  await run(['memes', 'assets'], 'readwrite', tx => {
    tx.objectStore('memes').delete(id);
    for (const asset of gone ? assetIds(gone.doc) : []) {
      if (!inUse.has(asset)) {
        tx.objectStore('assets').delete(asset);
      }
    }
  });
}

/* Fonts the user uploaded. */
export const userFonts = [];

export async function restoreFonts() {
  const [names, files] = await Promise.all([
    run('fonts', 'readonly', tx => tx.objectStore('fonts').getAllKeys()),
    run('fonts', 'readonly', tx => tx.objectStore('fonts').getAll())
  ]);
  await Promise.allSettled(
    names.map(async (name, i) => {
      await addFont(name, files[i]);
      userFonts.push(name);
    })
  );
}

export async function uploadFont(file) {
  const name =
    file.name
      .replace(/\.[^.]+$/, '')
      .replace(/["\\]/g, '')
      .slice(0, 40) || 'My font';
  const bytes = await file.arrayBuffer();
  await addFont(name, bytes);
  if (!userFonts.includes(name)) {
    userFonts.push(name);
  }
  await run('fonts', 'readwrite', tx => tx.objectStore('fonts').put(bytes, name));
  return name;
}
