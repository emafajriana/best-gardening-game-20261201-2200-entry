// Drawing plants: every crop is recognisable at every stage, drawn with plain
// canvas shapes — no images, no assets. Stage 0 is seeds in the soil, 1 a sprout,
// 2 a young plant, 3 a mature plant with buds, 4 the ripe crop with its fruit.
import { PALETTE } from './config.js';

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size * 0.36, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, x, y0, y1, width) {
  ctx.strokeStyle = PALETTE.stem;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.stroke();
}

function fruit(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw the plant for `art` at `stage` (0-4), centred at (cx, cy) on a bed. */
export function drawPlant(ctx, art, stage, cx, cy, size) {
  const s = size / 100;
  if (stage === 0) {
    // Seeds: three dots pressed into the soil.
    ctx.fillStyle = '#e8dcc0';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + 6 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    // Sprout: two small leaves.
    stem(ctx, cx, cy + 10 * s, cy - 4 * s, 2.5 * s);
    leaf(ctx, cx - 4 * s, cy - 4 * s, 16 * s, -0.7, PALETTE.leaf);
    leaf(ctx, cx + 4 * s, cy - 4 * s, 16 * s, 0.7, PALETTE.leaf);
    return;
  }
  if (stage === 2) {
    stem(ctx, cx, cy + 12 * s, cy - 18 * s, 3.5 * s);
    leaf(ctx, cx - 8 * s, cy - 8 * s, 22 * s, -0.8, PALETTE.leaf);
    leaf(ctx, cx + 8 * s, cy - 10 * s, 22 * s, 0.8, PALETTE.leafDark);
    leaf(ctx, cx, cy - 18 * s, 20 * s, 0, PALETTE.leaf);
    return;
  }
  drawMature(ctx, art, stage, cx, cy, s);
}

function drawMature(ctx, art, stage, cx, cy, s) {
  const ripe = stage >= 4;
  const tall = ['corn', 'sunflower', 'bean', 'tomato'].includes(art);
  const top = tall ? cy - 42 * s : cy - 30 * s;
  stem(ctx, cx, cy + 14 * s, top, 4 * s);
  leaf(ctx, cx - 12 * s, cy - 6 * s, 26 * s, -0.9, PALETTE.leaf);
  leaf(ctx, cx + 12 * s, cy - 8 * s, 26 * s, 0.9, PALETTE.leafDark);
  leaf(ctx, cx - 6 * s, top + 8 * s, 22 * s, -0.5, PALETTE.leaf);
  leaf(ctx, cx + 6 * s, top + 6 * s, 22 * s, 0.5, PALETTE.leaf);

  if (!ripe) {
    // Buds: small pale flowers waiting to open.
    ctx.fillStyle = '#f7ead0';
    for (const dx of [-10, 10]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, top - 2 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Ripe fruit, one shape per crop so each is recognisable at a glance.
  if (art === 'tomato' || art === 'aubergine' || art === 'pepper') {
    const c = art === 'tomato' ? '#e23b2e' : art === 'aubergine' ? '#7a3fa0' : '#e8a91c';
    fruit(ctx, cx - 10 * s, top + 6 * s, 9 * s, c);
    fruit(ctx, cx + 11 * s, top + 2 * s, 9 * s, c);
    fruit(ctx, cx, top + 14 * s, 8 * s, c);
  } else if (art === 'pumpkin') {
    fruit(ctx, cx, cy - 2 * s, 16 * s, '#e8862e');
    ctx.strokeStyle = '#c96a1e';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(cx, cy - 2 * s, 16 * s, -1.2, 1.2);
    ctx.stroke();
  } else if (art === 'carrot' || art === 'radish' || art === 'potato' || art === 'onion') {
    const c = art === 'carrot' ? '#e8862e' : art === 'radish' ? '#d94f5c' : art === 'potato' ? '#c9a25e' : '#f2ead8';
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6 * s, 13 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, cx, top - 4 * s, 24 * s, 0, art === 'carrot' ? '#5da244' : PALETTE.leaf);
  } else if (art === 'sunflower') {
    ctx.fillStyle = '#f7c948';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 13 * s, top - 6 * s + Math.sin(a) * 13 * s, 7 * s, 4 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    fruit(ctx, cx, top - 6 * s, 9 * s, '#6b4a2f');
  } else if (art === 'strawberry') {
    fruit(ctx, cx - 9 * s, top + 8 * s, 6 * s, '#e23b4e');
    fruit(ctx, cx + 10 * s, top + 4 * s, 6 * s, '#e23b4e');
    fruit(ctx, cx, top + 14 * s, 6 * s, '#c22a3e');
  } else if (art === 'corn') {
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.ellipse(cx - 8 * s, top + 8 * s, 6 * s, 14 * s, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 9 * s, top + 4 * s, 6 * s, 14 * s, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'lettuce' || art === 'cabbage' || art === 'broccoli' || art === 'kale') {
    const c = art === 'broccoli' ? '#3e8f3e' : art === 'kale' ? '#2c6e2c' : '#7fbf5a';
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(cx - 8 * s, cy - 2 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 9 * s, cy - 4 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy - 10 * s, 12 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // pea, bean, cucumber, zucchini, basil, pepper-vine: hanging pods.
    const c = art === 'cucumber' || art === 'zucchini' ? '#4a9e4a' : art === 'basil' ? '#3e8f3e' : '#7fbf5a';
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(cx - 10 * s, top + 12 * s, 5 * s, 11 * s, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 10 * s, top + 8 * s, 5 * s, 11 * s, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }
}
