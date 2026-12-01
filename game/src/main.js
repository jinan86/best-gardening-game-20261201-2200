// main.js — Sunpetal Hollow's entry point: it finds the canvas, owns
// the game state, runs the animation loop, and wires mouse and keyboard
// into input.js. A `?shot=` query string loads a deterministic scene
// instead of the title screen, for the entry's screenshots.

import { newGameState } from './state.js';
import { CANVAS_H, CANVAS_W, drawGame } from './render.js';
import { handleClick, handleKey } from './input.js';
import { SHOT_NAMES, shotEffects, shotState } from './shots.js';
import { setMuted } from './audio.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shot = SHOT_NAMES.includes(shotName) ? shotName : null;

const state = shot ? shotState(shot) : newGameState();
if (shot) shotEffects(shot);

const mouse = { x: 0, y: 0, inside: false };

// The canvas is drawn at a fixed 1280x720 and scaled by CSS to fit
// the window; translate page pixels back to canvas pixels for clicks.
function toCanvas(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = toCanvas(event.clientX, event.clientY);
  mouse.x = p.x;
  mouse.y = p.y;
  mouse.inside = true;
});
canvas.addEventListener('pointerleave', () => {
  mouse.inside = false;
});
canvas.addEventListener('pointerdown', (event) => {
  const p = toCanvas(event.clientX, event.clientY);
  mouse.x = p.x;
  mouse.y = p.y;
  mouse.inside = true;
  handleClick(state, { x: p.x, y: p.y, inside: true });
});

window.addEventListener('keydown', (event) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
  handleKey(state, event.key);
});

// Keep the mouse hidden over the canvas: the game draws its own tool
// (the watering can, the trowel, the basket) at the pointer instead.
canvas.style.cursor = 'none';

function frame(now) {
  drawGame(ctx, state, mouse, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for the maker's own playtest: the headless browser
// reads the state and drives clicks through it, nothing more. It is
// not a cheat, a network call or a saved game — just the live state.
window.__sunpetal = {
  state,
  mouse,
  shot,
  version: 'sunpetal-hollow-1.0.0',
};
