// The 20 crops of Sunnybank Terraces. Each crop pays off on its own schedule:
// `days` is how many moist days it needs to ripen, `multi` crops keep fruiting after
// the first harvest, `family` is what the season bonus rewards, and `hardy` crops
// still grow in Winter. `art` picks the shape the renderer draws at every stage.
export const CROPS = [
  { id: 'radish', name: 'Radish', days: 2, seed: 2, sell: 6, family: 'root', multi: false, hardy: false, art: 'radish', blurb: 'Fast and peppery.' },
  { id: 'lettuce', name: 'Lettuce', days: 3, seed: 3, sell: 8, family: 'leafy', multi: false, hardy: false, art: 'lettuce', blurb: 'Crisp spring leaves.' },
  { id: 'pea', name: 'Pea Shoot', days: 3, seed: 3, sell: 9, family: 'leafy', multi: true, hardy: false, art: 'pea', blurb: 'Pods keep coming.' },
  { id: 'onion', name: 'Spring Onion', days: 3, seed: 2, sell: 7, family: 'leafy', multi: false, hardy: true, art: 'onion', blurb: 'Mild, all year.' },
  { id: 'carrot', name: 'Carrot', days: 4, seed: 3, sell: 11, family: 'root', multi: false, hardy: false, art: 'carrot', blurb: 'Sweet from deep soil.' },
  { id: 'basil', name: 'Basil', days: 4, seed: 4, sell: 12, family: 'leafy', multi: true, hardy: false, art: 'basil', blurb: 'Cut and it regrows.' },
  { id: 'strawberry', name: 'Strawberry', days: 5, seed: 6, sell: 16, family: 'fruit', multi: true, hardy: false, art: 'strawberry', blurb: 'Summer in a berry.' },
  { id: 'cucumber', name: 'Cucumber', days: 5, seed: 5, sell: 14, family: 'fruit', multi: false, hardy: false, art: 'cucumber', blurb: 'Cool and crunchy.' },
  { id: 'bean', name: 'Runner Bean', days: 5, seed: 5, sell: 15, family: 'fruit', multi: true, hardy: false, art: 'bean', blurb: 'Climbs and keeps giving.' },
  { id: 'sunflower', name: 'Sunflower', days: 5, seed: 4, sell: 13, family: 'leafy', multi: false, hardy: false, art: 'sunflower', blurb: 'Turns to face the sun.' },
];
export const CROPS_TAIL = [
  { id: 'tomato', name: 'Tomato', days: 6, seed: 6, sell: 18, family: 'fruit', multi: true, hardy: false, art: 'tomato', blurb: 'The terrace classic.' },
  { id: 'zucchini', name: 'Zucchini', days: 6, seed: 6, sell: 17, family: 'fruit', multi: false, hardy: false, art: 'zucchini', blurb: 'Big harvest, big appetite.' },
  { id: 'potato', name: 'Potato', days: 6, seed: 4, sell: 15, family: 'root', multi: false, hardy: true, art: 'potato', blurb: 'Quiet, reliable, buried.' },
  { id: 'broccoli', name: 'Broccoli', days: 6, seed: 5, sell: 16, family: 'leafy', multi: false, hardy: true, art: 'broccoli', blurb: 'A little green tree.' },
  { id: 'kale', name: 'Winter Kale', days: 6, seed: 5, sell: 17, family: 'hardy', multi: true, hardy: true, art: 'kale', blurb: 'Loves the cold.' },
  { id: 'corn', name: 'Sweetcorn', days: 7, seed: 7, sell: 21, family: 'fruit', multi: false, hardy: false, art: 'corn', blurb: 'Tall as the gardener.' },
  { id: 'cabbage', name: 'Cabbage', days: 7, seed: 6, sell: 20, family: 'leafy', multi: false, hardy: true, art: 'cabbage', blurb: 'A dense green globe.' },
  { id: 'pepper', name: 'Pepper', days: 7, seed: 7, sell: 22, family: 'fruit', multi: true, hardy: false, art: 'pepper', blurb: 'Sweet, then sweeter.' },
  { id: 'aubergine', name: 'Aubergine', days: 8, seed: 8, sell: 26, family: 'fruit', multi: false, hardy: false, art: 'aubergine', blurb: 'Slow, glossy, worth it.' },
  { id: 'pumpkin', name: 'Pumpkin', days: 8, seed: 9, sell: 30, family: 'root', multi: false, hardy: false, art: 'pumpkin', blurb: 'The autumn showpiece.' },
];

export const ALL_CROPS = [...CROPS, ...CROPS_TAIL];

export function cropById(id) {
  for (const crop of ALL_CROPS) if (crop.id === id) return crop;
  return null;
}

/** Sell price of one harvest, with the season bonus and the market-stall upgrade applied. */
export function sellPrice(crop, season, stallBonus) {
  let price = crop.sell;
  if (crop.family === season.bonus) price = Math.round(price * 1.5);
  if (stallBonus) price = Math.round(price * 1.2);
  return price;
}

/** Growth stages 0-4: seed, sprout, growing, mature, ready. */
export function growthStage(crop, grownDays) {
  if (grownDays <= 0) return 0;
  const frac = grownDays / crop.days;
  if (frac < 0.25) return 1;
  if (frac < 0.55) return 2;
  if (frac < 1) return 3;
  return 4;
}
