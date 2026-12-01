// The 18 upgrades in the Sunnybank shop. Each is bought once (except fertiliser,
// which is a consumable restock) and changes a real rule: water, growth, beds,
// energy, pests, seasons or prices. `effect` is the key the rules read.
export const UPGRADES = [
  { id: 'copper-can', name: 'Copper Can', cost: 25, effect: 'can1', blurb: 'Watering gives +15 moisture.' },
  { id: 'steel-can', name: 'Steel Can', cost: 60, effect: 'can2', needs: 'copper-can', blurb: 'Watering gives +30 moisture.' },
  { id: 'golden-can', name: 'Golden Can', cost: 120, effect: 'can3', needs: 'steel-can', blurb: 'Watering gives +45 moisture.' },
  { id: 'sprinkler', name: 'Sprinkler', cost: 80, effect: 'sprinkler', blurb: 'Waters the driest bed each dawn.' },
  { id: 'drip-lines', name: 'Drip Lines', cost: 90, effect: 'drip', blurb: 'Every bed keeps +10 moisture a day.' },
  { id: 'compost', name: 'Compost Bin', cost: 50, effect: 'compost', blurb: 'Moist crops grow an extra stage-day.' },
  { id: 'fertiliser', name: 'Fertiliser Sack', cost: 30, effect: 'fertiliser', repeat: true, blurb: 'Next 5 plantings start one stage ahead.' },
  { id: 'bed-row-4', name: 'Fourth Bed Row', cost: 70, effect: 'beds4', blurb: 'Adds a fourth row of beds.' },
  { id: 'bed-row-5', name: 'Fifth Bed Row', cost: 140, effect: 'beds5', needs: 'bed-row-4', blurb: 'Adds a fifth row of beds.' },
  { id: 'wheelbarrow', name: 'Wheelbarrow', cost: 55, effect: 'energy', blurb: '+4 energy every day.' },
  { id: 'gloves', name: 'Sturdy Gloves', cost: 35, effect: 'gloves', blurb: 'Clearing pests and weeds is free.' },
  { id: 'scarecrow', name: 'Scarecrow', cost: 40, effect: 'scarecrow', blurb: 'Pests visit half as often.' },
  { id: 'cold-frame', name: 'Cold Frame', cost: 65, effect: 'coldframe', blurb: 'Non-hardy crops grow in Winter too.' },
  { id: 'greenhouse', name: 'Greenhouse', cost: 160, effect: 'greenhouse', needs: 'cold-frame', blurb: 'All crops grow +1 stage-day in Winter.' },
  { id: 'seed-pouch', name: 'Seed Pouch', cost: 45, effect: 'pouch', blurb: 'Seeds cost 20% less.' },
  { id: 'market-stall', name: 'Market Stall', cost: 75, effect: 'stall', blurb: 'Harvests sell for +20%.' },
  { id: 'beehive', name: 'Beehive', cost: 100, effect: 'beehive', blurb: '+1 coin on every harvest.' },
  { id: 'master-trowel', name: 'Master Trowel', cost: 110, effect: 'trowel', blurb: 'Planting costs no energy.' },
];

export function upgradeById(id) {
  for (const up of UPGRADES) if (up.id === id) return up;
  return null;
}

/** Extra moisture one watering gives, from the can upgrades owned. */
export function canBonus(owned) {
  if (owned.has('golden-can')) return 45;
  if (owned.has('steel-can')) return 30;
  if (owned.has('copper-can')) return 15;
  return 0;
}

/** Extra energy each day, from the wheelbarrow. */
export function energyBonus(owned) {
  return owned.has('wheelbarrow') ? 4 : 0;
}

/** How many bed rows the garden has, from the bed upgrades owned. */
export function bedRows(owned) {
  if (owned.has('bed-row-5')) return 5;
  if (owned.has('bed-row-4')) return 4;
  return 3;
}

/** Seed price with the pouch discount applied. */
export function seedCost(crop, owned) {
  return owned.has('seed-pouch') ? Math.max(1, Math.round(crop.seed * 0.8)) : crop.seed;
}
