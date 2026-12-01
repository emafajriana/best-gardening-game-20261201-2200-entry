// The 22 feats of Sunnybank Terraces. Each has a stable id, a name, and a line the
// player sees when it unlocks. `check` reads the game's lifetime stats and returns
// true when the feat is earned; the game calls it after every action and day end.
export const FEATS = [
  { id: 'first-sprout', name: 'First Sprout', blurb: 'Plant your first seed.' },
  { id: 'first-harvest', name: 'First Harvest', blurb: 'Harvest your first crop.' },
  { id: 'first-100', name: 'First Hundred', blurb: 'Earn 100 coins in total.' },
  { id: 'first-500', name: 'Market Regular', blurb: 'Earn 500 coins in total.' },
  { id: 'first-1000', name: 'Terrace Tycoon', blurb: 'Earn 1,000 coins in total.' },
  { id: 'harvest-25', name: 'Basketful', blurb: 'Harvest 25 crops.' },
  { id: 'harvest-100', name: 'Century Harvest', blurb: 'Harvest 100 crops.' },
  { id: 'all-crops', name: 'Green Thumb', blurb: 'Grow all 20 crops at least once.' },
  { id: 'multi-10', name: 'Ever-Bearing', blurb: 'Harvest 10 times from multi-harvest crops.' },
  { id: 'full-garden', name: 'Full Garden', blurb: 'Have every bed planted at once.' },
  { id: 'perfect-day', name: 'Perfect Day', blurb: 'Harvest 5 crops in a single day.' },
  { id: 'spring-done', name: 'Spring Complete', blurb: 'Finish your first Spring.' },
  { id: 'year-one', name: 'Year One Done', blurb: 'Finish all four seasons of year one.' },
  { id: 'winter-survivor', name: 'Winter Survivor', blurb: 'Finish a Winter with no withered crop.' },
  { id: 'no-wither', name: 'Unwithered', blurb: 'Finish a whole season with no withered crop.' },
  { id: 'pest-patrol', name: 'Pest Patrol', blurb: 'Clear 10 pests or weeds.' },
  { id: 'rain-saver', name: 'Rain Saver', blurb: 'Let rain water 6 beds in one day.' },
  { id: 'bonus-master', name: 'Season Bonus Master', blurb: 'Sell 10 season-bonus crops.' },
  { id: 'upgrades-5', name: 'Tool Shed', blurb: 'Own 5 upgrades.' },
  { id: 'upgrades-all', name: 'Fully Equipped', blurb: 'Own all 18 upgrades.' },
  { id: 'score-2000', name: 'Two Thousand', blurb: 'Reach a score of 2,000.' },
  { id: 'eight-seasons', name: 'Eight Seasons', blurb: 'Play all eight seasons to the end.' },
];

export function checkFeats(stats, earned) {
  const newly = [];
  const has = (id) => earned.has(id);
  const give = (id) => { if (!has(id)) { earned.add(id); newly.push(id); } };
  if (stats.planted > 0) give('first-sprout');
  if (stats.harvested > 0) give('first-harvest');
  if (stats.earned >= 100) give('first-100');
  if (stats.earned >= 500) give('first-500');
  if (stats.earned >= 1000) give('first-1000');
  if (stats.harvested >= 25) give('harvest-25');
  if (stats.harvested >= 100) give('harvest-100');
  if (stats.cropsGrown.size >= 20) give('all-crops');
  if (stats.multiHarvests >= 10) give('multi-10');
  if (stats.fullGarden) give('full-garden');
  if (stats.bestDayHarvest >= 5) give('perfect-day');
  if (stats.seasonsDone >= 1 && stats.firstSeason === 'Spring') give('spring-done');
  if (stats.seasonsDone >= 4) give('year-one');
  if (stats.winterClean) give('winter-survivor');
  if (stats.seasonClean) give('no-wither');
  if (stats.pestsCleared >= 10) give('pest-patrol');
  if (stats.rainWatered >= 6) give('rain-saver');
  if (stats.bonusSold >= 10) give('bonus-master');
  if (stats.upgradesOwned >= 5) give('upgrades-5');
  if (stats.upgradesOwned >= 18) give('upgrades-all');
  if (stats.score >= 2000) give('score-2000');
  if (stats.seasonsDone >= 8) give('eight-seasons');
  return newly;
}

export function featById(id) {
  for (const feat of FEATS) if (feat.id === id) return feat;
  return null;
}
