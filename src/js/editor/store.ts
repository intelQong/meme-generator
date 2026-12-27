import { uid } from '../utils/uid.ts';
import { context2d, toBlob } from '../ui.ts';
import { addFont } from './fonts.ts';
import { collageAssets } from './collage.ts';
import type { Doc, Meme } from './model.ts';

export interface SavedMeme extends Meme {
  thumb: string;
  updated: number;
  /** Opens as a fresh copy instead of continuing. */
  template?: boolean;
}

interface StoredAsset {
  type: string;
  data: ArrayBuffer;
}

type StoreName = 'memes' | 'assets' | 'fonts';

export const COLLAGE_SIDE = 2048; // Nine full-size photos at once would run a phone out of memory.
const MAX_SIDE = 4096; // iPhones refuse canvases above roughly 16 megapixels.

let opening: Promise<IDBDatabase> | null = null;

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

async function run<T>(
  stores: StoreName | StoreName[],
  mode: IDBTransactionMode,
  work: (tx: IDBTransaction) => IDBRequest<T> | void
): Promise<T | undefined> {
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
const images = new Map<string, HTMLImageElement>();
const blobs = new Map<string, Blob>();

export const getAsset = (id: string) => images.get(id);

async function decode(blob: Blob) {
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

export async function addAsset(blob: Blob, maxSide = MAX_SIDE) {
  let image = await decode(blob);
  const longest = Math.max(image.naturalWidth, image.naturalHeight);
  if (!longest) {
    throw new Error('Picture has no size');
  }
  if (longest > maxSide) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round((image.naturalWidth * maxSide) / longest);
    canvas.height = Math.round((image.naturalHeight * maxSide) / longest);
    context2d(canvas).drawImage(image, 0, 0, canvas.width, canvas.height);
    const smaller = await toBlob(canvas, blob.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.92);
    if (!smaller) {
      throw new Error('Not enough memory to resize the picture');
    }
    blob = smaller;
    image = await decode(blob);
  }
  const id = uid('asset', Date.now().toString(36));
  images.set(id, image);
  blobs.set(id, blob);
  return { id, ratio: image.naturalHeight / image.naturalWidth };
}

export const assetIds = (doc: Doc): string[] =>
  [doc.photo.asset, ...collageAssets(doc), ...doc.layers.map(l => (l.type === 'image' ? l.asset : null))].filter(
    id => id !== null
  );

export async function saveMeme(record: SavedMeme): Promise<void> {
  const fresh = assetIds(record.doc).flatMap(id => {
    const blob = blobs.get(id);
    return blob ? [{ id, blob }] : [];
  });
  // Safari can refuse to store Blobs (always, in private windows), but takes raw bytes.
  const bytes = await Promise.all(
    fresh.map(async ({ id, blob }) => ({
      id,
      asset: { type: blob.type, data: await blob.arrayBuffer() } as StoredAsset
    }))
  );
  await run(['memes', 'assets'], 'readwrite', tx => {
    for (const { id, asset } of bytes) {
      tx.objectStore('assets').put(asset, id);
    }
    tx.objectStore('memes').put(record);
  });
  // Safely stored now, so no need to write the same bytes on every autosave.
  fresh.forEach(({ id }) => blobs.delete(id));
}

export async function listMemes(): Promise<SavedMeme[]> {
  const all = await run<SavedMeme[]>('memes', 'readonly', tx => tx.objectStore('memes').getAll());
  return (all ?? []).sort((a, b) => b.updated - a.updated);
}

export async function openMeme(id: string): Promise<SavedMeme> {
  const record = await run<SavedMeme | undefined>('memes', 'readonly', tx => tx.objectStore('memes').get(id));
  if (!record) {
    throw new Error(`No saved meme ${id}`);
  }
  await Promise.all(
    assetIds(record.doc)
      .filter(asset => !images.has(asset))
      .map(async asset => {
        const stored = await run<StoredAsset | undefined>('assets', 'readonly', tx =>
          tx.objectStore('assets').get(asset)
        );
        if (!stored) {
          throw new Error(`Missing picture ${asset}`);
        }
        images.set(asset, await decode(new Blob([stored.data], { type: stored.type })));
      })
  );
  return record;
}

export async function deleteMeme(id: string): Promise<void> {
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
export const userFonts: string[] = [];

export async function restoreFonts() {
  const [names, files] = await Promise.all([
    run('fonts', 'readonly', tx => tx.objectStore('fonts').getAllKeys() as IDBRequest<string[]>),
    run<ArrayBuffer[]>('fonts', 'readonly', tx => tx.objectStore('fonts').getAll())
  ]);
  await Promise.allSettled(
    (names ?? []).map(async (name, i) => {
      const file = files?.[i];
      if (!file) {
        return;
      }
      await addFont(name, file);
      userFonts.push(name);
    })
  );
}

export async function uploadFont(file: File): Promise<string> {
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
