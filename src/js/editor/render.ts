import { frame } from './model.ts';
import type { CensorLayer, Crop, Doc, Layer, TextLayer } from './model.ts';
import { characters, layoutText } from './text-layout.ts';
import type { Line, Measurer } from './text-layout.ts';
import { context2d } from '../ui.ts';
import { cellRects, mainAsset, placeInCell } from './collage.ts';
import { drawStrokes } from './drawing.ts';
import { sourceOf, withEffects } from './effects.ts';
import { findProp } from './props.ts';

type GetAsset = (id: string) => HTMLImageElement | undefined;

interface Glyph {
  text: string;
  hot: boolean;
  x: number;
  y: number;
  angle: number;
}

/** One renderer draws both the live preview and the exported file, so they always match. */
export function render(ctx: CanvasRenderingContext2D, doc: Doc, getAsset: GetAsset, scale: number): void {
  const { w, h, ox, oy } = frame(doc);

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = doc.aspect && doc.pad !== 'blur' ? doc.pad : doc.bg;
  ctx.fillRect(0, 0, w, h);

  const main = mainAsset(doc);
  const original = main ? getAsset(main) : undefined;
  const crop = doc.collage ? undefined : doc.photo.crop;
  const photo = original && withEffects(original, doc.effects, doc.photo.w * scale, crop);

  if (doc.aspect && doc.pad === 'blur' && photo) {
    drawBlurred(ctx, photo, crop, w, h);
  }

  ctx.translate(ox, oy);

  if (doc.aspect) {
    ctx.fillStyle = doc.bg;
    ctx.fillRect(0, 0, 1000, doc.h);
  }
  if (doc.collage) {
    drawCollage(ctx, doc, getAsset, scale);
  } else if (photo) {
    ctx.drawImage(photo, ...sourceOf(photo, crop), doc.photo.x, doc.photo.y, doc.photo.w, doc.photo.h);
  }
  for (const layer of doc.layers) {
    if (!layer.hidden) {
      drawLayer(ctx, layer, getAsset, scale);
    }
  }
  if (doc.mark) {
    drawMark(ctx, doc, w - ox, h - oy);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function drawCollage(ctx: CanvasRenderingContext2D, doc: Doc, getAsset: GetAsset, scale: number) {
  const { collage, photo } = doc;
  if (!collage) {
    return;
  }
  ctx.fillStyle = collage.color;
  ctx.fillRect(photo.x, photo.y, photo.w, photo.h);

  cellRects(doc).forEach((rect, i) => {
    const cell = collage.cells[i];
    const image = cell?.asset ? getAsset(cell.asset) : undefined;
    if (!cell || !image) {
      return;
    }
    const at = placeInCell(cell, rect, image.naturalWidth, image.naturalHeight);
    ctx.save();
    ctx.beginPath();
    roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, (collage.radius * Math.min(rect.w, rect.h)) / 2);
    ctx.clip();
    ctx.drawImage(withEffects(image, doc.effects, at.w * scale), at.x, at.y, at.w, at.h);
    ctx.restore();
  });
}

export function layerSize(ctx: Measurer, layer: Layer): { w: number; h: number } {
  return layer.type === 'text' ? { w: layer.w, h: layoutText(ctx, layer).height } : { w: layer.w, h: layer.h };
}

export function hitTest(ctx: Measurer, layer: Layer, px: number, py: number, slack = 0): boolean {
  const size = layerSize(ctx, layer);
  const angle = (-layer.rotate * Math.PI) / 180;
  const dx = px - layer.x;
  const dy = py - layer.y;
  const x = dx * Math.cos(angle) - dy * Math.sin(angle);
  const y = dx * Math.sin(angle) + dy * Math.cos(angle);
  return Math.abs(x) <= size.w / 2 + slack && Math.abs(y) <= size.h / 2 + slack;
}

function drawLayer(ctx: CanvasRenderingContext2D, layer: Layer, getAsset: GetAsset, scale: number) {
  ctx.save();
  ctx.globalAlpha = layer.opacity;
  ctx.translate(layer.x, layer.y);
  ctx.rotate((layer.rotate * Math.PI) / 180);

  if (layer.type === 'text') {
    drawText(ctx, layer, scale);
  } else if (layer.type === 'censor') {
    drawCensor(ctx, layer);
  } else if (layer.type === 'draw') {
    drawStrokes(ctx, layer, scale);
  } else if (layer.type === 'prop') {
    ctx.scale(((layer.flip ? -1 : 1) * layer.w) / 100, layer.w / 100);
    ctx.translate(-50, (-50 * layer.h) / layer.w);
    findProp(layer.prop)?.draw(ctx);
  } else {
    const { w, h } = layer;
    ctx.beginPath();
    roundedRect(ctx, -w / 2, -h / 2, w, h, (layer.radius * Math.min(w, h)) / 2);
    if (layer.type === 'rect') {
      if (layer.fill) {
        ctx.fillStyle = layer.fill;
        ctx.fill();
      }
      if (layer.line) {
        ctx.strokeStyle = layer.line;
        ctx.lineWidth = layer.lineWidth ?? 1;
        ctx.stroke();
      }
    } else {
      const image = getAsset(layer.asset);
      if (image) {
        ctx.clip();
        ctx.scale(layer.flip ? -1 : 1, 1);
        ctx.drawImage(image, ...sourceOf(image, layer.crop), -w / 2, -h / 2, w, h);
      }
    }
  }
  ctx.restore();
}

/** Shadow blur and offset as fractions of the font size. */
const SHADOWS = {
  soft: { blur: 0.18, offset: 0.05 },
  hard: { blur: 0, offset: 0.07 },
  glow: { blur: 0.4, offset: 0 }
};

function drawText(ctx: CanvasRenderingContext2D, layer: TextLayer, scale: number) {
  if (!layer.text && !layer.bubble) {
    return;
  }
  const { size, lines, lineHeight, height, width } = layoutText(ctx, layer);
  if (layer.bubble) {
    drawBubble(ctx, layer, Math.max(width, size * 2.4) + size * 1.1, height + size * 0.8, size);
  }
  const top = -height / 2;
  const left = (line: Line) => {
    if (layer.align === 'left') {
      return -layer.w / 2;
    }
    return layer.align === 'right' ? layer.w / 2 - line.width : -line.width / 2;
  };

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  if (layer.bg && !layer.curve && !layer.bubble) {
    ctx.fillStyle = layer.bg;
    ctx.beginPath();
    lines.forEach((line, i) => {
      if (line.width) {
        const padX = size * 0.22;
        // Overlap neighbouring lines by a hair so no gap shows between them.
        roundedRect(
          ctx,
          left(line) - padX,
          top + i * lineHeight - 1,
          line.width + padX * 2,
          lineHeight + 2,
          size * 0.14
        );
      }
    });
    ctx.fill();
  }

  // Every glyph run with its position; curved text is simply one run per character.
  const glyphs: Glyph[] = [];
  lines.forEach((line, i) => {
    // Optical centre of capital letters inside the line box.
    const baseline = top + i * lineHeight + lineHeight / 2 + size * 0.36;
    if (layer.curve) {
      placeOnCurve(ctx, line, baseline, layer.curve, glyphs);
      return;
    }
    let x = left(line);
    for (const run of line.runs) {
      glyphs.push({ text: run.text, hot: run.hot, x, y: baseline, angle: 0 });
      x += run.width;
    }
  });

  let fill: string | CanvasGradient = layer.fill;
  if (layer.fill2) {
    const blend = ctx.createLinearGradient(0, top, 0, top + height);
    blend.addColorStop(0.1, layer.fill);
    blend.addColorStop(0.9, layer.fill2);
    fill = blend;
  }

  const paint = (draw: (glyph: Glyph, x: number, y: number) => void) => {
    for (const glyph of glyphs) {
      if (glyph.angle) {
        ctx.save();
        ctx.translate(glyph.x, glyph.y);
        ctx.rotate(glyph.angle);
        draw(glyph, 0, 0);
        ctx.restore();
      } else {
        draw(glyph, glyph.x, glyph.y);
      }
    }
  };
  const outlined = layer.strokeWidth > 0;
  const outline = (glyph: Glyph, x: number, y: number) => ctx.strokeText(glyph.text, x, y);
  const body = (glyph: Glyph, x: number, y: number) => {
    ctx.fillStyle = glyph.hot ? layer.accent : fill;
    ctx.fillText(glyph.text, x, y);
  };

  ctx.strokeStyle = layer.stroke;
  ctx.lineWidth = (size * layer.strokeWidth) / 100;

  if (layer.shadow !== 'none') {
    // Canvas shadows ignore the current transform, so scale them by hand.
    const px = size * scale;
    const { blur, offset } = SHADOWS[layer.shadow];
    ctx.shadowColor = layer.shadowColor;
    ctx.shadowBlur = px * blur;
    ctx.shadowOffsetX = layer.shadow === 'hard' ? px * offset : 0;
    ctx.shadowOffsetY = px * offset;
    paint(outlined ? outline : body);
    if (layer.shadow === 'glow') {
      paint(outlined ? outline : body);
    }
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }
  if (outlined) {
    paint(outline);
  }
  paint(body);
}

/** A comic bubble around the text. It follows the words, so typing more makes it bigger. */
function drawBubble(ctx: CanvasRenderingContext2D, layer: TextLayer, w: number, h: number, size: number) {
  if (layer.bubble === 'thought') {
    // Clouds are rounder than boxes, so they need more room for the corners of the text.
    w *= 1.2;
    h *= 1.25;
  }
  const angle = ((layer.tail ?? 120) * Math.PI) / 180;
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  // Distance from the middle to the bubble's edge in the tail's direction.
  const edge = 1 / Math.hypot(ux / (w / 2), uy / (h / 2));
  const reach = edge + size * 1.1;
  const line = Math.max(3, size * 0.09);
  const fill = layer.bg || '#ffffff';

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#111111';
  ctx.fillStyle = fill;

  const body = () => {
    ctx.beginPath();
    if (layer.bubble === 'shout') {
      const spikes = 16;
      for (let i = 0; i < spikes * 2; i++) {
        const a = angle + (i * Math.PI) / spikes;
        const out = i === 0 ? reach / edge : i % 2 ? 1.02 : 1.3;
        const x = Math.cos(a) * (w / 2) * out;
        const y = Math.sin(a) * (h / 2) * out;
        ctx.lineTo(i === 0 ? ux * reach : x, i === 0 ? uy * reach : y);
      }
      ctx.closePath();
    } else if (layer.bubble === 'thought') {
      const puffs = Math.max(8, Math.round((w + h) / (size * 1.15)));
      for (let i = 0; i < puffs; i++) {
        const a = (i * Math.PI * 2) / puffs;
        const [x, y] = [Math.cos(a) * w * 0.44, Math.sin(a) * h * 0.4];
        const r = Math.min(size * 0.75, h * 0.4);
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
    } else {
      roundedRect(ctx, -w / 2, -h / 2, w, h, Math.min(size * 0.8, h / 2));
      const half = Math.min(size * 0.4, w / 6, h / 4);
      const inside = edge * 0.6;
      // Same winding direction as the rounded box; the other way round would punch a hole where they overlap.
      ctx.moveTo(ux * inside + uy * half, uy * inside - ux * half);
      ctx.lineTo(ux * reach, uy * reach);
      ctx.lineTo(ux * inside - uy * half, uy * inside + ux * half);
      ctx.closePath();
    }
  };

  // Outline first, then the fill on top, which hides the lines where the parts overlap.
  body();
  ctx.lineWidth = line * 2;
  ctx.stroke();
  ctx.fill();
  if (layer.bubble === 'thought') {
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.46, h * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    [0.24, 0.14].forEach((r, i) => {
      const at = edge + size * (0.85 + i * 0.5);
      ctx.beginPath();
      ctx.arc(ux * at, uy * at, size * r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fill();
    });
  }
  ctx.restore();
}

function placeOnCurve(ctx: CanvasRenderingContext2D, line: Line, baseline: number, curve: number, glyphs: Glyph[]) {
  if (!line.width) {
    return;
  }
  const sweep = (curve / 100) * Math.PI * 1.5;
  const radius = line.width / sweep;
  let along = -line.width / 2;
  // Lift by half the arc's depth so the curve stays centred in its box.
  baseline -= (radius * (1 - Math.cos(sweep / 2))) / 2;

  for (const run of line.runs) {
    for (const char of characters(run.text)) {
      const width = ctx.measureText(char).width;
      const theta = (along + width / 2) / radius;
      const angle = theta;
      // Middle of the character on the arc, then step back half its width along the tangent.
      const cx = radius * Math.sin(theta);
      const cy = baseline + radius * (1 - Math.cos(theta));
      glyphs.push({
        text: char,
        hot: run.hot,
        x: cx - (width / 2) * Math.cos(angle),
        y: cy - (width / 2) * Math.sin(angle),
        angle: angle || 1e-9
      });
      along += width;
    }
  }
}

/**
 * Where a hiding box hangs over the picture's edge its copy is part see-through, which would let the
 * original show. Fill those parts with the average colour of the rest.
 */
export function makeOpaque(data: Uint8ClampedArray): void {
  const sum = [0, 0, 0];
  let weight = 0;
  for (let p = 0; p < data.length; p += 4) {
    const alpha = data[p + 3]!;
    sum.forEach((_, c) => (sum[c]! += data[p + c]! * alpha));
    weight += alpha;
  }
  for (let p = 0; p < data.length; p += 4) {
    const alpha = data[p + 3]! / 255;
    for (let c = 0; c < 3; c++) {
      data[p + c] = data[p + c]! * alpha + (weight ? sum[c]! / weight : 0) * (1 - alpha);
    }
    data[p + 3] = 255;
  }
}

/** Redraw what's already on the canvas under this box through a tiny copy, so the detail is really gone. */
function drawCensor(ctx: CanvasRenderingContext2D, { w, h, mode, amount }: CensorLayer) {
  if (mode === 'bar') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    return;
  }
  const block = 10 + amount * 0.7;
  const small = document.createElement('canvas');
  small.width = Math.max(2, Math.round(w / block));
  small.height = Math.max(2, Math.round(h / block));
  const sctx = context2d(small);
  const toSmall = new DOMMatrix()
    .scale(small.width / w, small.height / h)
    .translate(w / 2, h / 2)
    .multiply(ctx.getTransform().inverse());
  sctx.setTransform(toSmall);
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(ctx.canvas, 0, 0);
  const copy = sctx.getImageData(0, 0, small.width, small.height);
  makeOpaque(copy.data);
  sctx.putImageData(copy, 0, 0);
  ctx.imageSmoothingEnabled = mode === 'blur';
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, -w / 2, -h / 2, w, h);
}

function drawMark(ctx: CanvasRenderingContext2D, doc: Doc, right: number, bottom: number) {
  ctx.font = '600 22px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeText(doc.mark, right - 16, bottom - 16);
  ctx.fillText(doc.mark, right - 16, bottom - 16);
}

/** Safari can't be relied on for canvas filters: shrink to a few pixels and let smoothing do the blur. */
function drawBlurred(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | HTMLCanvasElement,
  crop: Crop | undefined,
  w: number,
  h: number
) {
  const small = document.createElement('canvas');
  small.width = 24;
  small.height = Math.max(1, Math.round((24 * h) / w));
  const part = sourceOf(image, crop);
  const [, , iw, ih] = part;
  const cover = Math.max(small.width / iw, small.height / ih);
  const sctx = context2d(small);
  sctx.drawImage(
    image,
    ...part,
    (small.width - iw * cover) / 2,
    (small.height - ih * cover) / 2,
    iw * cover,
    ih * cover
  );
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, w, h);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 0, w, h);
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
