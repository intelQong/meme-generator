import type { DrawLayer, Pen, Stroke } from './model.ts';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Centre and size of everything drawn, including the thickness of the lines. */
export function strokeBounds(strokes: Stroke[]): Box {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { points, size, pen } of strokes) {
    // Arrowheads and glow reach further out than the line itself.
    const pad = pen === 'arrow' ? size * 2.2 : pen === 'neon' ? size * 1.5 : size / 2;
    for (let i = 0; i < points.length; i += 2) {
      left = Math.min(left, points[i]! - pad);
      right = Math.max(right, points[i]! + pad);
      top = Math.min(top, points[i + 1]! - pad);
      bottom = Math.max(bottom, points[i + 1]! + pad);
    }
  }
  return { x: (left + right) / 2, y: (top + bottom) / 2, w: right - left, h: bottom - top };
}

/** Refit the layer around its lines. Only valid while it hasn't been moved, see `isUntouched`. */
export function fitDrawing(layer: DrawLayer): void {
  const { x, y, w, h } = strokeBounds(layer.strokes);
  Object.assign(layer, { x, y, w, h, origin: { x, y, w } });
}

export const isUntouched = ({ x, y, w, rotate, origin }: DrawLayer): boolean =>
  x === origin.x && y === origin.y && w === origin.w && rotate === 0;

/** Document position → the coordinates the lines were drawn in. */
export function toDrawing(layer: DrawLayer, px: number, py: number): { x: number; y: number; scale: number } {
  const scale = layer.w / layer.origin.w;
  const angle = (-layer.rotate * Math.PI) / 180;
  const [dx, dy] = [px - layer.x, py - layer.y];
  return {
    x: (dx * Math.cos(angle) - dy * Math.sin(angle)) / scale + layer.origin.x,
    y: (dx * Math.sin(angle) + dy * Math.cos(angle)) / scale + layer.origin.y,
    scale
  };
}

function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const [dx, dy] = [bx - ax, by - ay];
  const length = dx * dx + dy * dy;
  const t = length ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/** The points a stroke's visible line passes through. */
function outline({ pen, points }: Stroke): number[] {
  if (pen !== 'oval') {
    return points;
  }
  const [x0, y0, x1, y1] = points as [number, number, number, number];
  return Array.from({ length: 33 }, (_, i) => (i * Math.PI) / 16).flatMap(a => [
    (x0 + x1) / 2 + (Math.cos(a) * (x1 - x0)) / 2,
    (y0 + y1) / 2 + (Math.sin(a) * (y1 - y0)) / 2
  ]);
}

export function touches(stroke: Stroke, x: number, y: number, reach: number): boolean {
  const line = outline(stroke);
  const near = reach + stroke.size / 2;
  if (line.length === 2) {
    return Math.hypot(x - line[0]!, y - line[1]!) <= near;
  }
  for (let i = 0; i + 3 < line.length; i += 2) {
    if (distanceToSegment(x, y, line[i]!, line[i + 1]!, line[i + 2]!, line[i + 3]!) <= near) {
      return true;
    }
  }
  return false;
}

/** Two-point pens are dragged out from start to end instead of following the finger. */
export const isShape = (pen: Pen): boolean => pen === 'arrow' || pen === 'oval';

export function extend(stroke: Stroke, x: number, y: number): void {
  const at = [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
  if (isShape(stroke.pen)) {
    stroke.points.splice(2, 2, ...at);
    return;
  }
  const [lastX, lastY] = stroke.points.slice(-2) as [number, number];
  if (Math.hypot(x - lastX, y - lastY) >= 3) {
    stroke.points.push(...at);
  }
}

export function drawStrokes(ctx: CanvasRenderingContext2D, layer: DrawLayer, pixelScale: number): void {
  const scale = layer.w / layer.origin.w;
  ctx.scale(scale, scale);
  ctx.translate(-layer.origin.x, -layer.origin.y);
  for (const stroke of layer.strokes) {
    drawStroke(ctx, stroke, pixelScale * scale);
  }
}

function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke, pixelScale: number): void {
  const { pen, color, size, points } = stroke;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (pen === 'highlight') {
    ctx.globalAlpha *= 0.45;
  }

  ctx.beginPath();
  if (pen === 'arrow') {
    arrow(ctx, points, size);
  } else if (pen === 'oval') {
    const [x0, y0, x1, y1] = points as [number, number, number, number];
    ctx.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Curves through the midpoints turn a shaky finger into a smooth line.
    ctx.moveTo(points[0]!, points[1]!);
    for (let i = 2; i + 3 < points.length; i += 2) {
      const [x, y, nextX, nextY] = points.slice(i, i + 4) as [number, number, number, number];
      ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
    }
    ctx.lineTo(points.at(-2)!, points.at(-1)!);
    if (pen === 'neon') {
      ctx.shadowColor = color;
      ctx.shadowBlur = size * 1.6 * pixelScale;
      ctx.stroke();
      ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = size * 0.45;
    }
    ctx.stroke();
  }
  ctx.restore();
}

function arrow(ctx: CanvasRenderingContext2D, points: number[], size: number): void {
  const [x0, y0, x1, y1] = points as [number, number, number, number];
  const length = Math.hypot(x1 - x0, y1 - y0);
  const angle = Math.atan2(y1 - y0, x1 - x0);
  const head = Math.min(size * 3.4, length);
  ctx.moveTo(x0, y0);
  // Stop inside the head so the round line end doesn't poke out of the tip.
  ctx.lineTo(x1 - Math.cos(angle) * head * 0.7, y1 - Math.sin(angle) * head * 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(angle - 0.5) * head, y1 - Math.sin(angle - 0.5) * head);
  ctx.lineTo(x1 - Math.cos(angle + 0.5) * head, y1 - Math.sin(angle + 0.5) * head);
  ctx.closePath();
  ctx.fill();
}
