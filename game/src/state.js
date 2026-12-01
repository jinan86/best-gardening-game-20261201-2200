// state.js — the garden's whole state and every rule that changes it:
// planting, watering, growing overnight, harvesting, buying, selling,
// and the turn of days and seasons. No drawing lives here, only rules.

import {
  CROPS,
  DAYS_PER_SEASON,
  SEASONS,
  SEASONS_PER_YEAR,
  cropById,
  daysToRipe,
  growthStage,
  harvestYield,
  sellPriceNow,
} from './crops.js';

export const PLOT_COLS = 4;
export const PLOT_ROWS = 3;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS;

export const TOOLS = ['water', 'plant', 'harvest'];
export const TOOL_LABELS = { water: 'Watering Can', plant: 'Trowel', harvest: 'Basket' };

// A fresh garden: some starter coins and seeds, twelve empty beds,
// Spring day one, and the watering can already in hand.
export function newGameState() {
  return {
    screen: 'title', // title | play | season | year
    coins: 30,
    earned: 0,
    harvestedTotal: 0,
    year: 1,
    seasonIndex: 0,
    day: 1,
    tool: 'water',
    selectedSeed: 'moonradish',
    seeds: { moonradish: 3, sunpetal: 2, dewmelon: 0, frostturnip: 0, winterberry: 0 },
    harvest: { moonradish: 0, sunpetal: 0, dewmelon: 0, frostturnip: 0, winterberry: 0 },
    plots: Array.from({ length: PLOT_COUNT }, () => ({
      crop: null, // crop id or null
      progress: 0, // watered days grown so far
      moisture: 0, // 0 dry, 1 damp, 2 wet — carries between days
      thirsty: false, // went a whole day without water
    })),
    message: 'Welcome to Sunpetal Hollow! Pick a seed, plant it, water it.',
    lastRain: false,
    seasonMessage: '',
    shopOpen: false,
    helpOpen: false,
    muted: false,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0 },
  };
}

export function seasonName(state) {
  return SEASONS[state.seasonIndex];
}

// What a plot shows: null when empty, else its crop, stage and readiness.
export function plotView(state, index) {
  const plot = state.plots[index];
  if (!plot.crop) return null;
  const crop = cropById(plot.crop);
  const needed = daysToRipe(crop, seasonName(state));
  return {
    crop,
    stage: growthStage(plot.progress, needed),
    ready: plot.progress >= needed,
    needed,
    moisture: plot.moisture,
    thirsty: plot.thirsty,
  };
}

// Plant the selected seed in an empty bed. Returns true when it worked.
export function plantSeed(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.crop) return false;
  const id = state.selectedSeed;
  if ((state.seeds[id] ?? 0) <= 0) {
    state.message = `No ${cropById(id).name} seeds left — buy more in the Shop.`;
    return false;
  }
  state.seeds[id] -= 1;
  plot.crop = id;
  plot.progress = 0;
  plot.moisture = 0;
  plot.thirsty = false;
  state.stats.planted += 1;
  state.message = `${cropById(id).name} planted. Water it so it can grow!`;
  return true;
}

// Water a bed: moisture tops up to wet (2) and carries into the next day.
export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return false;
  if (plot.moisture >= 2) {
    state.message = 'That bed is already soaked.';
    return false;
  }
  plot.moisture = 2;
  plot.thirsty = false;
  state.stats.watered += 1;
  state.message = plot.crop
    ? `Watered the ${cropById(plot.crop).name}. It will grow tonight.`
    : 'Watered an empty bed. Plant a seed here!';
  return true;
}

// Pick a ripe plant: its fruit joins the harvest basket.
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop) return false;
  const view = plotView(state, index);
  if (!view.ready) {
    state.message = `${view.crop.name} is not ripe yet — stage ${view.stage + 1} of 4.`;
    return false;
  }
  const count = harvestYield(view.crop, seasonName(state));
  state.harvest[view.crop.id] += count;
  state.harvestedTotal += count;
  state.stats.harvested += count;
  state.plots[index] = { crop: null, progress: 0, moisture: plot.moisture, thirsty: false };
  state.message =
    count > 1
      ? `Harvested ${count} ${view.crop.name} — in-season bonus! Sell them for coins.`
      : `Harvested 1 ${view.crop.name}. Sell it for coins.`;
  return true;
}

// Buy seeds in the shop. count is 1 or 5; returns how many were bought.
export function buySeeds(state, cropId, count) {
  const crop = cropById(cropId);
  const affordable = Math.min(count, Math.floor(state.coins / crop.seedPrice));
  if (affordable <= 0) {
    state.message = `Not enough coins for ${crop.name} seeds (${crop.seedPrice}c each).`;
    return 0;
  }
  state.coins -= affordable * crop.seedPrice;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + affordable;
  state.message = `Bought ${affordable} ${crop.name} seed${affordable > 1 ? 's' : ''} for ${affordable * crop.seedPrice}c.`;
  return affordable;
}

// Sell the whole harvest basket at today's prices (season bonus included).
export function sellHarvest(state) {
  let total = 0;
  let items = 0;
  for (const crop of CROPS) {
    const count = state.harvest[crop.id] ?? 0;
    if (count > 0) {
      total += count * sellPriceNow(crop, seasonName(state));
      items += count;
      state.harvest[crop.id] = 0;
    }
  }
  if (items === 0) {
    state.message = 'Nothing to sell — harvest a ripe crop first.';
    return 0;
  }
  state.coins += total;
  state.earned += total;
  state.stats.sold += items;
  state.message = `Sold ${items} harvest for ${total}c. Coins: ${state.coins}c.`;
  return total;
}

// Total value of the harvest basket right now, without selling it.
export function harvestValue(state) {
  let total = 0;
  for (const crop of CROPS) {
    total += (state.harvest[crop.id] ?? 0) * sellPriceNow(crop, seasonName(state));
  }
  return total;
}

// End the day: watered crops grow one step, moisture dries by one, rain
// may soak every bed, and the calendar moves on. Returns what happened.
export function endDay(state, rollRain = () => Math.random() < 0.25) {
  const season = seasonName(state);
  let grew = 0;
  let thirstyCount = 0;
  const rain = rollRain();
  for (const plot of state.plots) {
    if (rain) plot.moisture = 2;
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    const needed = daysToRipe(crop, season);
    if (plot.moisture > 0 && plot.progress < needed) {
      plot.progress += 1;
      plot.moisture -= 1;
      plot.thirsty = false;
      grew += 1;
    } else if (plot.moisture > 0) {
      plot.moisture -= 1;
      plot.thirsty = false;
    } else {
      plot.thirsty = true;
      thirstyCount += 1;
    }
  }
  state.lastRain = rain;
  state.day += 1;
  if (state.day > DAYS_PER_SEASON) {
    state.day = 1;
    state.seasonIndex += 1;
    if (state.seasonIndex >= SEASONS_PER_YEAR) {
      state.seasonIndex = SEASONS_PER_YEAR - 1;
      state.screen = 'year';
      state.seasonMessage = '';
      state.message = 'The year is complete!';
      return { grew, thirstyCount, rain, seasonChanged: true, yearDone: true };
    }
    state.screen = 'season';
    state.seasonMessage = `${SEASONS[state.seasonIndex]} has arrived! ${seasonBonusLine(state)}`;
    state.message = state.seasonMessage;
    return { grew, thirstyCount, rain, seasonChanged: true, yearDone: false };
  }
  const bits = [];
  if (rain) bits.push('Rain soaked every bed');
  if (grew > 0) bits.push(`${grew} plant${grew > 1 ? 's' : ''} grew`);
  if (thirstyCount > 0) bits.push(`${thirstyCount} thirsty — water them!`);
  state.message = bits.length > 0 ? `${bits.join('. ')}.` : 'A quiet night. Nothing grew — water your beds!';
  return { grew, thirstyCount, rain, seasonChanged: false, yearDone: false };
}

// One line about the new season's favourite crops, for the season card.
export function seasonBonusLine(state) {
  const name = SEASONS[state.seasonIndex];
  const favourites = CROPS.filter((c) => c.season === name).map((c) => c.name);
  return `${favourites.join(' and ')} grow a day faster and sell for half as much again.`;
}

// Start the next season after the season card, or the next year after
// the year card. The garden, coins and baskets all carry over.
export function continueAfterSeason(state) {
  state.screen = 'play';
  state.seasonMessage = '';
}

export function startNextYear(state) {
  state.year += 1;
  state.seasonIndex = 0;
  state.day = 1;
  state.screen = 'play';
  state.seasonMessage = '';
  state.message = `Year ${state.year} begins — Spring again, fresh chances.`;
}

// Final score: coins in hand plus the basket's value.
export function finalScore(state) {
  return state.coins + harvestValue(state);
}
