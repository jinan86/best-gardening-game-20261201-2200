// crops.js — every plant Sunpetal Hollow grows: its look, its schedule,
// its price, and the season that rewards it. All names, colours and
// numbers here are the game's own; nothing is borrowed from another game.

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

export const SEASON_TINTS = {
  Spring: { sky: '#bfe8c9', grass: '#8fce7e', accent: '#ff8fb3' },
  Summer: { sky: '#ffe9a8', grass: '#7cc46a', accent: '#ffcf3f' },
  Autumn: { sky: '#ffd9a0', grass: '#c9a45e', accent: '#ff7a3c' },
  Winter: { sky: '#dfeef7', grass: '#a8c8b8', accent: '#7fb8e8' },
};

// One entry per crop. days = watered days to ripen out of season;
// in its favourite season a crop ripens one day sooner and sells for
// half as much again, and gives a second fruit at harvest.
export const CROPS = [
  {
    id: 'moonradish',
    name: 'Moonradish',
    season: 'Spring',
    days: 2,
    seedPrice: 3,
    sellPrice: 9,
    leaf: '#7ec850',
    fruit: '#f2ecff',
    blurb: 'Quick and pale, loves the spring rain.',
  },
  {
    id: 'sunpetal',
    name: 'Sunpetal',
    season: 'Summer',
    days: 3,
    seedPrice: 5,
    sellPrice: 15,
    leaf: '#4da34d',
    fruit: '#ffd23f',
    blurb: 'A golden face that turns to follow the sun.',
  },
  {
    id: 'dewmelon',
    name: 'Dewmelon',
    season: 'Summer',
    days: 5,
    seedPrice: 10,
    sellPrice: 32,
    leaf: '#3e8f3e',
    fruit: '#5ec25e',
    blurb: 'Slow, heavy and sweet; worth the wait.',
  },
  {
    id: 'frostturnip',
    name: 'Frostturnip',
    season: 'Autumn',
    days: 3,
    seedPrice: 6,
    sellPrice: 17,
    leaf: '#8a6fd6',
    fruit: '#b388ff',
    blurb: 'Purple roots that sweeten in autumn chill.',
  },
  {
    id: 'winterberry',
    name: 'Winterberry',
    season: 'Winter',
    days: 4,
    seedPrice: 9,
    sellPrice: 26,
    leaf: '#2f6b4f',
    fruit: '#e63946',
    blurb: 'Red berries bright against the snow.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

// Days of watering a crop needs before it is ripe, in this season.
export function daysToRipe(crop, seasonName) {
  const inSeason = crop.season === seasonName;
  return Math.max(1, crop.days - (inSeason ? 1 : 0));
}

// What one harvested fruit sells for right now.
export function sellPriceNow(crop, seasonName) {
  const inSeason = crop.season === seasonName;
  return inSeason ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
}

// How many fruits one ripe plant gives right now.
export function harvestYield(crop, seasonName) {
  return crop.season === seasonName ? 2 : 1;
}

// Growth stage 0..3 from watered-day progress against the days needed.
export function growthStage(progress, needed) {
  if (progress >= needed) return 3;
  return Math.min(3, Math.floor((progress / needed) * 4));
}

// How many days one season lasts, and how many seasons one year holds.
export const DAYS_PER_SEASON = 7;
export const SEASONS_PER_YEAR = 4;

// Short label for the calendar strip, e.g. "Spring · Day 3".
export function seasonDayLabel(seasonName, dayInSeason) {
  return `${seasonName} · Day ${dayInSeason}`;
}
