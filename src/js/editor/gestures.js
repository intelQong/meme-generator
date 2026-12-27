const TAP_SLOP = 6; // px a finger may wander and still count as a tap

/** One finger moves, two fingers resize and turn, handles do the same for a mouse. */
export function bindGestures(stage, box, app) {
  const pointers = new Map();
  let mode = null;
  let start = null;
  let travelled = false;
  let tappedSelected = false;

  const snapshot = layer => ({ ...layer });

  const applyScale = (layer, from, factor) => {
    const k = Math.max(0.05, factor);
    layer.w = Math.max(30, from.w * k);
    if (layer.type === 'text') {
      layer.size = Math.max(14, Math.min(600, from.size * k));
      layer.maxH = from.maxH * k;
    } else {
      layer.h = Math.max(30, from.h * k);
    }
  };

  const turn = (layer, degrees) => {
    const wrapped = ((((degrees + 180) % 360) + 360) % 360) - 180;
    const square = Math.round(wrapped / 90) * 90;
    // Settle onto straight angles, which are nearly always what's meant.
    layer.rotate = Math.abs(wrapped - square) < 4 ? (square === 180 ? -180 : square) : Math.round(wrapped);
  };

  const beginPinch = () => {
    const layer = app.selected();
    if (!layer || layer.locked) {
      mode = null;
      return;
    }
    const [a, b] = [...pointers.values()];
    mode = 'pinch';
    start = {
      layer: snapshot(layer),
      dist: Math.hypot(b.x - a.x, b.y - a.y) || 1,
      angle: Math.atan2(b.y - a.y, b.x - a.x),
      mid: app.toDoc((a.x + b.x) / 2, (a.y + b.y) / 2)
    };
  };

  stage.addEventListener('pointerdown', evt => {
    if (evt.button > 0 || pointers.size >= 2) {
      return;
    }
    const handle = evt.target.closest?.('[data-handle]')?.dataset.handle;
    if (handle === 'remove') {
      return;
    }
    stage.setPointerCapture(evt.pointerId);
    pointers.set(evt.pointerId, { x: evt.clientX, y: evt.clientY });

    if (pointers.size === 2) {
      travelled = true;
      beginPinch();
      return;
    }

    travelled = false;
    tappedSelected = false;
    const point = app.toDoc(evt.clientX, evt.clientY);

    if (handle) {
      mode = handle;
      start = { layer: snapshot(app.selected()), point };
      return;
    }

    const hit = app.pick(point);
    tappedSelected = !!hit && hit.id === app.selected()?.id;
    app.select(hit?.id ?? null);
    mode = hit ? 'move' : null;
    start = hit && { layer: snapshot(hit), point };
  });

  stage.addEventListener('pointermove', evt => {
    const pointer = pointers.get(evt.pointerId);
    if (!pointer) {
      return;
    }
    if (!travelled && Math.hypot(evt.clientX - pointer.x, evt.clientY - pointer.y) < TAP_SLOP) {
      return;
    }
    travelled = true;
    pointer.x = evt.clientX;
    pointer.y = evt.clientY;

    const layer = app.selected();
    if (!mode || !layer) {
      return;
    }
    const from = start.layer;
    const point = app.toDoc(evt.clientX, evt.clientY);

    if (mode === 'move') {
      layer.x = from.x + point.x - start.point.x;
      layer.y = from.y + point.y - start.point.y;
      app.snap(layer);
    } else if (mode === 'scale') {
      const was = { x: start.point.x - from.x, y: start.point.y - from.y };
      const now = { x: point.x - from.x, y: point.y - from.y };
      applyScale(layer, from, Math.hypot(now.x, now.y) / (Math.hypot(was.x, was.y) || 1));
      turn(layer, from.rotate + ((Math.atan2(now.y, now.x) - Math.atan2(was.y, was.x)) * 180) / Math.PI);
    } else if (mode === 'width') {
      const angle = (from.rotate * Math.PI) / 180;
      const along = (point.x - start.point.x) * Math.cos(angle) + (point.y - start.point.y) * Math.sin(angle);
      layer.w = Math.max(60, from.w + along * 2);
    } else if (mode === 'pinch' && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const mid = app.toDoc((a.x + b.x) / 2, (a.y + b.y) / 2);
      applyScale(layer, from, Math.hypot(b.x - a.x, b.y - a.y) / start.dist);
      turn(layer, from.rotate + ((Math.atan2(b.y - a.y, b.x - a.x) - start.angle) * 180) / Math.PI);
      layer.x = from.x + mid.x - start.mid.x;
      layer.y = from.y + mid.y - start.mid.y;
    }
    app.moved();
  });

  const end = evt => {
    if (!pointers.delete(evt.pointerId)) {
      return;
    }
    if (pointers.size) {
      // Lifting one finger of two shouldn't make the layer jump to the other.
      mode = null;
      return;
    }
    if (travelled) {
      app.finished();
    }
    mode = null;
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  // iPhones only open the keyboard from a real tap event, so focus here and not on pointerup.
  stage.addEventListener('click', evt => {
    if (evt.target.closest?.('[data-handle="remove"]')) {
      app.remove();
      return;
    }
    const layer = app.selected();
    if (!travelled && layer?.type === 'text' && !layer.sticker && (tappedSelected || !layer.text)) {
      app.edit();
    }
  });

  // Safari's own page zoom ignores touch-action in some cases.
  stage.addEventListener('gesturestart', evt => evt.preventDefault());
}
