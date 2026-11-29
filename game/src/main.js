// EMBER CLASH — main: game loop, screens, and screenshot staging.
// Screens: 'title' (AI-vs-AI attract mode behind the title) and 'playing'.
// The world itself always runs a real match; the title is an overlay.
// ?shot=cover|play|win|ko&seed=N renders one staged frame and stops.
import { STEP, VIEW } from './config.js';
import { createWorld } from './world.js';
import { draw } from './render.js';
import { Keyboard } from './input.js';
import { createAI, aiVersus } from './ai.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');

const world = createWorld(seed);
const keyboard = new Keyboard();
const audio = createAudio();
const ai1 = createAI(1);
const ai2 = createAI(1);
let screen = 'title';
let now = 0;

function drainEvents() {
  for (const e of world.events) {
    if (e.type === 'hit') audio.sfx('hit');
    else if (e.type === 'block') audio.sfx('block');
    else if (e.type === 'perfect') audio.sfx('perfect');
    else if (e.type === 'special' || e.type === 'projectile') audio.sfx('special');
    // V2: the comeback ignition gets the special sting — it is the
    // loudest state change in the match after the KO bell.
    else if (e.type === 'comeback') audio.sfx('special');
    else if (e.type === 'ko') audio.sfx('ko');
    else if (e.type === 'bell') audio.sfx('bell');
    else if (e.type === 'round') audio.sfx('round');
  }
  world.events.length = 0;
}

function drawFrame() {
  const realPhase = world.phase;
  if (screen === 'title') world.phase = 'title';
  draw(ctx, world, now);
  world.phase = realPhase;
}

function stepGame(in1, in2) {
  world.step(STEP, in1, in2);
  drainEvents();
  now += STEP;
}

if (shot) {
  // Staged screenshot: one deterministic frame, no loop. The title shot
  // draws over the demo; every other shot shows its real phase.
  stageShot(shot, world);
  screen = shot === 'title' ? 'title' : 'playing';
  now = 7.5;
  drawFrame();
  document.title = `EMBER CLASH — shot ${shot}`;
} else {
  world.startMatch();
  let last = performance.now();
  let acc = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      const { p1, p2, ui } = keyboard.poll();
      if (ui.mute) audio.toggleMute();
      if (screen === 'title') {
        const [in1, in2] = aiVersus(world, ai1, ai2, world.rng);
        stepGame(in1, in2);
        if (world.phase === 'matchEnd') world.startMatch();
        if (ui.start) {
          audio.ensure();
          world.startMatch();
          screen = 'playing';
        }
      } else {
        stepGame(p1, p2);
        if (ui.restart || (world.phase === 'matchEnd' && ui.start)) {
          world.startMatch();
        }
        if (ui.demo) screen = 'title';
      }
    }
    drawFrame();
  }
  requestAnimationFrame(frame);
}

// Exposed for play-testing and verification.
window.__game = { world, get screen() { return screen; } };
