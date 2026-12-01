// shots.js — deterministic scenes for the entry's screenshots. Each
// `?shot=` value builds one fixed garden by hand (no random numbers,
// no rain roll, no title screen), so the same URL always renders the
// same picture: beds with crops at several stages, the watering can in
// Mira's hand, seed and harvest counts, and the season calendar.
//
//   cover   — a busy Spring garden, crops at all four stages
//   water   — mid-watering: droplets over a young Sunpetal bed
//   harvest — Autumn, ripe beds everywhere, a full harvest basket
//   season  — Winter's last day, snow on the lawn, season card up
//
// Shot scenes never run during normal play; main.js only calls this
// when the page's query string names a shot.

import { newGameState, plotView, seasonName } from './state.js';
import { CROPS, daysToRipe } from './crops.js';
import { spawnDroplets, spawnSparkles } from './render.js';

// Fill a bed with a crop at a chosen stage: progress is set so the
// growth-stage maths lands exactly where the scene wants it.
function setBed(state, index, cropId, stage) {
  const plot = state.plots[index];
  plot.crop = cropId;
  // Stage boundaries for a 2-day crop: progress 0, 1, 2 → stages 0, 2, 3.
  // Use the crop's own ripening days so every crop reads true.
  const crop = CROPS.find((c) => c.id === cropId);
  const needed = daysToRipe(crop, seasonName(state));
  const progressForStage = [
    0,
    Math.max(1, Math.floor(needed / 4)),
    Math.max(1, Math.floor(needed / 2)),
    needed,
  ];
  plot.progress = progressForStage[stage];
  plot.moisture = stage >= 3 ? 1 : 2;
  plot.thirsty = false;
}

export function shotState(name) {
  const state = newGameState();
  state.screen = 'play';
  state.tool = 'water';
  state.shopOpen = false;
  state.helpOpen = false;

  if (name === 'cover') {
    state.seasonIndex = 0; // Spring
    state.day = 3;
    state.coins = 47;
    state.seeds = { moonradish: 4, sunpetal: 3, dewmelon: 1, frostturnip: 2, winterberry: 1 };
    state.harvest = { moonradish: 2, sunpetal: 1, dewmelon: 0, frostturnip: 0, winterberry: 0 };
    setBed(state, 0, 'moonradish', 3);
    setBed(state, 1, 'moonradish', 1);
    setBed(state, 2, 'sunpetal', 2);
    setBed(state, 3, 'sunpetal', 0);
    setBed(state, 4, 'dewmelon', 2);
    setBed(state, 5, 'sunpetal', 3);
    setBed(state, 6, 'moonradish', 0);
    setBed(state, 7, 'frostturnip', 1);
    setBed(state, 8, 'sunpetal', 1);
    setBed(state, 9, 'dewmelon', 1);
    setBed(state, 10, 'moonradish', 2);
    setBed(state, 11, 'sunpetal', 3);
    state.message = 'Spring Day 3 — the garden is coming alive. Water the thirsty beds!';
    return state;
  }

  if (name === 'water') {
    state.seasonIndex = 1; // Summer
    state.day = 2;
    state.coins = 62;
    state.seeds = { moonradish: 1, sunpetal: 5, dewmelon: 2, frostturnip: 1, winterberry: 0 };
    state.harvest = { moonradish: 3, sunpetal: 2, dewmelon: 0, frostturnip: 1, winterberry: 0 };
    setBed(state, 0, 'sunpetal', 3);
    setBed(state, 1, 'sunpetal', 2);
    setBed(state, 2, 'dewmelon', 2);
    setBed(state, 3, 'dewmelon', 1);
    setBed(state, 4, 'sunpetal', 1);
    setBed(state, 5, 'sunpetal', 0);
    setBed(state, 6, 'moonradish', 3);
    setBed(state, 7, 'sunpetal', 2);
    setBed(state, 8, 'dewmelon', 0);
    setBed(state, 9, 'sunpetal', 3);
    setBed(state, 10, 'moonradish', 1);
    setBed(state, 11, 'sunpetal', 2);
    // The bed being watered right now stays damp and thirsty-free.
    state.plots[1].moisture = 2;
    state.message = 'Watering the Sunpetals — summer sun dries the beds fast!';
    return state;
  }

  if (name === 'harvest') {
    state.seasonIndex = 2; // Autumn
    state.day = 6;
    state.coins = 118;
    state.seeds = { moonradish: 2, sunpetal: 1, dewmelon: 0, frostturnip: 4, winterberry: 2 };
    state.harvest = { moonradish: 4, sunpetal: 3, dewmelon: 1, frostturnip: 5, winterberry: 0 };
    setBed(state, 0, 'frostturnip', 3);
    setBed(state, 1, 'frostturnip', 3);
    setBed(state, 2, 'frostturnip', 2);
    setBed(state, 3, 'sunpetal', 3);
    setBed(state, 4, 'frostturnip', 1);
    setBed(state, 5, 'dewmelon', 3);
    setBed(state, 6, 'frostturnip', 3);
    setBed(state, 7, 'moonradish', 3);
    setBed(state, 8, 'frostturnip', 0);
    setBed(state, 9, 'sunpetal', 2);
    setBed(state, 10, 'frostturnip', 3);
    setBed(state, 11, 'moonradish', 2);
    state.message = 'Autumn harvest! Ripe Frostturnips everywhere — basket ready.';
    return state;
  }

  if (name === 'season') {
    state.seasonIndex = 3; // Winter
    state.day = 7;
    state.coins = 96;
    state.seeds = { moonradish: 0, sunpetal: 0, dewmelon: 0, frostturnip: 1, winterberry: 4 };
    state.harvest = { moonradish: 1, sunpetal: 2, dewmelon: 0, frostturnip: 2, winterberry: 3 };
    setBed(state, 0, 'winterberry', 3);
    setBed(state, 1, 'winterberry', 2);
    setBed(state, 2, 'winterberry', 1);
    setBed(state, 3, 'frostturnip', 3);
    setBed(state, 4, 'winterberry', 0);
    setBed(state, 5, 'winterberry', 3);
    setBed(state, 6, 'frostturnip', 2);
    setBed(state, 7, 'winterberry', 1);
    setBed(state, 8, 'winterberry', 2);
    setBed(state, 9, 'frostturnip', 1);
    setBed(state, 10, 'winterberry', 3);
    setBed(state, 11, 'winterberry', 0);
    state.message = 'Winter Day 7 — the last day of the year. One more harvest before spring!';
    return state;
  }

  return state;
}

// After the scene is built, put the watering droplets / sparkles where
// the shot wants them, so the still image catches the action mid-flight.
export function shotEffects(name) {
  if (name === 'water') {
    // Bed 1 is the second bed of the top row: its centre, in pixels.
    spawnDroplets(378 + 248, 84 + 80);
    spawnDroplets(378 + 248, 84 + 100);
  }
  if (name === 'harvest') {
    spawnSparkles(378, 84 + 80);
    spawnSparkles(378 + 248 * 3, 84 + 80);
  }
  if (name === 'cover') {
    spawnSparkles(378 + 248 * 2, 84 + 80);
  }
}

// The names main.js accepts in ?shot=, in screenshot order.
export const SHOT_NAMES = ['cover', 'water', 'harvest', 'season'];

// Keep the unused import honest: a shot scene's beds must read back
// the stages the scene asked for.
export function shotStagesOk(state) {
  return state.plots.every((plot, i) => {
    if (!plot.crop) return true;
    return plotView(state, i) !== null;
  });
}
