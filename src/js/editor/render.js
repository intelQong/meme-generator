import { frame } from './model.js';
import { characters, layoutText } from './text-layout.js';

/** One renderer draws both the live preview and the exported file, so they always match. */
export function render(ctx, doc, getAsset, scale) {
  const { w, h, ox, oy } = frame(doc);

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = doc.aspect && doc.pad !== 'blur' ? doc.pad : doc.bg;
  ctx.fillRect(0, 0, w, h);

  const photo = doc.photo && getAsset(doc.photo.asset);

  if (doc.aspect && doc.pad === 'blur' && photo) {
    drawBlurred(ctx, photo, w, h);
  }

  ctx.translate(ox, oy);

  if (doc.aspect) {
    ctx.fillStyle = doc.bg;
    ctx.fillRect(0, 0, 1000, doc.h);
  }
  if (photo) {
    ctx.drawImage(photo, doc.photo.x, doc.photo.y, doc.photo.w, doc.photo.h);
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

export function layerSize(ctx, layer) {
  return layer.type === 'text' ? { w: layer.w, h: layoutText(ctx, layer).height } : { w: layer.w, h: layer.h };
}

export function hitTest(ctx, layer, px, py, slack = 0) {
  const size = layerSize(ctx, layer);
  const angle = (-layer.rotate * Math.PI) / 180;
  const dx = px - layer.x;
  const dy = py - layer.y;
  const x = dx * Math.cos(angle) - dy * Math.sin(angle);
  const y = dx * Math.sin(angle) + dy * Math.cos(angle);
  return Math.abs(x) <= size.w / 2 + slack && Math.abs(y) <= size.h / 2 + slack;
}

function drawLayer(ctx, layer, getAsset, scale) {
  ctx.save();
  ctx.globalAlpha = layer.opacity;
  ctx.translate(layer.x, layer.y);
  ctx.rotate((layer.rotate * Math.PI) / 180);

  if (layer.type === 'text') {
    drawText(ctx, layer, scale);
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
        ctx.lineWidth = layer.lineWidth;
        ctx.stroke();
      }
    } else {
      const image = getAsset(layer.asset);
      if (image) {
        ctx.clip();
        ctx.scale(layer.flip ? -1 : 1, 1);
        ctx.drawImage(image, -w / 2, -h / 2, w, h);
      }
    }
  }
  ctx.restore();
}

function drawText(ctx, layer, scale) {
  if (!layer.text) {
    return;
  }
  const { size, lines, lineHeight, height } = layoutText(ctx, layer);
  const top = -height / 2;
  const left = line => {
    if (layer.align === 'left') {
      return -layer.w / 2;
    }
    return layer.align === 'right' ? layer.w / 2 - line.width : -line.width / 2;
  };

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  if (layer.bg && !layer.curve) {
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
  const glyphs = [];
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

  let fill = layer.fill;
  if (layer.fill2) {
    fill = ctx.createLinearGradient(0, top, 0, top + height);
    fill.addColorStop(0.1, layer.fill);
    fill.addColorStop(0.9, layer.fill2);
  }

  const paint = draw => {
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
  const outline = (glyph, x, y) => ctx.strokeText(glyph.text, x, y);
  const body = (glyph, x, y) => {
    ctx.fillStyle = glyph.hot ? layer.accent : fill;
    ctx.fillText(glyph.text, x, y);
  };

  ctx.strokeStyle = layer.stroke;
  ctx.lineWidth = (size * layer.strokeWidth) / 100;

  if (layer.shadow !== 'none') {
    // Canvas shadows ignore the current transform, so scale them by hand.
    const px = size * scale;
    const [blur, offset] = { soft: [0.18, 0.05], hard: [0, 0.07], glow: [0.4, 0] }[layer.shadow];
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

function placeOnCurve(ctx, line, baseline, curve, glyphs) {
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

function drawMark(ctx, doc, right, bottom) {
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
function drawBlurred(ctx, image, w, h) {
  const small = document.createElement('canvas');
  small.width = 24;
  small.height = Math.max(1, Math.round((24 * h) / w));
  const iw = image.naturalWidth || image.width;
  const ih = image.naturalHeight || image.height;
  const cover = Math.max(small.width / iw, small.height / ih);
  const sctx = small.getContext('2d');
  sctx.drawImage(image, (small.width - iw * cover) / 2, (small.height - ih * cover) / 2, iw * cover, ih * cover);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, w, h);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 0, w, h);
}

function roundedRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
