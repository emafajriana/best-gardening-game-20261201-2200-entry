// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Canvas shapes and text only — no images, no assets.
import { BEDS, FIELD, FONT, PALETTE, SEASONS } from './config.js';
import { ALL_CROPS, cropById, growthStage, sellPrice } from './crops.js';
import { UPGRADES, seedCost } from './upgrades.js';
import { FEATS } from './feats.js';
import { bedRect, bedsBottom, harvestTotal, ownedSeedIds, seedTotal } from './state.js';
import { drawPlant } from './plants.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const RIGHT_X = 896;
const RIGHT_W = 360;
const TOOLBAR_Y = 652;

const TOOLS = [
  { id: 'plant', key: '1', name: 'Plant', color: '#7fbf5a' },
  { id: 'water', key: '2', name: 'Water', color: '#4fc3f7' },
  { id: 'harvest', key: '3', name: 'Harvest', color: '#e8a91c' },
  { id: 'clear', key: '4', name: 'Clear', color: '#e5534b' },
];

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align = 'left', bold = false) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function panel(x, y, w, h, title) {
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    if (title) text(title, x + 14, y + 24, 15, PALETTE.title, 'left', true);
  }

  /** Convert window pixels to logical playfield coordinates. */
  function toLogical(px, py) {
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function drawSky(state) {
    const season = SEASONS[state.season] ?? SEASONS[0];
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.sky);
    grad.addColorStop(1, '#e8d9a8');
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Hills behind the beds, tinted by the season.
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, 120);
    context.quadraticCurveTo(320, 40, 700, 110);
    context.quadraticCurveTo(1000, 160, 1280, 90);
    context.lineTo(1280, 200);
    context.lineTo(0, 200);
    context.closePath();
    context.fill();
    context.fillStyle = season.tint;
    context.globalAlpha = 0.35;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.globalAlpha = 1;
    // Sun, peeking in the gap between the beds and the side panels.
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(873, 150, 20, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(247,201,72,0.35)';
    context.beginPath();
    context.arc(873, 150, 30, 0, Math.PI * 2);
    context.fill();
    if (state.weather && (state.weather.id === 'rain' || state.weather.id === 'storm')) {
      context.fillStyle = 'rgba(127,184,217,0.5)';
      for (let i = 0; i < 24; i += 1) {
        const x = (i * 53 + 40) % 1280;
        const y = 90 + ((i * 37) % 300);
        context.fillRect(x, y, 3, 16);
      }
    }
  }

  function drawBeds(state, cursorBed) {
    for (let index = 0; index < state.beds.length; index += 1) {
      const bed = state.beds[index];
      const r = bedRect(index, state.rows);
      const wet = bed.moisture >= 60;
      // Soil.
      context.fillStyle = PALETTE.bedEdge;
      roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 8);
      context.fill();
      context.fillStyle = wet ? PALETTE.soilWet : bed.moisture >= 30 ? PALETTE.soil : PALETTE.soilDry;
      roundRect(r.x, r.y, r.w, r.h, 6);
      context.fill();
      // Furrows.
      context.strokeStyle = 'rgba(0,0,0,0.18)';
      context.lineWidth = 2;
      for (let f = 1; f <= 3; f += 1) {
        const y = r.y + (r.h / 4) * f;
        context.beginPath();
        context.moveTo(r.x + 8, y);
        context.lineTo(r.x + r.w - 8, y);
        context.stroke();
      }
      if (bed.crop) {
        const crop = cropById(bed.crop);
        const stage = growthStage(crop, bed.grown);
        drawPlant(context, crop.art, stage, r.x + r.w / 2, r.y + r.h * 0.62, Math.min(100, r.h * 0.85));
        // Ripeness sparkle.
        if (stage >= 4) {
          context.fillStyle = '#fff6b0';
          const t = (Date.now() / 300) % 2;
          context.beginPath();
          context.arc(r.x + r.w - 18, r.y + 16 + (t < 1 ? 0 : 3), 4, 0, Math.PI * 2);
          context.fill();
        }
        // Growth bar.
        const frac = Math.min(1, bed.grown / crop.days);
        context.fillStyle = 'rgba(0,0,0,0.35)';
        context.fillRect(r.x + 10, r.y + r.h - 12, r.w - 20, 5);
        context.fillStyle = stage >= 4 ? '#f2c94c' : '#7fbf5a';
        context.fillRect(r.x + 10, r.y + r.h - 12, (r.w - 20) * frac, 5);
        // Crop name + stage.
        text(crop.name, r.x + 10, r.y + 18, 13, '#fff8e6', 'left', true);
      } else {
        text('empty bed', r.x + r.w / 2, r.y + r.h / 2 - 4, 13, 'rgba(255,248,230,0.55)', 'center');
        text('plant a seed (1)', r.x + r.w / 2, r.y + r.h / 2 + 14, 11, 'rgba(255,248,230,0.4)', 'center');
      }
      // Moisture meter on the bed's left edge.
      context.fillStyle = 'rgba(0,0,0,0.3)';
      context.fillRect(r.x + 4, r.y + 24, 5, r.h - 40);
      context.fillStyle = PALETTE.water;
      const mh = (r.h - 40) * (bed.moisture / 100);
      context.fillRect(r.x + 4, r.y + r.h - 16 - mh, 5, mh);
      // Pest / weed warnings.
      if (bed.pest) {
        context.fillStyle = '#e5534b';
        context.beginPath();
        context.arc(r.x + r.w - 16, r.y + r.h - 20, 11, 0, Math.PI * 2);
        context.fill();
        text('!', r.x + r.w - 16, r.y + r.h - 16, 14, '#fff', 'center', true);
      }
      if (bed.weed) {
        text('weed', r.x + r.w - 8, r.y + 18, 11, '#fff8e6', 'right', true);
      }
      // Cursor ring on the selected bed.
      if (index === cursorBed) {
        context.strokeStyle = '#fff8e6';
        context.lineWidth = 3;
        roundRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12, 10);
        context.stroke();
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 1.5;
        roundRect(r.x - 9, r.y - 9, r.w + 18, r.h + 18, 12);
        context.stroke();
      }
    }
  }

  function drawHud(state) {
    const season = SEASONS[state.season] ?? SEASONS[0];
    context.fillStyle = 'rgba(47,42,30,0.85)';
    context.fillRect(0, 0, FIELD.width, 76);
    // Score at top left.
    text('SCORE', 24, 26, 13, '#cbb98f', 'left', true);
    text(String(state.score), 24, 56, 30, '#fff8e6', 'left', true);
    text(`Coins ${state.coins}`, 150, 30, 15, PALETTE.coin, 'left', true);
    text(`Best ${state.best ?? 0}`, 150, 54, 13, '#cbb98f', 'left');
    // Season and day at top centre.
    const seasonLabel = `Season ${state.season + 1}/8 · ${season.name} Yr ${season.year} · Day ${state.day}/${season.days}`;
    text(seasonLabel, FIELD.width / 2, 30, 19, '#fff8e6', 'center', true);
    const weatherLabel = state.weather ? `${state.weather.label} · ${season.bonusLabel}` : season.bonusLabel;
    text(weatherLabel, FIELD.width / 2, 56, 14, PALETTE.coin, 'center');
    // Lives (hearts) and energy at top right.
    text('Hearts', FIELD.width - 24, 26, 13, '#cbb98f', 'right', true);
    for (let i = 0; i < 3; i += 1) {
      const x = FIELD.width - 24 - (2 - i) * 30;
      context.fillStyle = i < state.hearts ? PALETTE.heart : PALETTE.heartEmpty;
      context.beginPath();
      context.arc(x - 6, 44, 7, 0, Math.PI * 2);
      context.arc(x + 6, 44, 7, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(x - 12, 46);
      context.lineTo(x, 60);
      context.lineTo(x + 12, 46);
      context.closePath();
      context.fill();
    }
    text(`Energy ${state.energy}/${state.energyMax}`, FIELD.width - 110, 30, 14, '#fff8e6', 'right');
  }

  function drawCalendar(state) {
    const y = 92;
    panel(RIGHT_X, y, RIGHT_W, 148, 'Season calendar — 8 seasons');
    for (let i = 0; i < SEASONS.length; i += 1) {
      const s = SEASONS[i];
      const col = i % 4;
      const row = Math.floor(i / 4);
      const x = RIGHT_X + 12 + col * 86;
      const cy = y + 52 + row * 44;
      const current = i === state.season;
      const done = i < state.season;
      context.fillStyle = current ? PALETTE.gold : done ? '#8fb573' : '#efe3c2';
      roundRect(x, cy, 78, 36, 7);
      context.fill();
      if (current) {
        context.strokeStyle = '#8a6d1f';
        context.lineWidth = 2;
        context.stroke();
      }
      text(`${s.name} Y${s.year}`, x + 39, cy + 15, 12, current ? '#2f2a1e' : '#5a4a2e', 'center', true);
      text(done ? 'done' : current ? `Day ${state.day}/${s.days}` : s.bonusLabel, x + 39, cy + 30, 10, current ? '#2f2a1e' : '#7a6a4f', 'center');
    }
  }

  function drawInventories(state) {
    const y = 252;
    panel(RIGHT_X, y, RIGHT_W, 150, `Seed inventory — ${seedTotal(state)} seeds (Q: cycle)`);
    const ids = ownedSeedIds(state);
    if (ids.length === 0) {
      text('No seeds left — buy more in the shop (B).', RIGHT_X + 14, y + 56, 13, PALETTE.muted);
    } else {
      ids.slice(0, 8).forEach((id, i) => {
        const crop = cropById(id);
        const sel = state.selectedSeed === id;
        const x = RIGHT_X + 12 + (i % 2) * 172;
        const yy = y + 44 + Math.floor(i / 2) * 26;
        if (sel) {
          context.fillStyle = '#f2e3b8';
          roundRect(x - 4, yy - 16, 168, 22, 5);
          context.fill();
        }
        text(`${crop.name} ×${state.seeds[id]}`, x, yy, 13, sel ? PALETTE.title : PALETTE.ink, 'left', sel);
        text(`${crop.days}d · ${crop.sell}c`, x + 164, yy, 11, PALETTE.muted, 'right');
      });
    }
    const y2 = 414;
    panel(RIGHT_X, y2, RIGHT_W, 118, `Harvest inventory — ${harvestTotal(state)} sold`);
    const hids = Object.keys(state.harvest);
    if (hids.length === 0) {
      text('Nothing harvested yet — ripe crops sparkle gold.', RIGHT_X + 14, y2 + 56, 13, PALETTE.muted);
    } else {
      hids.slice(0, 6).forEach((id, i) => {
        const crop = cropById(id);
        const x = RIGHT_X + 12 + (i % 2) * 172;
        const yy = y2 + 44 + Math.floor(i / 2) * 24;
        text(`${crop.name} ×${state.harvest[id]}`, x, yy, 13, PALETTE.ink);
      });
    }
  }

  function drawToolbar(state) {
    const bottom = bedsBottom(state.rows);
    const y = Math.max(TOOLBAR_Y, bottom + 8);
    context.fillStyle = 'rgba(47,42,30,0.85)';
    context.fillRect(0, y, FIELD.width, FIELD.height - y);
    // Tool buttons.
    TOOLS.forEach((tool, i) => {
      const x = 24 + i * 150;
      const sel = state.tool === tool.id;
      context.fillStyle = sel ? tool.color : 'rgba(255,248,230,0.25)';
      roundRect(x, y + 10, 140, 44, 8);
      context.fill();
      if (sel) {
        context.strokeStyle = '#fff8e6';
        context.lineWidth = 2;
        context.stroke();
      }
      text(`[${tool.key}] ${tool.name}`, x + 70, y + 38, 15, sel ? '#2f2a1e' : '#fff8e6', 'center', true);
    });
    // Selected seed + End Day.
    const crop = cropById(state.selectedSeed);
    text(`Seed: ${crop ? crop.name : '—'}`, 640, y + 38, 15, '#fff8e6', 'left', true);
    context.fillStyle = PALETTE.gold;
    roundRect(FIELD.width - 190, y + 10, 166, 44, 8);
    context.fill();
    text('End Day ⏎', FIELD.width - 107, y + 38, 16, '#2f2a1e', 'center', true);
    // Message line, in dark ink so it reads on the pale sky.
    if (state.message && state.messageTimer > 0) {
      text(state.message, 24, y - 8, 14, PALETTE.ink, 'left', true);
    }
  }

  /** The gardener's hand: the selected tool drawn at the pointer, the watering
   * can tipped over the bed with droplets when it is the active tool. */
  function drawToolInHand(state, pointer) {
    if (!pointer || pointer.x < 0) return;
    const logical = toLogical(pointer.x, pointer.y);
    const x = logical.x;
    const y = logical.y;
    if (state.tool === 'water') {
      // Watering can: red body, metal spout, tipped forward, droplets falling.
      context.save();
      context.translate(x, y);
      context.rotate(-0.25);
      context.fillStyle = PALETTE.canRed;
      roundRect(-16, -12, 34, 24, 6);
      context.fill();
      context.fillStyle = PALETTE.canMetal;
      context.fillRect(16, -4, 22, 5);
      context.fillStyle = '#8a6a45';
      context.fillRect(-22, -14, 6, 16);
      context.restore();
      context.fillStyle = PALETTE.water;
      for (let i = 0; i < 4; i += 1) {
        const dx = 34 + i * 7;
        const dy = 8 + ((Date.now() / 90 + i * 13) % 26);
        context.beginPath();
        context.arc(x + dx, y + dy, 2.5, 0, Math.PI * 2);
        context.fill();
      }
    } else if (state.tool === 'plant') {
      // Trowel, held down-right of the bed's centre so it never hides the plant.
      context.fillStyle = '#7a5a3a';
      context.fillRect(x + 10, y - 10, 5, 22);
      context.fillStyle = '#c8ccd2';
      context.beginPath();
      context.moveTo(x + 4, y + 12);
      context.lineTo(x + 20, y + 12);
      context.lineTo(x + 12, y + 26);
      context.closePath();
      context.fill();
    } else if (state.tool === 'harvest') {
      // Basket, held down-right of the bed's centre so the ripe plant stays visible.
      context.strokeStyle = '#8a6a45';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x + 16, y + 10, 12, Math.PI, 0);
      context.stroke();
      context.fillStyle = '#c9a86a';
      context.beginPath();
      context.moveTo(x + 2, y + 10);
      context.lineTo(x + 30, y + 10);
      context.lineTo(x + 26, y + 24);
      context.lineTo(x + 6, y + 24);
      context.closePath();
      context.fill();
    } else {
      context.strokeStyle = '#e5534b';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x - 10, y - 10);
      context.lineTo(x + 10, y + 10);
      context.moveTo(x + 10, y - 10);
      context.lineTo(x - 10, y + 10);
      context.stroke();
    }
  }

  function drawPanelBox(title, lines, prompt, accent) {
    const w = 640;
    const h = 150 + lines.length * 30;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    context.fillStyle = 'rgba(30,30,20,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 14);
    context.fill();
    context.strokeStyle = accent ?? PALETTE.panelEdge;
    context.lineWidth = 3;
    context.stroke();
    text(title, FIELD.width / 2, y + 62, 40, PALETTE.title, 'center', true);
    lines.forEach((line, i) => {
      text(line, FIELD.width / 2, y + 108 + i * 30, 19, PALETTE.ink, 'center');
    });
    text(prompt, FIELD.width / 2, y + h - 28, 17, PALETTE.gold, 'center', true);
  }

  function drawTitle(state, best) {
    drawSky(state);
    drawBeds(state, -1);
    drawCalendar(state);
    drawInventories(state);
    const lines = [
      'Sunnybank Terraces — 8 seasons, 20 crops, 18 upgrades, 22 feats.',
      'Plant seeds, keep the soil moist, sell the harvest.',
      'Leafy pays in Spring, fruit in Summer, roots in Autumn, hardy in Winter.',
      'Click a bed to use your tool · 1-4 choose tools · Q cycles seeds',
      'B shop · F feats · Enter ends the day · P pauses',
    ];
    if (best > 0) lines.push(`Best score so far: ${best}`);
    drawPanelBox('Sunnybank Terraces', lines, 'Press Space or click to start', PALETTE.leaf);
  }

  function drawOver(state, best) {
    drawSky(state);
    drawBeds(state, -1);
    drawCalendar(state);
    drawInventories(state);
    const title = state.won ? 'Eight Seasons Complete!' : 'The Garden Rests';
    const lines = [
      `Final score: ${state.score}  ·  Best: ${Math.max(best, state.score)}`,
      `Coins earned: ${state.earned}  ·  Crops harvested: ${state.stats.harvested}`,
      `Seasons finished: ${state.stats.seasonsDone} of 8  ·  Feats earned: ${state.feats.size} of 22`,
      state.won
        ? 'Every season played, every bed tended — the terraces are yours.'
        : 'The garden wilted, but the soil remembers. Plant again.',
    ];
    drawPanelBox(title, lines, 'Press Space or click to play again', state.won ? PALETTE.gold : PALETTE.heart);
  }

  function drawDaySummary(state) {
    const s = state.daySummary;
    if (!s) return;
    const lines = [
      `${s.weather} — ${s.grown} crops grew, ${s.rainedOn} beds drank the rain.`,
      s.withered > 0 ? `${s.withered} crop(s) withered in dry soil.` : 'Nothing withered today.',
      s.heartsLost > 0 ? `The garden lost ${s.heartsLost} heart(s).` : 'Hearts safe.',
      `${s.harvestedReady} crop(s) ripe and waiting in the beds.`,
    ];
    drawPanelBox(`Day ${s.day} of ${s.season} — done`, lines, 'Press Space or click to keep gardening', PALETTE.water);
  }

  function drawShop(state) {
    const w = 1080;
    const h = 620;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    context.fillStyle = 'rgba(30,30,20,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.stroke();
    text('Sunnybank Shop', x + 24, y + 44, 28, PALETTE.title, 'left', true);
    text(`Coins: ${state.coins}`, x + w - 24, y + 44, 20, PALETTE.gold, 'right', true);
    text('Seeds — click a row to buy 1 (Shift-click buys 5) · Upgrades — click to buy', x + 24, y + 72, 14, PALETTE.muted);
    // Seeds in two columns.
    text('SEEDS', x + 24, y + 100, 15, PALETTE.title, 'left', true);
    ALL_CROPS.forEach((crop, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const sx = x + 24 + col * 270;
      const sy = y + 124 + row * 24;
      const price = seedCost(crop, state.upgrades);
      const owned = state.seeds[crop.id] ?? 0;
      context.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.03)' : 'rgba(0,0,0,0)';
      context.fillRect(sx - 6, sy - 16, 258, 22);
      text(`${crop.name} ×${owned}`, sx, sy, 13, PALETTE.ink);
      text(`${crop.days}d · ${price}c`, sx + 252, sy, 12, PALETTE.muted, 'right');
    });
    // Upgrades on the right.
    text('UPGRADES', x + 580, y + 100, 15, PALETTE.title, 'left', true);
    UPGRADES.forEach((up, i) => {
      const uy = y + 124 + i * 24;
      const owned = state.upgrades.has(up.id);
      const locked = up.needs && !state.upgrades.has(up.needs);
      context.fillStyle = owned ? '#e6f2d8' : 'rgba(0,0,0,0.03)';
      context.fillRect(x + 574, uy - 16, 482, 22);
      text(`${owned ? '✓ ' : ''}${up.name}`, x + 580, uy, 13, locked ? PALETTE.muted : PALETTE.ink, 'left', owned);
      text(owned ? 'owned' : locked ? 'needs ' + up.needs : `${up.cost}c`, x + 1050, uy, 12, PALETTE.muted, 'right');
    });
    text('Press B or Esc to close the shop', FIELD.width / 2, y + h - 18, 15, PALETTE.gold, 'center', true);
  }

  function drawFeats(state) {
    const w = 760;
    const h = 620;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    context.fillStyle = 'rgba(30,30,20,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.stroke();
    text(`Feats — ${state.feats.size} of 22 earned`, x + 24, y + 44, 26, PALETTE.title, 'left', true);
    FEATS.forEach((feat, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const fx = x + 24 + col * 360;
      const fy = y + 72 + row * 46;
      const earned = state.feats.has(feat.id);
      context.fillStyle = earned ? '#e6f2d8' : 'rgba(0,0,0,0.04)';
      roundRect(fx - 6, fy - 20, 348, 40, 7);
      context.fill();
      text(`${earned ? '★' : '☆'} ${feat.name}`, fx, fy, 14, earned ? PALETTE.title : PALETTE.muted, 'left', earned);
      text(feat.blurb, fx, fy + 17, 12, PALETTE.muted);
    });
    text('Press F or Esc to close', FIELD.width / 2, y + h - 18, 15, PALETTE.gold, 'center', true);
  }

  /** Paint one frame: sky, beds, HUD, side panels, toolbar, then the screen's panel. */
  function draw(state, screen, best, pointer, shopOpen, featsOpen, showSummary) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    if (screen === SCREEN_OVER) {
      drawOver(state, best);
      return;
    }
    drawSky(state);
    drawBeds(state, state.cursor.bed);
    drawHud(state);
    drawCalendar(state);
    drawInventories(state);
    drawToolbar(state);
    if (screen === SCREEN_PLAY) drawToolInHand(state, pointer);
    if (showSummary && screen === SCREEN_PLAY) drawDaySummary(state);
    if (screen === SCREEN_PAUSED) {
      drawPanelBox('Paused', ['The beds will wait for you.', 'Water stays in the soil.'], 'Press P to resume', PALETTE.water);
    }
    if (shopOpen) drawShop(state);
    if (featsOpen) drawFeats(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
