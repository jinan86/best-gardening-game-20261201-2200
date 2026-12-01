// render.js — everything Sunpetal Hollow draws on its one canvas: the
// garden beds, every crop at every stage of growth, the gardener with
// her watering can, the seed and harvest inventory, the season calendar,
// and the title, shop, season and year screens. All art is drawn with
// canvas shapes in the game's own palette; no images are loaded.

import { CROPS, SEASONS, SEASON_TINTS, cropById, sellPriceNow } from './crops.js';
import {
  PLOT_COLS,
  PLOT_ROWS,
  TOOL_LABELS,
  harvestValue,
  plotView,
  seasonName,
} from './state.js';

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Fixed layout, in canvas pixels. input.js hit-tests against these.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 60 },
  panel: { x: 0, y: 60, w: 236, h: 660 },
  garden: { x: 252, y: 76, w: 1012, h: 524 },
  plotOrigin: { x: 260, y: 84 },
  plotSize: { w: 236, h: 160 },
  plotGap: { x: 12, y: 12 },
  shopButton: { x: 1052, y: 10, w: 82, h: 40 },
  endDayButton: { x: 1144, y: 10, w: 120, h: 40 },
  gardener: { x: 300, y: 700 },
  message: { x: 520, y: 636, w: 744, h: 76 },
};

export function plotRect(col, row) {
  return {
    x: LAYOUT.plotOrigin.x + col * (LAYOUT.plotSize.w + LAYOUT.plotGap.x),
    y: LAYOUT.plotOrigin.y + row * (LAYOUT.plotSize.h + LAYOUT.plotGap.y),
    w: LAYOUT.plotSize.w,
    h: LAYOUT.plotSize.h,
  };
}

export function plotIndexAt(px, py) {
  for (let row = 0; row < PLOT_ROWS; row++) {
    for (let col = 0; col < PLOT_COLS; col++) {
      const r = plotRect(col, row);
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) {
        return row * PLOT_COLS + col;
      }
    }
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'normal') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Short-lived particles: water droplets and harvest sparkles.
const effects = [];
export function spawnDroplets(x, y) {
  for (let i = 0; i < 14; i++) {
    effects.push({
      kind: 'drop',
      x: x - 12 + Math.random() * 40,
      y: y - 6 + Math.random() * 10,
      vy: 2 + Math.random() * 2,
      born: performance.now(),
      life: 500 + Math.random() * 300,
    });
  }
}
export function spawnSparkles(x, y) {
  for (let i = 0; i < 10; i++) {
    effects.push({
      kind: 'spark',
      x: x - 20 + Math.random() * 40,
      y: y - 20 + Math.random() * 40,
      vy: -0.6 - Math.random(),
      born: performance.now(),
      life: 700,
    });
  }
}
function drawEffects(ctx, now) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    const age = now - e.born;
    if (age > e.life) {
      effects.splice(i, 1);
      continue;
    }
    const fade = 1 - age / e.life;
    if (e.kind === 'drop') {
      ctx.fillStyle = `rgba(80, 160, 255, ${0.9 * fade})`;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + (age / e.life) * 26, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255, 210, 63, ${fade})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y + (age / e.life) * -20, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---- top bar: title, coins, the season calendar, shop and end-day ----
function drawTopBar(ctx, state) {
  const tint = SEASON_TINTS[seasonName(state)];
  ctx.fillStyle = '#5d4a2f';
  ctx.fillRect(0, 0, CANVAS_W, 60);
  ctx.fillStyle = tint.accent;
  ctx.fillRect(0, 56, CANVAS_W, 4);

  text(ctx, '☀ Sunpetal Hollow', 16, 32, 26, '#fff3d6', 'left', 'bold');
  text(ctx, `Year ${state.year}`, 268, 32, 16, '#ffd98a');
  // Coins purse.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(352, 30, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6d00';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('c', 352, 31);
  text(ctx, `${state.coins}`, 372, 32, 20, '#fff3d6', 'left', 'bold');

  drawSeasonCalendar(ctx, state, 470, 10);

  // Shop and End Day buttons.
  const shop = LAYOUT.shopButton;
  ctx.fillStyle = '#7a5c2e';
  roundRect(ctx, shop.x, shop.y, shop.w, shop.h, 9);
  ctx.fill();
  text(ctx, '🛒 Shop', shop.x + shop.w / 2, shop.y + 21, 16, '#fff3d6', 'center', 'bold');
  const end = LAYOUT.endDayButton;
  ctx.fillStyle = '#2f6b4f';
  roundRect(ctx, end.x, end.y, end.w, end.h, 9);
  ctx.fill();
  text(ctx, '🌙 End Day', end.x + end.w / 2, end.y + 21, 16, '#ffffff', 'center', 'bold');
}

// The season calendar: the season's name and one cell per day, the
// current day lit up, past days ticked, future days plain.
function drawSeasonCalendar(ctx, state, x, y) {
  const name = seasonName(state);
  const tint = SEASON_TINTS[name];
  text(ctx, name, x, y + 20, 18, '#ffffff', 'left', 'bold');
  const cellW = 46;
  const gap = 5;
  for (let d = 1; d <= 7; d++) {
    const cx = x + 92 + (d - 1) * (cellW + gap);
    const isToday = d === state.day;
    const isPast = d < state.day;
    ctx.fillStyle = isToday ? tint.accent : isPast ? '#4d8a6a' : '#6b5636';
    roundRect(ctx, cx, y + 2, cellW, 38, 7);
    ctx.fill();
    if (isToday) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      roundRect(ctx, cx, y + 2, cellW, 38, 7);
      ctx.stroke();
    }
    text(ctx, `${d}`, cx + cellW / 2, y + 21, 16, isToday ? '#3a2c12' : '#fff3d6', 'center', 'bold');
  }
}

// ---- garden beds and the plants in them ----

function drawPlot(ctx, state, index, now) {
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  const r = plotRect(col, row);
  const plot = state.plots[index];
  const view = plotView(state, index);

  // Soil: damp beds are dark and rich, dry beds pale and cracked.
  const soil = plot.moisture > 0 ? '#6b4a2a' : '#a9804f';
  ctx.fillStyle = soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = plot.moisture > 0 ? '#59391f' : '#96693a';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(r.x + 40 + i * 78, r.y + r.h - 18, 52, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.moisture === 0 && plot.crop) {
    ctx.strokeStyle = 'rgba(60, 35, 10, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x + 30, r.y + 30);
    ctx.lineTo(r.x + 58, r.y + 52);
    ctx.moveTo(r.x + 170, r.y + 24);
    ctx.lineTo(r.x + 196, r.y + 48);
    ctx.stroke();
  }
  if (plot.moisture > 0) {
    ctx.fillStyle = 'rgba(120, 190, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(r.x + r.w - 22, r.y + 20, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!view) {
    text(ctx, 'empty bed', r.x + r.w / 2, r.y + r.h / 2, 14, 'rgba(255, 240, 210, 0.5)', 'center');
    return;
  }
  drawPlant(ctx, view, r.x + r.w / 2, r.y + r.h - 26, now);
  // Growth pips: one dot per day still needed, filled as it grows.
  for (let i = 0; i < view.needed; i++) {
    ctx.fillStyle = i < plot.progress ? '#8fe388' : 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2 - ((view.needed - 1) * 9) + i * 18, r.y + r.h - 10, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (view.ready) {
    const pulse = 1 + Math.sin(now / 300) * 0.12;
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + 22);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd23f';
    roundRect(ctx, -34, -12, 68, 24, 12);
    ctx.fill();
    ctx.restore();
    text(ctx, 'READY!', r.x + r.w / 2, r.y + 22, 13, '#3a2c12', 'center', 'bold');
  } else if (plot.thirsty) {
    text(ctx, '💧 thirsty', r.x + r.w / 2, r.y + 22, 13, '#bfe3ff', 'center', 'bold');
  }
}

// One plant, drawn from its crop and stage. Stage 0 is a sprout, 1 a
// young shoot, 2 a budding plant, 3 the full ripe crop, each crop with
// its own shape and colours so it reads at a glance.
function drawPlant(ctx, view, cx, baseY, now) {
  const { crop, stage } = view;
  const leaf = crop.leaf;
  const fruit = crop.fruit;
  const sway = Math.sin(now / 700 + cx) * (stage >= 2 ? 2 : 1);

  ctx.strokeStyle = '#3e7d32';
  ctx.lineWidth = stage === 0 ? 3 : 5;
  ctx.lineCap = 'round';
  if (stage === 0) {
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 14);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(cx - 7, baseY - 14, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 7, baseY - 14, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const height = stage === 1 ? 34 : stage === 2 ? 52 : 66;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - height / 2, cx + sway, baseY - height);
  ctx.stroke();
  ctx.fillStyle = leaf;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * 13, baseY - height * 0.45, 13, 6, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    if (stage >= 2) {
      ctx.beginPath();
      ctx.ellipse(cx + side * 11, baseY - height * 0.75, 10, 5, side * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const topX = cx + sway;
  const topY = baseY - height;
  if (stage === 2) {
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.arc(topX, topY - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Stage 3: the ripe crop, drawn per kind.
  if (crop.id === 'moonradish') {
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 12, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9c8ff';
    ctx.beginPath();
    ctx.ellipse(cx - 7, baseY - 16, 7, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'sunpetal') {
    ctx.fillStyle = fruit;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(topX + Math.cos(a) * 13, topY - 8 + Math.sin(a) * 13, 8, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a5a18';
    ctx.beginPath();
    ctx.arc(topX, topY - 8, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'dewmelon') {
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.ellipse(cx - 8, baseY - 16, 24, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f7d2f';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 8 + i * 12, baseY - 32);
      ctx.quadraticCurveTo(cx - 8 + i * 14, baseY - 16, cx - 8 + i * 12, baseY - 2);
      ctx.stroke();
    }
  } else if (crop.id === 'frostturnip') {
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 14, 18, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - 6, baseY - 20, 6, 4, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'winterberry') {
    ctx.fillStyle = leaf;
    for (const [ox, oy, rr] of [[-12, -8, 13], [12, -8, 13], [0, -20, 14]]) {
      ctx.beginPath();
      ctx.arc(cx + ox, baseY + oy, rr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = fruit;
    for (const [ox, oy] of [[-12, -14], [10, -24], [2, -8], [16, -6], [-4, -28]]) {
      ctx.beginPath();
      ctx.arc(cx + ox, baseY + oy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Mira the gardener, standing at the garden's edge with her watering
// can in hand — the can is always in hand, whatever tool is selected.
function drawGardener(ctx, state, now) {
  const g = LAYOUT.gardener;
  const bob = Math.sin(now / 500) * 1.5;
  ctx.save();
  ctx.translate(g.x, g.y + bob);
  // Straw hat.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(0, -66, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -68, 14, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c94f4f';
  ctx.fillRect(-14, -70, 28, 5);
  // Head and smile.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -54, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.arc(-4.5, -56, 1.8, 0, Math.PI * 2);
  ctx.arc(4.5, -56, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -50, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Apron body.
  ctx.fillStyle = '#4da34d';
  roundRect(ctx, -15, -42, 30, 42, 8);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, -15, -42, 30, 12, 8);
  ctx.fill();
  // Arms reaching to the can.
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -34);
  ctx.lineTo(16, -22);
  ctx.moveTo(10, -34);
  ctx.lineTo(24, -26);
  ctx.stroke();
  drawWateringCan(ctx, 34, -30, 1);
  // Boots.
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(-14, -4, 12, 5);
  ctx.fillRect(2, -4, 12, 5);
  ctx.restore();
  text(ctx, 'Mira', g.x, g.y + 14, 13, '#5d4a2f', 'center', 'bold');
}

// A watering can, drawn at (x, y) with its spout pointing left-down.
export function drawWateringCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4a90d9';
  roundRect(ctx, -14, -12, 30, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#3570b0';
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.lineTo(-30, 4);
  ctx.lineTo(-27, 10);
  ctx.lineTo(-12, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fb8e8';
  ctx.beginPath();
  ctx.arc(-30, 6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3570b0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(18, -2, 10, -1.2, 1.2);
  ctx.stroke();
  ctx.fillStyle = '#d9ecff';
  ctx.fillRect(-6, -16, 14, 4);
  ctx.restore();
}

// The cursor tool: the can follows the mouse while watering is chosen,
// the trowel and basket do the same for their tools.
function drawCursorTool(ctx, state, mouse, now) {
  if (!mouse.inside) return;
  if (state.tool === 'water') {
    drawWateringCan(ctx, mouse.x + 16, mouse.y - 6, 1.15);
  } else if (state.tool === 'plant') {
    ctx.save();
    ctx.translate(mouse.x + 10, mouse.y - 4);
    ctx.rotate(0.6);
    ctx.fillStyle = '#8a6d3b';
    ctx.fillRect(-3, -14, 6, 26);
    ctx.fillStyle = '#b8c4cc';
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.lineTo(8, -14);
    ctx.lineTo(0, -30);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(mouse.x + 10, mouse.y - 4);
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.restore();
  }
}

// ---- left panel: tools, seed inventory, harvest basket ----

const TOOL_ROWS = [
  { tool: 'water', y: 96 },
  { tool: 'plant', y: 142 },
  { tool: 'harvest', y: 188 },
];
const SEED_ROWS_Y = 268;
const HARVEST_ROWS_Y = 508;

export function toolButtonRect(tool) {
  const row = TOOL_ROWS.find((t) => t.tool === tool);
  return { x: 12, y: row.y, w: 212, h: 40 };
}
export function seedRowRect(cropId) {
  const i = CROPS.findIndex((c) => c.id === cropId);
  return { x: 12, y: SEED_ROWS_Y + i * 40, w: 212, h: 36 };
}
export function sellButtonRect() {
  return { x: 12, y: 666, w: 212, h: 40 };
}

function drawLeftPanel(ctx, state, mouse) {
  const p = LAYOUT.panel;
  ctx.fillStyle = '#efe3c8';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#d9c69a';
  ctx.fillRect(p.w - 4, p.y, 4, p.h);

  text(ctx, 'TOOLS  (1 / 2 / 3)', 16, 84, 13, '#7a5c2e', 'left', 'bold');
  for (const { tool, y } of TOOL_ROWS) {
    const selected = state.tool === tool;
    const hovered = mouse.inside && mouse.x >= 12 && mouse.x < 224 && mouse.y >= y && mouse.y < y + 40;
    ctx.fillStyle = selected ? '#2f6b4f' : hovered ? '#d9c69a' : '#fbf4e0';
    roundRect(ctx, 12, y, 212, 40, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 2.5;
      roundRect(ctx, 12, y, 212, 40, 8);
      ctx.stroke();
    }
    const icon = tool === 'water' ? '💧' : tool === 'plant' ? '🌱' : '🧺';
    text(ctx, `${icon} ${TOOL_LABELS[tool]}`, 24, y + 21, 15, selected ? '#ffffff' : '#3a2c12', 'left', 'bold');
  }

  text(ctx, 'SEEDS  (click to pick)', 16, 254, 13, '#7a5c2e', 'left', 'bold');
  CROPS.forEach((crop, i) => {
    const y = SEED_ROWS_Y + i * 40;
    const selected = state.selectedSeed === crop.id;
    const count = state.seeds[crop.id] ?? 0;
    const hovered = mouse.inside && mouse.x >= 12 && mouse.x < 224 && mouse.y >= y && mouse.y < y + 36;
    ctx.fillStyle = selected ? '#fff3d6' : hovered ? '#e6d6ae' : '#fbf4e0';
    roundRect(ctx, 12, y, 212, 36, 7);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#2f6b4f';
      ctx.lineWidth = 2;
      roundRect(ctx, 12, y, 212, 36, 7);
      ctx.stroke();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(28, y + 18, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(28, y + 18, 8, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, crop.name, 44, y + 19, 14, '#3a2c12', 'left', 'bold');
    text(ctx, `×${count}`, 210, y + 19, 14, count > 0 ? '#3a2c12' : '#b09a7a', 'right');
    if (crop.season === seasonName(state)) {
      text(ctx, '★', 196, y + 9, 11, '#e8a800');
    }
  });

  text(ctx, 'HARVEST BASKET', 16, 496, 13, '#7a5c2e', 'left', 'bold');
  CROPS.forEach((crop, i) => {
    const y = HARVEST_ROWS_Y + i * 30;
    const count = state.harvest[crop.id] ?? 0;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(28, y + 13, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, 44, y + 14, 13, '#3a2c12');
    text(ctx, `×${count}`, 130, y + 14, 13, count > 0 ? '#3a2c12' : '#b09a7a', 'right');
    text(ctx, `${sellPriceNow(crop, seasonName(state))}c`, 210, y + 14, 13, '#7a5c2e', 'right');
  });
  const value = harvestValue(state);
  const sell = sellButtonRect();
  const hasAnything = value > 0;
  ctx.fillStyle = hasAnything ? '#e8a800' : '#c9b48a';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 9);
  ctx.fill();
  text(ctx, hasAnything ? `Sell All — ${value}c` : 'Sell All', sell.x + sell.w / 2, sell.y + 21, 16, '#3a2c12', 'center', 'bold');
}

// ---- bottom bar: Mira, the day's message, and the keys ----

function drawBottomBar(ctx, state, now) {
  drawGardener(ctx, state, now);
  const m = LAYOUT.message;
  text(ctx, state.message, m.x, m.y + 16, 16, '#3a2c12');
  text(
    ctx,
    'Keys: 1 water · 2 trowel · 3 basket · A–E seeds · Space End Day · S shop · M sound · H help',
    m.x,
    m.y + 44,
    13,
    '#7a5c2e',
  );
  const season = seasonName(state);
  const favourites = CROPS.filter((c) => c.season === season).map((c) => c.name);
  text(ctx, `${season} loves ${favourites.join(' + ')} — faster growth, +50% sale price.`, m.x, m.y + 66, 13, '#2f6b4f');
}

// ---- overlays: title, shop, help, season card, year card ----

function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(30, 22, 10, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function card(ctx, x, y, w, h) {
  ctx.fillStyle = '#fff8e6';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#2f6b4f';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
}

function drawTitle(ctx, state, now) {
  dimScreen(ctx);
  card(ctx, 290, 110, 700, 470);
  text(ctx, '☀ Sunpetal Hollow ☀', 640, 170, 44, '#2f6b4f', 'center', 'bold');
  text(ctx, 'A little gardening game in four seasons', 640, 212, 18, '#7a5c2e', 'center');
  text(ctx, 'Plant seeds · Water them · Watch them grow', 640, 262, 18, '#3a2c12', 'center');
  text(ctx, 'Harvest ripe crops · Sell them · Buy more seeds', 640, 292, 18, '#3a2c12', 'center');
  text(ctx, 'In-season crops grow a day faster, give 2 fruit', 640, 322, 18, '#3a2c12', 'center');
  text(ctx, 'and sell for half as much again. Plan your beds!', 640, 348, 18, '#3a2c12', 'center');
  const pulse = 0.75 + Math.sin(now / 350) * 0.25;
  ctx.fillStyle = `rgba(47, 107, 79, ${pulse})`;
  roundRect(ctx, 490, 400, 300, 56, 12);
  ctx.fill();
  text(ctx, 'Click or press Enter to start', 640, 429, 20, '#ffffff', 'center', 'bold');
  text(ctx, 'Mouse + keyboard · No downloads · Your garden saves nothing online', 640, 500, 14, '#7a5c2e', 'center');
  text(ctx, 'Made fresh for the make.fun gardening bounty', 640, 530, 14, '#7a5c2e', 'center');
}

function drawShop(ctx, state) {
  dimScreen(ctx);
  card(ctx, 330, 90, 620, 540);
  text(ctx, '🛒 Seed Shop', 640, 130, 30, '#2f6b4f', 'center', 'bold');
  text(ctx, `Coins: ${state.coins}c — seeds are yours to keep`, 640, 162, 15, '#7a5c2e', 'center');
  CROPS.forEach((crop, i) => {
    const y = 196 + i * 74;
    ctx.fillStyle = i % 2 === 0 ? '#f3ead0' : '#fff8e6';
    roundRect(ctx, 360, y, 560, 64, 10);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(388, y + 32, 14, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, 414, y + 20, 18, '#3a2c12', 'left', 'bold');
    text(ctx, crop.blurb, 414, y + 44, 13, '#7a5c2e');
    const inSeason = crop.season === seasonName(state);
    text(ctx, inSeason ? `★ ${crop.season} favourite` : crop.season, 700, y + 20, 13, inSeason ? '#e8a800' : '#7a5c2e', 'right');
    text(ctx, `${crop.seedPrice}c / seed`, 700, y + 44, 14, '#3a2c12', 'right', 'bold');
    for (const [label, count, bx] of [['+1', 1, 736], ['+5', 5, 800]]) {
      ctx.fillStyle = '#2f6b4f';
      roundRect(ctx, bx, y + 14, 52, 36, 8);
      ctx.fill();
      text(ctx, label, bx + 26, y + 33, 15, '#ffffff', 'center', 'bold');
    }
    text(ctx, `own ${state.seeds[crop.id] ?? 0}`, 876, y + 33, 13, '#7a5c2e', 'right');
  });
  text(ctx, 'Click a price to buy · Esc / S / ✕ to close', 640, 600, 14, '#7a5c2e', 'center');
}

function drawHelp(ctx) {
  dimScreen(ctx);
  card(ctx, 340, 130, 600, 440);
  text(ctx, 'How to play', 640, 172, 30, '#2f6b4f', 'center', 'bold');
  const lines = [
    '1. Pick a seed in the left panel, then click a bed to plant it.',
    '2. Take the watering can (key 1) and click the bed to water it.',
    '3. Press Space or End Day: watered plants grow overnight.',
    '4. When a plant shows READY, take the basket (key 3) and click it.',
    '5. Sell the harvest, buy more seeds, and mind the seasons:',
    '   in-season crops grow faster, yield 2 fruit and sell for +50%.',
    '6. Each season lasts 7 days; a year is 4 seasons. Rain waters',
    '   every bed for free. Dry plants wait — they never die.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 220 + i * 34, 16, '#3a2c12', 'center'));
  text(ctx, 'Click anywhere or press H to close', 640, 520, 14, '#7a5c2e', 'center');
}

function drawSeasonCard(ctx, state) {
  dimScreen(ctx);
  card(ctx, 340, 180, 600, 340);
  text(ctx, `${SEASONS[state.seasonIndex]} has arrived!`, 640, 240, 34, '#2f6b4f', 'center', 'bold');
  text(ctx, state.seasonMessage, 640, 292, 17, '#3a2c12', 'center');
  text(ctx, `Day 1 of 7 · Year ${state.year} · Coins ${state.coins}c`, 640, 330, 16, '#7a5c2e', 'center');
  ctx.fillStyle = '#2f6b4f';
  roundRect(ctx, 520, 380, 240, 52, 12);
  ctx.fill();
  text(ctx, 'Keep gardening →', 640, 407, 19, '#ffffff', 'center', 'bold');
}

function drawYearCard(ctx, state) {
  dimScreen(ctx);
  card(ctx, 300, 140, 680, 440);
  text(ctx, `Year ${state.year} complete!`, 640, 200, 36, '#2f6b4f', 'center', 'bold');
  text(ctx, `Coins: ${state.coins}c   ·   Harvested: ${state.harvestedTotal}   ·   Earned: ${state.earned}c`, 640, 256, 18, '#3a2c12', 'center');
  text(ctx, `Planted ${state.stats.planted} · Watered ${state.stats.watered} · Sold ${state.stats.sold}`, 640, 292, 16, '#7a5c2e', 'center');
  text(ctx, `Final score: ${state.coins + harvestValue(state)}`, 640, 340, 24, '#2f6b4f', 'center', 'bold');
  ctx.fillStyle = '#2f6b4f';
  roundRect(ctx, 480, 400, 320, 56, 12);
  ctx.fill();
  text(ctx, 'Start Year ' + (state.year + 1) + ' →', 640, 429, 19, '#ffffff', 'center', 'bold');
  text(ctx, 'or press R to play the year again from scratch', 640, 500, 14, '#7a5c2e', 'center');
}

// ---- the frame: background, beds, panel, bar, cursor, overlays ----

export function drawGame(ctx, state, mouse, now) {
  const tint = SEASON_TINTS[seasonName(state)];
  ctx.fillStyle = tint.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Garden lawn with a soft path and a few flowers for cheer.
  ctx.fillStyle = tint.grass;
  ctx.fillRect(LAYOUT.garden.x - 8, LAYOUT.garden.y - 8, LAYOUT.garden.w + 16, LAYOUT.garden.h + 16);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(300 + i * 210, 640 + (i % 2) * 30, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Winter dusts the lawn white.
  if (seasonName(state) === 'Winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(LAYOUT.garden.x - 8, LAYOUT.garden.y - 8, LAYOUT.garden.w + 16, LAYOUT.garden.h + 16);
  }

  for (let i = 0; i < 12; i++) drawPlot(ctx, state, i, now);
  drawLeftPanel(ctx, state, mouse);
  drawTopBar(ctx, state);
  drawBottomBar(ctx, state, now);
  drawEffects(ctx, now);

  if (state.screen === 'title') drawTitle(ctx, state, now);
  else if (state.shopOpen) drawShop(ctx, state);
  else if (state.helpOpen) drawHelp(ctx);
  else if (state.screen === 'season') drawSeasonCard(ctx, state);
  else if (state.screen === 'year') drawYearCard(ctx, state);

  if (state.screen === 'play' && !state.shopOpen && !state.helpOpen) {
    drawCursorTool(ctx, state, mouse, now);
  }
}
