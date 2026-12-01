// The game's state, with no drawing and no browser in it: beds, inventories, coins,
// hearts, energy, the season calendar, weather, upgrades and lifetime stats.
// A bed holds one crop: its id, days grown, moisture, and troubles (pest, weed, dry days).
import { BEDS, ENERGY_PER_DAY, HEARTS, MAX_BED_ROWS, START_COINS } from './config.js';
import { ALL_CROPS } from './crops.js';
import { bedRows, energyBonus } from './upgrades.js';

export const EVENT_HARVEST = 1;
export const EVENT_FEAT = 2;
export const EVENT_WITHER = 4;
export const EVENT_OVER = 8;
export const EVENT_DAY = 16;

export function makeBed() {
  return { crop: null, grown: 0, moisture: 55, pest: false, weed: false, dryDays: 0, sparkle: 0 };
}

export function createGame(random) {
  const state = {
    random,
    beds: [],
    rows: BEDS.rows,
    season: 0,
    day: 1,
    weather: null,
    coins: START_COINS,
    score: 0,
    earned: 0,
    hearts: HEARTS,
    energy: ENERGY_PER_DAY,
    energyMax: ENERGY_PER_DAY,
    seeds: {},
    harvest: {},
    upgrades: new Set(),
    feats: new Set(),
    tool: 'water',
    selectedSeed: 'radish',
    cursor: { bed: 0 },
    message: '',
    messageTimer: 0,
    daySummary: null,
    stats: null,
    over: false,
    won: false,
    dayHarvests: 0,
    seasonWithered: 0,
    fertiliserLeft: 0,
  };
  resetGame(state);
  return state;
}

export function resetStats() {
  return {
    planted: 0,
    harvested: 0,
    earned: 0,
    score: 0,
    multiHarvests: 0,
    cropsGrown: new Set(),
    fullGarden: false,
    bestDayHarvest: 0,
    seasonsDone: 0,
    firstSeason: 'Spring',
    winterClean: false,
    seasonClean: false,
    pestsCleared: 0,
    rainWatered: 0,
    bonusSold: 0,
    upgradesOwned: 0,
  };
}

/** Fresh beds for the current row count, plus a starter handful of seeds. */
export function resetGame(state) {
  const rows = bedRows(state.upgrades);
  state.rows = rows;
  state.beds = [];
  for (let i = 0; i < rows * BEDS.cols; i += 1) state.beds.push(makeBed());
  state.season = 0;
  state.day = 1;
  state.weather = null;
  state.coins = START_COINS;
  state.score = 0;
  state.earned = 0;
  state.hearts = HEARTS;
  state.energy = ENERGY_PER_DAY;
  state.energyMax = ENERGY_PER_DAY;
  state.seeds = { radish: 4, lettuce: 3, carrot: 2, onion: 2 };
  state.harvest = {};
  state.upgrades = new Set();
  state.feats = new Set();
  state.tool = 'water';
  state.selectedSeed = 'radish';
  state.cursor = { bed: 0 };
  state.message = 'Welcome to Sunnybank Terraces!';
  state.messageTimer = 3;
  state.daySummary = null;
  state.stats = resetStats();
  state.over = false;
  state.won = false;
  state.dayHarvests = 0;
  state.seasonWithered = 0;
  state.fertiliserLeft = 0;
}

/** Bed rectangles in logical coordinates, for input hit-testing and drawing.
 * Bed height shrinks as rows are added so five rows still fit above the tool bar. */
export function bedRect(index, rows) {
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  const avail = 548;
  const h = Math.min(BEDS.h, Math.floor((avail - (rows - 1) * BEDS.gapY) / rows));
  return {
    x: BEDS.x + col * (BEDS.w + BEDS.gapX),
    y: BEDS.y + row * (h + BEDS.gapY),
    w: BEDS.w,
    h,
  };
}

/** The bottom edge of the bed area, so the tool bar knows where to sit. */
export function bedsBottom(rows) {
  const avail = 548;
  const h = Math.min(BEDS.h, Math.floor((avail - (rows - 1) * BEDS.gapY) / rows));
  return BEDS.y + rows * h + (rows - 1) * BEDS.gapY;
}

/** Total seeds and harvests held, for the inventory panels. */
export function seedTotal(state) {
  let n = 0;
  for (const id of Object.keys(state.seeds)) n += state.seeds[id];
  return n;
}

export function harvestTotal(state) {
  let n = 0;
  for (const id of Object.keys(state.harvest)) n += state.harvest[id];
  return n;
}

/** Every crop id the player owns at least one seed of, in catalogue order. */
export function ownedSeedIds(state) {
  const ids = [];
  for (const crop of ALL_CROPS) if ((state.seeds[crop.id] ?? 0) > 0) ids.push(crop.id);
  return ids;
}
