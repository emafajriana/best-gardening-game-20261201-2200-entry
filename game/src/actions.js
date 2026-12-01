// The rules of play: planting, watering, harvesting, clearing, and the shop.
// Every action answers at once and spends energy; the day ends cleanly with End Day.
import { DRY_CLOUDY, ENERGY_PER_DAY, RAIN_MOISTURE, SEASONS, WATER_PER_CAN } from './config.js';
import { cropById, growthStage, sellPrice } from './crops.js';
import { canBonus, energyBonus, seedCost, upgradeById } from './upgrades.js';
import { checkFeats } from './feats.js';
import { bedRows } from './upgrades.js';
import { BEDS } from './config.js';
import { makeBed } from './state.js';
import { weightedPick } from './random.js';
import { WEATHER } from './config.js';

export function setMessage(state, text, seconds = 2.5) {
  state.message = text;
  state.messageTimer = seconds;
}

function spendEnergy(state, amount) {
  if (state.energy < amount) {
    setMessage(state, 'Out of energy — end the day to rest.');
    return false;
  }
  state.energy -= amount;
  return true;
}

function refreshFeats(state) {
  const stats = state.stats;
  stats.earned = state.earned;
  stats.score = state.score;
  stats.upgradesOwned = state.upgrades.size;
  const fresh = checkFeats(stats, state.feats);
  if (fresh.length > 0) {
    setMessage(state, `Feat unlocked: ${fresh.length} new! Press F to see them.`, 3);
  }
  return fresh;
}

/** Plant the selected seed in a bed. Fertiliser starts it one stage ahead. */
export function plantSeed(state, index) {
  const bed = state.beds[index];
  if (!bed) return false;
  if (bed.crop) {
    setMessage(state, 'That bed is already planted.');
    return false;
  }
  const crop = cropById(state.selectedSeed);
  if (!crop) return false;
  if ((state.seeds[crop.id] ?? 0) <= 0) {
    setMessage(state, `No ${crop.name} seeds left — buy more in the shop (B).`);
    return false;
  }
  const free = state.upgrades.has('master-trowel');
  if (!free && !spendEnergy(state, 1)) return false;
  state.seeds[crop.id] -= 1;
  bed.crop = crop.id;
  bed.grown = state.fertiliserLeft > 0 ? 1 : 0;
  if (state.fertiliserLeft > 0) state.fertiliserLeft -= 1;
  bed.moisture = Math.max(bed.moisture, 40);
  bed.dryDays = 0;
  bed.pest = false;
  bed.weed = false;
  state.stats.planted += 1;
  state.stats.cropsGrown.add(crop.id);
  if (state.beds.every((b) => b.crop)) state.stats.fullGarden = true;
  setMessage(state, `Planted ${crop.name} — ${crop.days} days to ripen.`);
  refreshFeats(state);
  return true;
}

/** Water a bed: moisture rises and the can's upgrades add more. */
export function waterBed(state, index) {
  const bed = state.beds[index];
  if (!bed) return false;
  if (bed.moisture >= 100) {
    setMessage(state, 'That bed is soaked already.');
    return false;
  }
  if (!spendEnergy(state, 1)) return false;
  const amount = WATER_PER_CAN + canBonus(state.upgrades);
  bed.moisture = Math.min(100, bed.moisture + amount);
  bed.sparkle = 0.6;
  setMessage(state, `Watered — moisture ${Math.round(bed.moisture)}%.`);
  return true;
}

/** Harvest a ripe crop: it sells at once for coins and score. */
export function harvestBed(state, index) {
  const bed = state.beds[index];
  if (!bed || !bed.crop) return false;
  const crop = cropById(bed.crop);
  if (growthStage(crop, bed.grown) < 4) {
    setMessage(state, `${crop.name} is not ripe yet — give it time.`);
    return false;
  }
  if (bed.pest) {
    setMessage(state, 'Aphids! Clear the pests first (tool 4).');
    return false;
  }
  if (!spendEnergy(state, 1)) return false;
  const season = SEASONS[state.season];
  const price = sellPrice(crop, season, state.upgrades.has('market-stall')) + (state.upgrades.has('beehive') ? 1 : 0);
  state.coins += price;
  state.score += price;
  state.earned += price;
  state.harvest[crop.id] = (state.harvest[crop.id] ?? 0) + 1;
  state.stats.harvested += 1;
  state.dayHarvests += 1;
  if (crop.family === season.bonus) state.stats.bonusSold += 1;
  if (crop.multi) {
    state.stats.multiHarvests += 1;
    bed.grown = Math.max(0, crop.days - 2);
    setMessage(state, `${crop.name} sold for ${price} coins — it will fruit again!`);
  } else {
    bed.crop = null;
    bed.grown = 0;
    setMessage(state, `${crop.name} sold for ${price} coins.`);
  }
  if (state.dayHarvests > state.stats.bestDayHarvest) state.stats.bestDayHarvest = state.dayHarvests;
  refreshFeats(state);
  return true;
}

/** Clear pests or weeds from a bed (free with Sturdy Gloves). */
export function clearBed(state, index) {
  const bed = state.beds[index];
  if (!bed) return false;
  if (!bed.pest && !bed.weed && bed.crop === null) {
    setMessage(state, 'Nothing to clear here.');
    return false;
  }
  if (!bed.pest && !bed.weed) {
    setMessage(state, 'This bed is healthy — nothing to clear.');
    return false;
  }
  const free = state.upgrades.has('gloves');
  if (!free && !spendEnergy(state, 1)) return false;
  if (bed.pest) state.stats.pestsCleared += 1;
  if (bed.weed) state.stats.pestsCleared += 1;
  bed.pest = false;
  bed.weed = false;
  setMessage(state, 'Cleared — the bed can breathe again.');
  refreshFeats(state);
  return true;
}

/** Buy seeds from the shop. */
export function buySeeds(state, cropId, count) {
  const crop = cropById(cropId);
  if (!crop) return false;
  const price = seedCost(crop, state.upgrades) * count;
  if (state.coins < price) {
    setMessage(state, `Not enough coins — ${count} ${crop.name} seeds cost ${price}.`);
    return false;
  }
  state.coins -= price;
  state.seeds[crop.id] = (state.seeds[crop.id] ?? 0) + count;
  setMessage(state, `Bought ${count} ${crop.name} seeds for ${price} coins.`);
  return true;
}

/** Buy an upgrade once (fertiliser restocks instead). */
export function buyUpgrade(state, upgradeId) {
  const up = upgradeById(upgradeId);
  if (!up) return false;
  if (up.needs && !state.upgrades.has(up.needs)) {
    setMessage(state, `Needs ${upgradeById(up.needs).name} first.`);
    return false;
  }
  if (state.upgrades.has(up.id) && !up.repeat) {
    setMessage(state, `${up.name} is already yours.`);
    return false;
  }
  if (state.coins < up.cost) {
    setMessage(state, `Not enough coins — ${up.name} costs ${up.cost}.`);
    return false;
  }
  state.coins -= up.cost;
  if (up.effect === 'fertiliser') {
    state.fertiliserLeft += 5;
    setMessage(state, 'Fertiliser stocked — next 5 plantings start a stage ahead.');
  } else {
    state.upgrades.add(up.id);
    if (up.effect === 'beds4' || up.effect === 'beds5') {
      const rows = bedRows(state.upgrades);
      const want = rows * BEDS.cols;
      while (state.beds.length < want) state.beds.push(makeBed());
      state.rows = rows;
    }
    setMessage(state, `${up.name} bought — ${up.blurb}`);
  }
  refreshFeats(state);
  return true;
}

/** Roll tomorrow's weather and set it for the new day. */
export function rollWeather(state) {
  const picked = weightedPick(state.random, WEATHER);
  state.weather = { id: picked.id, label: picked.label, dry: picked.dry };
  return state.weather;
}

/**
 * End the day: moisture carries, crops grow on moist beds, rain waters for free,
 * pests and weeds may arrive, withered crops cost a heart, then the calendar moves.
 * Returns a summary the day-end panel shows.
 */
export function endDay(state) {
  const season = SEASONS[state.season];
  const weather = state.weather ?? { id: 'sunny', label: 'Sunny', dry: DRY_CLOUDY };
  let grown = 0;
  let withered = 0;
  let rainedOn = 0;
  let harvestedReady = 0;

  for (const bed of state.beds) {
    if (weather.id === 'rain' || weather.id === 'storm') {
      bed.moisture = Math.min(100, bed.moisture + RAIN_MOISTURE);
      if (bed.crop) rainedOn += 1;
    } else {
      let dry = weather.dry;
      if (state.upgrades.has('drip')) dry = Math.max(0, dry - 10);
      bed.moisture = Math.max(0, bed.moisture - dry);
    }
    if (state.upgrades.has('sprinkler') && bed.moisture < 30) {
      bed.moisture = Math.min(100, bed.moisture + 30);
    }
    if (!bed.crop) continue;
    const crop = cropById(bed.crop);
    const winter = season.name === 'Winter';
    const canGrow = !winter || crop.hardy || state.upgrades.has('cold-frame');
    if (bed.moisture > 0 && canGrow && !bed.weed) {
      let gain = 1;
      if (state.upgrades.has('compost')) gain += 1;
      if (winter && state.upgrades.has('greenhouse')) gain += 1;
      bed.grown += gain;
      grown += 1;
    }
    if (bed.moisture <= 0) {
      bed.dryDays += 1;
      if (bed.dryDays >= 2) {
        bed.crop = null;
        bed.grown = 0;
        bed.dryDays = 0;
        withered += 1;
      }
    } else {
      bed.dryDays = 0;
    }
    if (bed.crop && growthStage(crop, bed.grown) >= 4) harvestedReady += 1;
  }

  if (weather.id === 'rain' && rainedOn >= 6) state.stats.rainWatered = Math.max(state.stats.rainWatered, rainedOn);

  // A pest left uncleared on a bed overnight eats a heart at dawn. Count them
  // BEFORE tonight's new pests arrive: a pest that arrived last night has not
  // had a morning to be cleared yet, so it must not bite already.
  let pestBites = 0;
  for (const bed of state.beds) {
    if (bed.pest && bed.crop) pestBites += 1;
  }
  // Pests and weeds arrive overnight; the scarecrow halves the chance.
  const pestChance = state.upgrades.has('scarecrow') ? 0.08 : 0.15;
  const weedChance = 0.11;
  for (const bed of state.beds) {
    if (!bed.crop) continue;
    if (!bed.pest && state.random() < pestChance) bed.pest = true;
    if (!bed.weed && state.random() < weedChance) bed.weed = true;
  }
  let heartsLost = 0;
  if (withered > 0) heartsLost += 1;
  if (pestBites >= 3) heartsLost += 1;
  if (heartsLost > 0) state.hearts = Math.max(0, state.hearts - heartsLost);

  const summary = {
    weather: weather.label,
    grown,
    withered,
    rainedOn,
    harvestedReady,
    heartsLost,
    season: season.name,
    day: state.day,
  };
  state.daySummary = summary;
  state.dayHarvests = 0;
  state.energy = ENERGY_PER_DAY + energyBonus(state.upgrades);
  state.energyMax = state.energy;

  // Count today's withers before the calendar moves, so the last day of a
  // season still counts against its clean-season feats.
  if (withered > 0) state.seasonWithered += withered;

  // Move the calendar: next day, next season, or the end of the game.
  state.day += 1;
  if (state.day > season.days) {
    state.day = 1;
    state.season += 1;
    state.stats.seasonsDone += 1;
    if (state.seasonWithered === 0) state.stats.seasonClean = true;
    if (season.name === 'Winter' && state.seasonWithered === 0) state.stats.winterClean = true;
    state.seasonWithered = 0;
    if (state.season >= SEASONS.length) {
      state.over = true;
      state.won = state.hearts > 0;
      refreshFeats(state);
      return summary;
    }
  }
  rollWeather(state);
  refreshFeats(state);
  if (state.hearts <= 0) {
    state.over = true;
    state.won = false;
  }
  return summary;
}
