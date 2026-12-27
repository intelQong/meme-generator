import { $, closest, context2d } from '../ui.ts';
import type { Crop } from './model.ts';
import { dragCrop, fitShape, tidy, WHOLE } from './cropping.ts';

const dialog = $<HTMLDialogElement>('#cropDialog');
const area = $('#cropArea');
const picture = $<HTMLCanvasElement>('#cropPicture');
const box = $('#cropBox');
const shapes = $('#cropShapes');
const size = $('#cropSize');

let image: HTMLImageElement | null = null;
let crop: Crop = WHOLE;
let shapeName = '';
let done: ((crop: Crop | undefined) => void) | null = null;
let drag: { id: number; handle: string; x: number; y: number; from: Crop } | null = null;

/** The chosen shape as width / height in fractions of the picture, or null for any shape. */
function shape(): number | null {
  if (!image || !shapeName) {
    return null;
  }
  return shapeName === 'original' ? 1 : (Number(shapeName) * image.naturalHeight) / image.naturalWidth;
}

function show() {
  if (!image) {
    return;
  }
  Object.assign(box.style, {
    left: `${crop.x * 100}%`,
    top: `${crop.y * 100}%`,
    width: `${crop.w * 100}%`,
    height: `${crop.h * 100}%`
  });
  box.classList.toggle('is-fixed', !!shapeName);
  size.textContent = `${Math.round(crop.w * image.naturalWidth)} × ${Math.round(crop.h * image.naturalHeight)}`;
  shapes
    .querySelectorAll<HTMLElement>('[data-crop-shape]')
    .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cropShape === shapeName)));
  $<HTMLButtonElement>('#cropReset').disabled = !tidy(crop) && !shapeName;
}

function fit() {
  if (!image || !dialog.open) {
    return;
  }
  const { naturalWidth: iw, naturalHeight: ih } = image;
  const scale = Math.min((area.clientWidth - 48) / iw, (area.clientHeight - 48) / ih);
  const w = Math.max(1, iw * scale);
  const h = Math.max(1, ih * scale);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const frame = picture.parentElement!;
  frame.style.width = `${w}px`;
  frame.style.height = `${h}px`;
  picture.width = Math.round(w * dpr);
  picture.height = Math.round(h * dpr);
  context2d(picture).drawImage(image, 0, 0, picture.width, picture.height);
}

export function openCropper(
  source: HTMLImageElement,
  current: Crop | undefined,
  onDone: (crop: Crop | undefined) => void
): void {
  image = source;
  crop = current ?? WHOLE;
  shapeName = '';
  drag = null;
  done = onDone;
  dialog.showModal();
  fit();
  show();
}

export const closeCropper = () => dialog.close();

dialog.addEventListener('close', () => {
  image = null;
  done = null;
});

$('#cropDone').addEventListener('click', () => {
  const finish = done;
  const result = tidy(crop);
  dialog.close();
  finish?.(result);
});

$('#cropReset').addEventListener('click', () => {
  crop = WHOLE;
  shapeName = '';
  show();
});

shapes.addEventListener('click', evt => {
  const name = closest(evt, '[data-crop-shape]')?.dataset.cropShape;
  if (name === undefined) {
    return;
  }
  shapeName = name;
  const fixed = shape();
  if (fixed) {
    crop = fitShape(crop, fixed);
  }
  show();
});

box.addEventListener('pointerdown', evt => {
  if (evt.button > 0 || drag) {
    return;
  }
  box.setPointerCapture(evt.pointerId);
  const handle = closest(evt, '[data-side]')?.dataset.side ?? 'move';
  drag = { id: evt.pointerId, handle, x: evt.clientX, y: evt.clientY, from: crop };
});

box.addEventListener('pointermove', evt => {
  if (drag?.id !== evt.pointerId) {
    return;
  }
  const { width, height } = picture.getBoundingClientRect();
  crop = dragCrop(drag.from, drag.handle, (evt.clientX - drag.x) / width, (evt.clientY - drag.y) / height, shape());
  show();
});

const release = (evt: PointerEvent) => {
  if (drag?.id === evt.pointerId) {
    drag = null;
  }
};
box.addEventListener('pointerup', release);
box.addEventListener('pointercancel', release);

box.addEventListener('keydown', evt => {
  const arrows: Record<string, [number, number]> = {
    ArrowLeft: [-0.02, 0],
    ArrowRight: [0.02, 0],
    ArrowUp: [0, -0.02],
    ArrowDown: [0, 0.02]
  };
  const step = arrows[evt.key];
  if (step) {
    evt.preventDefault();
    const fixed = shape();
    // With a fixed shape one side decides the other, so grow or shrink both together.
    const [dx, dy] = evt.shiftKey && fixed ? [step[0] + step[1], (step[0] + step[1]) / fixed] : step;
    crop = dragCrop(crop, evt.shiftKey ? 'se' : 'move', dx, dy, fixed);
    show();
  }
});

// Safari's own page zoom ignores touch-action in some cases.
area.addEventListener('gesturestart', evt => evt.preventDefault());
new ResizeObserver(fit).observe(area);
