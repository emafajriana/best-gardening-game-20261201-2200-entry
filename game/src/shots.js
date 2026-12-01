// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the real
// rules forward from a fresh garden for a fixed number of days, steered by a simple
// autopilot (harvest what is ripe, water what is dry, plant what is empty, buy seeds
// when the pouch runs low), so every frame is what a real game looks like and the
// same seed always gives the same frame.
import { SEASONS } from './config.js';
import { ALL_CROPS, cropById, growthStage } from './crops.js';
import { buySeeds, buyUpgrade, clearBed, endDay, harvestBed, plantSeed, rollWeather, waterBed } from './actions.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const ROTATION = ['radish', 'lettuce', 'carrot', 'tomato', 'strawberry', 'pumpkin', 'pepper', 'kale', 'bean', 'corn'];

/** One day of honest play: clear trouble, harvest ripe beds, plant empty ones, water dry ones. */
function autoDay(state, plantList) {
  let planted = 0;
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    if (bed.crop && (bed.pest || bed.weed)) clearBed(state, i);
  }
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    if (!bed.crop) continue;
    const crop = cropById(bed.crop);
    if (growthStage(crop, bed.grown) >= 4 && !bed.pest) harvestBed(state, i);
  }
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    if (bed.crop || state.energy <= 0) continue;
    const want = plantList[(planted + i) % plantList.length];
    if ((state.seeds[want] ?? 0) <= 0) buySeeds(state, want, 3);
    state.selectedSeed = want;
    if (plantSeed(state, i)) planted += 1;
  }
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    if (bed.crop && bed.moisture < 45) waterBed(state, i);
  }
  endDay(state);
}

/** Buy a few early upgrades once the coins allow, as a real player would. */
function autoShop(state) {
  if (state.coins >= 25 && !state.upgrades.has('copper-can')) buyUpgrade(state, 'copper-can');
  if (state.coins >= 55 && !state.upgrades.has('wheelbarrow')) buyUpgrade(state, 'wheelbarrow');
  if (state.coins >= 50 && !state.upgrades.has('compost')) buyUpgrade(state, 'compost');
}

/**
 * Set `state` to the named scene and return the screen to draw over it and the
 * best score to show. `state` is reset first, so scenes never leak into each other.
 */
export function stageShot(name, state, reset) {
  reset();
  rollWeather(state);
  state.tool = 'water';

  if (name === 'start') {
    // Early garden: beds planted across two days, so stages 1 and 2 show side by side.
    state.selectedSeed = 'radish';
    plantSeed(state, 0); plantSeed(state, 1);
    state.selectedSeed = 'lettuce';
    plantSeed(state, 4); plantSeed(state, 5);
    endDay(state);
    state.selectedSeed = 'carrot';
    plantSeed(state, 2); plantSeed(state, 3);
    state.selectedSeed = 'onion';
    plantSeed(state, 6);
    waterBed(state, 0); waterBed(state, 4);
    endDay(state);
    state.cursor.bed = 0;
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'harvest') {
    // Late game: play to Summer year 2, day 6, with a full shop and a rich garden.
    for (let d = 0; d < 33; d += 1) {
      autoShop(state);
      autoDay(state, ROTATION);
      if (state.over) break;
    }
    state.tool = 'harvest';
    state.cursor.bed = 5;
    return { screen: SCREEN_PLAY, best: state.score };
  }

  if (name === 'end') {
    // Play all eight seasons to the end, then show the game-over panel.
    for (let d = 0; d < 56; d += 1) {
      autoShop(state);
      autoDay(state, ROTATION);
      if (state.over) break;
    }
    return { screen: SCREEN_OVER, best: state.score };
  }

  // play (the cover): mid-game Autumn, beds at every stage, can in hand.
  for (let d = 0; d < 17; d += 1) {
    autoShop(state);
    autoDay(state, ROTATION);
    if (state.over) break;
  }
  // Top up the seed pouch so the inventory panel reads full.
  for (const id of ['radish', 'lettuce', 'tomato', 'pumpkin']) {
    if (state.coins >= 10) buySeeds(state, id, 2);
  }
  state.tool = 'water';
  state.cursor.bed = 2;
  return { screen: SCREEN_PLAY, best: state.score };
}
