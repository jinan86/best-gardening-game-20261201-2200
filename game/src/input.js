// input.js — mouse and keyboard for Sunpetal Hollow. Clicks are
// hit-tested against the layout render.js draws: the tool buttons and
// seed rows in the left panel, the twelve beds, the shop and End Day
// buttons, and the modal cards. Keys mirror the same actions so the
// whole game plays from the keyboard too.

import { CROPS, cropById } from './crops.js';
import {
  LAYOUT,
  plotIndexAt,
  seedRowRect,
  sellButtonRect,
  spawnDroplets,
  spawnSparkles,
  toolButtonRect,
} from './render.js';
import {
  TOOLS,
  buySeeds,
  continueAfterSeason,
  endDay,
  finalScore,
  harvestPlot,
  harvestValue,
  newGameState,
  plantSeed,
  sellHarvest,
  startNextYear,
  waterPlot,
} from './state.js';
import { setMuted, sfx } from './audio.js';

function inside(mouse, r) {
  return mouse.x >= r.x && mouse.x < r.x + r.w && mouse.y >= r.y && mouse.y < r.y + r.h;
}

// Shop buy buttons: one per crop, +1 at x 736 and +5 at x 800.
function shopBuyAt(state, mouse) {
  for (let i = 0; i < CROPS.length; i++) {
    const y = 196 + i * 74;
    if (mouse.y >= y + 14 && mouse.y < y + 50) {
      if (mouse.x >= 736 && mouse.x < 788) return { crop: CROPS[i], count: 1 };
      if (mouse.x >= 800 && mouse.x < 852) return { crop: CROPS[i], count: 5 };
    }
  }
  return null;
}

// One click, in canvas pixels. Returns 'start' when the click began
// the game from the title, so main.js can start the loop's audio.
export function handleClick(state, mouse) {
  if (state.screen === 'title') {
    state.screen = 'play';
    state.message = 'Pick a seed on the left, plant it in a bed, then water it.';
    sfx.dayEnd();
    return 'start';
  }
  if (state.screen === 'season') {
    continueAfterSeason(state);
    sfx.click();
    return null;
  }
  if (state.screen === 'year') {
    startNextYear(state);
    sfx.season();
    return null;
  }
  if (state.helpOpen) {
    state.helpOpen = false;
    sfx.click();
    return null;
  }
  if (state.shopOpen) {
    const buy = shopBuyAt(state, mouse);
    if (buy) {
      const bought = buySeeds(state, buy.crop.id, buy.count);
      if (bought > 0) sfx.coin();
      else sfx.error();
      return null;
    }
    state.shopOpen = false;
    sfx.click();
    return null;
  }

  // Top bar buttons.
  if (inside(mouse, LAYOUT.shopButton)) {
    state.shopOpen = true;
    sfx.click();
    return null;
  }
  if (inside(mouse, LAYOUT.endDayButton)) {
    return endDayClick(state);
  }

  // Left panel: tools, then seeds, then Sell All.
  for (const tool of TOOLS) {
    if (inside(mouse, toolButtonRect(tool))) {
      state.tool = tool;
      state.message = `${tool === 'water' ? 'Watering can' : tool === 'plant' ? 'Trowel' : 'Basket'} in hand.`;
      sfx.click();
      return null;
    }
  }
  for (const crop of CROPS) {
    if (inside(mouse, seedRowRect(crop.id))) {
      state.selectedSeed = crop.id;
      state.tool = 'plant';
      state.message = `${crop.name} selected — ${crop.blurb} (${crop.seedPrice}c a seed, sells ${crop.sellPrice}c.)`;
      sfx.click();
      return null;
    }
  }
  if (inside(mouse, sellButtonRect())) {
    const total = sellHarvest(state);
    if (total > 0) sfx.coin();
    else sfx.error();
    return null;
  }

  // The beds themselves: the selected tool decides what a click does.
  const index = plotIndexAt(mouse.x, mouse.y);
  if (index >= 0) return bedClick(state, index, mouse);
  return null;
}

// A click on a bed: water it, plant the selected seed, or harvest it.
function bedClick(state, index, mouse) {
  const plot = state.plots[index];
  if (state.tool === 'water') {
    if (waterPlot(state, index)) {
      spawnDroplets(mouse.x, mouse.y);
      sfx.water();
    } else {
      sfx.error();
    }
  } else if (state.tool === 'plant') {
    if (!plot.crop && (state.seeds[state.selectedSeed] ?? 0) <= 0) {
      state.message = `No ${cropById(state.selectedSeed).name} seeds left — buy more in the Shop.`;
      sfx.error();
    } else if (plantSeed(state, index)) {
      spawnSparkles(mouse.x, mouse.y);
      sfx.plant();
    } else {
      sfx.error();
    }
  } else if (state.tool === 'harvest') {
    if (harvestPlot(state, index)) {
      spawnSparkles(mouse.x, mouse.y);
      sfx.harvest();
    } else {
      sfx.error();
    }
  }
  return null;
}

// End Day: grow the garden, roll the rain, and open the season or
// year card when the calendar turns over.
function endDayClick(state) {
  const result = endDay(state, () => Math.random() < 0.25);
  if (result.yearDone) sfx.season();
  else if (result.seasonChanged) sfx.season();
  else sfx.dayEnd();
  return null;
}

// One key press. Space / Enter ends the day (or starts the game);
// digits pick tools; A–E pick seeds; S opens the shop; M mutes.
export function handleKey(state, key) {
  const k = key.toLowerCase();
  if (state.screen === 'title' && (k === 'enter' || k === ' ')) {
    state.screen = 'play';
    state.message = 'Pick a seed on the left, plant it in a bed, then water it.';
    sfx.dayEnd();
    return 'start';
  }
  if (state.screen === 'season' && (k === 'enter' || k === ' ')) {
    continueAfterSeason(state);
    sfx.click();
    return null;
  }
  if (state.screen === 'year') {
    if (k === 'enter' || k === ' ') {
      startNextYear(state);
      sfx.season();
    } else if (k === 'r') {
      const fresh = newGameState();
      fresh.screen = 'play';
      Object.assign(state, fresh);
      sfx.dayEnd();
    }
    return null;
  }
  if (k === 'm') {
    state.muted = !state.muted;
    setMuted(state.muted);
    state.message = state.muted ? 'Sound off.' : 'Sound on.';
    return null;
  }
  if (k === 'h' || k === 'escape') {
    if (state.shopOpen) state.shopOpen = false;
    else state.helpOpen = !state.helpOpen;
    sfx.click();
    return null;
  }
  if (state.shopOpen || state.helpOpen) return null;
  if (k === 's') {
    state.shopOpen = true;
    sfx.click();
    return null;
  }
  if (k === ' ' || k === 'enter') {
    return endDayClick(state);
  }
  if (k === '1' || k === '2' || k === '3') {
    state.tool = TOOLS[Number(k) - 1];
    state.message = `${state.tool === 'water' ? 'Watering can' : state.tool === 'plant' ? 'Trowel' : 'Basket'} in hand.`;
    sfx.click();
    return null;
  }
  const seedKeys = ['a', 'b', 'c', 'd', 'e'];
  const seedIndex = seedKeys.indexOf(k);
  if (seedIndex >= 0 && seedIndex < CROPS.length) {
    state.selectedSeed = CROPS[seedIndex].id;
    state.tool = 'plant';
    const crop = CROPS[seedIndex];
    state.message = `${crop.name} selected — ${crop.blurb}`;
    sfx.click();
  }
  return null;
}

// The score the year card shows, for the playtest harness.
export function currentScore(state) {
  return finalScore(state);
}
export { harvestValue };
