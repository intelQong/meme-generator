import type { Cell, Layer } from './model.ts';
import { closest } from '../ui.ts';

export interface Point {
  x: number;
  y: number;
}

/** What the touch code needs from the editor. */
export interface GestureHost {
  toDoc(x: number, y: number): Point;
  selected(): Layer | null;
  pick(point: Point): Layer | null;
  select(id: string | null): void;
  /** While drawing, touches make lines instead of moving things. */
  isDrawing(): boolean;
  penDown(point: Point): void;
  penMove(point: Point): void;
  penUp(keep: boolean): void;
  /** The collage picture under a point, which also becomes the selected one. */
  pickCell(point: Point): Cell | null;
  cell(): Cell | null;
  /** Show a different part of the selected collage picture. */
  frameCell(from: Cell, dx: number, dy: number, zoom: number): void;
  tapCell(): void;
  edit(): void;
  snap(layer: Layer): void;
  moved(): void;
  finished(): void;
  remove(): void;
}

type Drag = { mode: 'move' | 'scale' | 'width'; layer: Layer; point: Point };
type Pinch = { mode: 'pinch'; layer: Layer; dist: number; angle: number; mid: Point };
type CellDrag = { mode: 'pan'; cell: Cell; point: Point };
type Drawing = { mode: 'draw' };
type CellPinch = { mode: 'zoom'; cell: Cell; dist: number; mid: Point };

const TAP_SLOP = 6; // px a finger may wander and still count as a tap

/** One finger moves, two fingers resize and turn, handles do the same for a mouse. */
export function bindGestures(stage: HTMLElement, app: GestureHost): void {
  const pointers = new Map<number, Point>();
  let start: Drag | Pinch | CellDrag | CellPinch | Drawing | null = null;
  let travelled = false;
  let tappedSelected = false;

  const snapshot = (layer: Layer): Layer => ({ ...layer });

  const applyScale = (layer: Layer, from: Layer, factor: number) => {
    const k = Math.max(0.05, factor);
    layer.w = Math.max(30, from.w * k);
    if (layer.type === 'text' && from.type === 'text') {
      layer.size = Math.max(14, Math.min(600, from.size * k));
      layer.maxH = from.maxH * k;
    } else if (layer.type !== 'text' && from.type !== 'text') {
      layer.h = Math.max(30, from.h * k);
    }
  };

  const turn = (layer: Layer, degrees: number) => {
    const wrapped = ((((degrees + 180) % 360) + 360) % 360) - 180;
    const square = Math.round(wrapped / 90) * 90;
    // Settle onto straight angles, which are nearly always what's meant.
    layer.rotate = Math.abs(wrapped - square) < 4 ? (square === 180 ? -180 : square) : Math.round(wrapped);
  };

  const beginPinch = () => {
    const layer = app.selected();
    const [a, b] = [...pointers.values()];
    const cell = app.cell();
    if (!layer && cell?.asset && a && b) {
      start = {
        mode: 'zoom',
        cell: { ...cell },
        dist: Math.hypot(b.x - a.x, b.y - a.y) || 1,
        mid: app.toDoc((a.x + b.x) / 2, (a.y + b.y) / 2)
      };
      return;
    }
    if (!layer || layer.locked || !a || !b) {
      start = null;
      return;
    }
    start = {
      mode: 'pinch',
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
    const handle = closest(evt, '[data-handle]')?.dataset.handle;
    if (handle === 'remove') {
      return;
    }
    stage.setPointerCapture(evt.pointerId);
    pointers.set(evt.pointerId, { x: evt.clientX, y: evt.clientY });

    if (app.isDrawing()) {
      if (pointers.size === 2) {
        // A second finger means it wasn't meant as a line.
        app.penUp(false);
        start = null;
        return;
      }
      travelled = true;
      tappedSelected = false;
      start = { mode: 'draw' };
      app.penDown(app.toDoc(evt.clientX, evt.clientY));
      return;
    }

    if (pointers.size === 2) {
      travelled = true;
      beginPinch();
      return;
    }

    travelled = false;
    tappedSelected = false;
    const point = app.toDoc(evt.clientX, evt.clientY);

    const current = app.selected();
    if ((handle === 'scale' || handle === 'width') && current) {
      start = { mode: handle, layer: snapshot(current), point };
      return;
    }

    const hit = app.pick(point);
    tappedSelected = !!hit && hit.id === current?.id;
    if (hit) {
      app.select(hit.id);
      start = { mode: 'move', layer: snapshot(hit), point };
      return;
    }
    const before = app.cell();
    const cell = app.pickCell(point);
    tappedSelected = !!cell && (cell === before || !cell.asset);
    if (cell) {
      start = cell.asset ? { mode: 'pan', cell: { ...cell }, point } : null;
      return;
    }
    app.select(null);
    start = null;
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

    if (start?.mode === 'draw') {
      // Fast fingers move further than one event reports; the browser keeps the steps in between.
      const steps = evt.getCoalescedEvents?.() ?? [];
      (steps.length ? steps : [evt]).forEach(step => app.penMove(app.toDoc(step.clientX, step.clientY)));
      return;
    }
    if (start?.mode === 'pan') {
      const to = app.toDoc(evt.clientX, evt.clientY);
      app.frameCell(start.cell, to.x - start.point.x, to.y - start.point.y, 1);
      app.moved();
      return;
    }
    if (start?.mode === 'zoom') {
      const [a, b] = [...pointers.values()];
      if (a && b) {
        const mid = app.toDoc((a.x + b.x) / 2, (a.y + b.y) / 2);
        const zoom = Math.hypot(b.x - a.x, b.y - a.y) / start.dist;
        app.frameCell(start.cell, mid.x - start.mid.x, mid.y - start.mid.y, zoom);
        app.moved();
      }
      return;
    }

    const layer = app.selected();
    if (!start || !layer) {
      return;
    }
    const from = start.layer;
    const point = app.toDoc(evt.clientX, evt.clientY);

    if (start.mode === 'move') {
      layer.x = from.x + point.x - start.point.x;
      layer.y = from.y + point.y - start.point.y;
      app.snap(layer);
    } else if (start.mode === 'scale') {
      const was = { x: start.point.x - from.x, y: start.point.y - from.y };
      const now = { x: point.x - from.x, y: point.y - from.y };
      applyScale(layer, from, Math.hypot(now.x, now.y) / (Math.hypot(was.x, was.y) || 1));
      turn(layer, from.rotate + ((Math.atan2(now.y, now.x) - Math.atan2(was.y, was.x)) * 180) / Math.PI);
    } else if (start.mode === 'width') {
      const angle = (from.rotate * Math.PI) / 180;
      const along = (point.x - start.point.x) * Math.cos(angle) + (point.y - start.point.y) * Math.sin(angle);
      layer.w = Math.max(60, from.w + along * 2);
    } else if (start.mode === 'pinch') {
      const [a, b] = [...pointers.values()];
      if (!a || !b) {
        return;
      }
      const mid = app.toDoc((a.x + b.x) / 2, (a.y + b.y) / 2);
      applyScale(layer, from, Math.hypot(b.x - a.x, b.y - a.y) / start.dist);
      turn(layer, from.rotate + ((Math.atan2(b.y - a.y, b.x - a.x) - start.angle) * 180) / Math.PI);
      layer.x = from.x + mid.x - start.mid.x;
      layer.y = from.y + mid.y - start.mid.y;
    }
    app.moved();
  });

  const end = (evt: PointerEvent) => {
    if (!pointers.delete(evt.pointerId)) {
      return;
    }
    if (pointers.size) {
      // Lifting one finger of two shouldn't make the layer jump to the other.
      start = null;
      return;
    }
    if (start?.mode === 'draw') {
      app.penUp(true);
    } else if (travelled && !app.isDrawing()) {
      app.finished();
    }
    start = null;
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  // iPhones only open the keyboard from a real tap event, so focus here and not on pointerup.
  stage.addEventListener('click', evt => {
    if (closest(evt, '[data-handle="remove"]')) {
      app.remove();
      return;
    }
    const layer = app.selected();
    if (!travelled && !layer && tappedSelected && app.cell()) {
      app.tapCell();
    }
    if (!travelled && layer?.type === 'text' && !layer.sticker && (tappedSelected || !layer.text)) {
      app.edit();
    }
  });

  // Safari's own page zoom ignores touch-action in some cases.
  stage.addEventListener('gesturestart', evt => evt.preventDefault());
}
