// Sunnybank Terraces — every tuning number, colour and content table in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Beds: 3 rows x 4 columns to start; upgrades can add two more rows. */
export const BEDS = { cols: 4, rows: 3, x: 24, y: 92, w: 196, h: 128, gapX: 14, gapY: 14 };
export const MAX_BED_ROWS = 5;

/** A day's worth of work: planting, watering, harvesting and clearing each cost 1 energy. */
export const ENERGY_PER_DAY = 16;
export const START_COINS = 40;
export const HEARTS = 3;

/** Moisture 0-100 per bed. Watering adds WATER_PER_CAN; each day dries by DRY_PER_DAY. */
export const WATER_PER_CAN = 45;
export const DRY_PER_DAY = 26;
export const DRY_SUNNY = 36;
export const DRY_HEATWAVE = 48;
export const DRY_CLOUDY = 16;
export const RAIN_MOISTURE = 65;

/** A crop only grows on a day its bed is moist at day end; withered after 2 dry days. */
export const WITHER_DRY_DAYS = 2;

export const PALETTE = {
  backdrop: '#2e4a2f',
  sky: '#f7e8c3',
  skyTop: '#fbeecb',
  hill: '#7fae62',
  hillFar: '#a8c98a',
  path: '#d9b380',
  pathEdge: '#b98d5e',
  soil: '#6b4a2f',
  soilWet: '#4e3421',
  soilDry: '#8a6a45',
  bedEdge: '#a9805a',
  leaf: '#3e8f3e',
  leafDark: '#2c6e2c',
  stem: '#4a7a35',
  panel: '#fff8e6',
  panelEdge: '#c9a86a',
  ink: '#2f2a1e',
  muted: '#7a6a4f',
  gold: '#e8a91c',
  coin: '#f2c94c',
  heart: '#e5534b',
  heartEmpty: '#cbb98f',
  water: '#4fc3f7',
  waterDark: '#2b8fc4',
  canRed: '#d9534f',
  canMetal: '#c8ccd2',
  sun: '#f7c948',
  rain: '#7fb8d9',
  title: '#2f5d23',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** 8 seasons, 7 days each. `bonus` names the crop family that season rewards (+50% sell). */
export const SEASONS = [
  { name: 'Spring', year: 1, days: 7, bonus: 'leafy', bonusLabel: 'Leafy +50%', tint: '#bfe3a8' },
  { name: 'Summer', year: 1, days: 7, bonus: 'fruit', bonusLabel: 'Fruit +50%', tint: '#ffd98a' },
  { name: 'Autumn', year: 1, days: 7, bonus: 'root', bonusLabel: 'Roots +50%', tint: '#f2b27a' },
  { name: 'Winter', year: 1, days: 7, bonus: 'hardy', bonusLabel: 'Hardy +50%', tint: '#cfe3f2' },
  { name: 'Spring', year: 2, days: 7, bonus: 'leafy', bonusLabel: 'Leafy +50%', tint: '#bfe3a8' },
  { name: 'Summer', year: 2, days: 7, bonus: 'fruit', bonusLabel: 'Fruit +50%', tint: '#ffd98a' },
  { name: 'Autumn', year: 2, days: 7, bonus: 'root', bonusLabel: 'Roots +50%', tint: '#f2b27a' },
  { name: 'Winter', year: 2, days: 7, bonus: 'hardy', bonusLabel: 'Hardy +50%', tint: '#cfe3f2' },
];
export const SEASON_COUNT = SEASONS.length;

/** Weather rolled each morning. Rain waters every bed; heatwave dries them fast. */
export const WEATHER = [
  { id: 'sunny', label: 'Sunny', weight: 5, dry: DRY_SUNNY },
  { id: 'cloudy', label: 'Cloudy', weight: 3, dry: DRY_CLOUDY },
  { id: 'rain', label: 'Rain', weight: 2, dry: 0 },
  { id: 'heatwave', label: 'Heatwave', weight: 1, dry: DRY_HEATWAVE },
  { id: 'storm', label: 'Storm', weight: 1, dry: 0 },
];

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sunnybank-terraces.best';
