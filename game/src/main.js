// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between four
// screens: title, play, paused and game over, with a shop, a feats panel and a
// day-end summary on top of play.
//
// ?seed=N fixes the weather and events. ?shot=start|play|harvest|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, BEDS, FIELD, STEP } from './config.js';
import { ALL_CROPS, cropById } from './crops.js';
import { UPGRADES } from './upgrades.js';
import { createRandom } from './random.js';
import { createGame, bedRect, bedsBottom, ownedSeedIds, resetGame } from './state.js';
import { buySeeds, buyUpgrade, clearBed, endDay, harvestBed, plantSeed, rollWeather, setMessage, waterBed } from './actions.js';
import { ACTION_APPLY, ACTION_END_DAY, ACTION_FEATS, ACTION_PAUSE, ACTION_SEED_NEXT, ACTION_SHOP, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createGame(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, state, () => resetGame(state));
  state.best = scene.best;
  // Hold the watering can over the cursor bed, so the play scenes show the
  // tool in hand exactly where a player would hold it.
  const cursor = bedRect(state.cursor.bed, state.rows);
  const pointer = scene.screen === SCREEN_PLAY
    ? { x: cursor.x + cursor.w / 2, y: cursor.y + cursor.h / 2, down: false }
    : { x: -1, y: -1, down: false };
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, pointer, false, false, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let shopOpen = false;
  let featsOpen = false;
  let showSummary = false;
  let summaryTimer = 0;
  let accumulator = 0;
  let last = performance.now();
  let cursorCooldown = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetGame(state);
    rollWeather(state);
    screen = SCREEN_PLAY;
    shopOpen = false;
    featsOpen = false;
    showSummary = false;
    announce('Playing. Plant seeds, water the beds, harvest when ripe.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    announce(`Game over. Final score ${state.score}. Best ${best}.`);
  }

  /** Apply the selected tool to a bed, or to the bed under the pointer. */
  function applyTool(index) {
    if (state.tool === 'plant') plantSeed(state, index);
    else if (state.tool === 'water') waterBed(state, index);
    else if (state.tool === 'harvest') harvestBed(state, index);
    else clearBed(state, index);
    state.cursor.bed = index;
  }

  function cycleSeed() {
    const ids = ownedSeedIds(state);
    if (ids.length === 0) {
      setMessage(state, 'No seeds — open the shop (B) to buy some.');
      return;
    }
    const at = ids.indexOf(state.selectedSeed);
    state.selectedSeed = ids[(at + 1) % ids.length];
    const crop = cropById(state.selectedSeed);
    setMessage(state, `Seed selected: ${crop.name} — ${crop.days} days, sells for ${crop.sell} coins.`);
  }

  /** Which bed (if any) sits under a canvas pixel point. */
  function bedAt(px, py) {
    const logical = renderer.toLogical(px, py);
    for (let i = 0; i < state.beds.length; i += 1) {
      const r = bedRect(i, state.rows);
      if (logical.x >= r.x && logical.x <= r.x + r.w && logical.y >= r.y && logical.y <= r.y + r.h) return i;
    }
    return -1;
  }

  /** Clicks on the End Day button, the shop rows and the upgrade rows. */
  function handlePointerClick(click) {
    const logical = renderer.toLogical(click.x, click.y);
    const bottom = Math.max(652, bedsBottom(state.rows) + 8);
    // End Day button.
    if (logical.y >= bottom + 10 && logical.y <= bottom + 54 && logical.x >= FIELD.width - 190 && logical.x <= FIELD.width - 24) {
      if (screen === SCREEN_PLAY && !shopOpen && !featsOpen) finishDay();
      return true;
    }
    if (shopOpen) {
      const x = (FIELD.width - 1080) / 2;
      const y = (FIELD.height - 620) / 2;
      // Seed rows: two columns, 10 rows.
      for (let i = 0; i < ALL_CROPS.length; i += 1) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const sx = x + 24 + col * 270;
        const sy = y + 124 + row * 24;
        if (logical.x >= sx - 6 && logical.x <= sx + 252 && logical.y >= sy - 16 && logical.y <= sy + 6) {
          buySeeds(state, ALL_CROPS[i].id, 1);
          return true;
        }
      }
      // Upgrade rows on the right.
      for (let i = 0; i < UPGRADES.length; i += 1) {
        const uy = y + 124 + i * 24;
        if (logical.x >= x + 574 && logical.x <= x + 1056 && logical.y >= uy - 16 && logical.y <= uy + 6) {
          buyUpgrade(state, UPGRADES[i].id);
          return true;
        }
      }
      return true;
    }
    // A bed click applies the tool.
    const bed = bedAt(click.x, click.y);
    if (bed >= 0 && screen === SCREEN_PLAY && !shopOpen && !featsOpen) {
      applyTool(bed);
      return true;
    }
    return false;
  }

  function finishDay() {
    const summary = endDay(state);
    showSummary = true;
    summaryTimer = 4;
    announce(`Day ${summary.day} done. ${summary.grown} crops grew. ${summary.weather}.`);
    if (state.over) endGame();
  }

  function handleActions() {
    const actions = input.takeActions();
    const tool = input.takeTool();
    if (tool) state.tool = tool;
    if (actions & ACTION_SEED_NEXT) cycleSeed();
    if (actions & ACTION_SHOP && screen === SCREEN_PLAY) {
      shopOpen = !shopOpen;
      featsOpen = false;
      showSummary = false;
    }
    if (actions & ACTION_FEATS && screen === SCREEN_PLAY) {
      featsOpen = !featsOpen;
      shopOpen = false;
      showSummary = false;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        if (shopOpen || featsOpen) { shopOpen = false; featsOpen = false; }
        else { screen = SCREEN_PAUSED; announce('Paused.'); }
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (showSummary && (actions & ACTION_APPLY)) showSummary = false;
    else if (actions & ACTION_APPLY && screen === SCREEN_PLAY && !shopOpen && !featsOpen && !showSummary) {
      applyTool(state.cursor.bed);
    }
    // Space (apply) and Enter both start from the title and game-over screens,
    // as those screens promise.
    if ((actions & (ACTION_APPLY | ACTION_END_DAY)) && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_END_DAY) {
      if (screen === SCREEN_PLAY && !shopOpen && !featsOpen) finishDay();
    }
    const click = input.takeClick();
    if (click) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PLAY && !showSummary) handlePointerClick(click);
      else if (showSummary) showSummary = false;
    }
  }

  function step(dt) {
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (summaryTimer > 0) {
      summaryTimer -= dt;
      if (summaryTimer <= 0) showSummary = false;
    }
    // Arrow keys step the bed cursor, throttled so one hold does not race across.
    cursorCooldown -= dt;
    if (cursorCooldown <= 0) {
      const move = input.cursorStep();
      if (move.x !== 0 || move.y !== 0) {
        const cols = BEDS.cols;
        let bed = state.cursor.bed;
        const row = Math.floor(bed / cols);
        const col = bed % cols;
        const nextCol = Math.min(cols - 1, Math.max(0, col + move.x));
        const nextRow = Math.min(state.rows - 1, Math.max(0, row + move.y));
        bed = nextRow * cols + nextCol;
        if (bed < state.beds.length) state.cursor.bed = bed;
        cursorCooldown = 0.16;
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step(STEP);
      accumulator -= STEP;
    }
    const pointer = input.pointer();
    renderer.draw(state, screen, best, pointer, shopOpen, featsOpen, showSummary);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  rollWeather(state);
  announce('Sunnybank Terraces. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
