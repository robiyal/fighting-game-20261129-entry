// EMBER CLASH — shots: deterministic screenshot staging behind ?shot=.
// Each scene plays the real rules forward from a fresh world with the real
// AI on both sides, from a fixed seed, so the same seed always gives the
// same frame. No hand-placed poses: what you see is what a short game
// really looks like.
import { STEP } from './config.js';
import { createAI, aiVersus } from './ai.js';

const MAX_FRAMES = 60 * 450;

function runUntil(world, stopAt, maxFrames) {
  const ai1 = createAI(1);
  const ai2 = createAI(1);
  let frames = 0;
  while (frames < maxFrames) {
    const [in1, in2] = aiVersus(world, ai1, ai2, world.rng);
    world.step(STEP, in1, in2);
    frames += 1;
    const hit = world.events.some((e) => e.type === 'hit' || e.type === 'heavy' || e.type === 'perfect');
    world.events.length = 0;
    if (stopAt(world, frames, hit)) return frames;
  }
  return frames;
}

function settle(world, frames) {
  const ai1 = createAI(1);
  const ai2 = createAI(1);
  for (let i = 0; i < frames; i += 1) {
    const [in1, in2] = aiVersus(world, ai1, ai2, world.rng);
    world.step(STEP, in1, in2);
    world.events.length = 0;
  }
}

// Set `world` to the named scene and return the phase to draw.
export function stageShot(name, world) {
  world.reset();
  world.startMatch();
  if (name === 'cover') {
    // Dense mid-fight clash: stop a few frames after the first clean hit.
    runUntil(world, (w, f, hit) => hit && f > 60, 60 * 30);
    settle(world, 4);
    return { phase: 'fight' };
  }
  if (name === 'play') {
    // A later exchange, visibly different from the cover: both fighters
    // hurt, meters half full, round 2 if the first round already ended.
    runUntil(world, (w, f) => f > 60 * 18, 60 * 25);
    runUntil(world, (w, f, hit) => hit && Math.min(w.fighters[0].hp, w.fighters[1].hp) < 75, 60 * 40);
    settle(world, 6);
    return { phase: 'fight' };
  }
  if (name === 'win') {
    // A round decided: K.O. banner or time-up, winner named.
    runUntil(world, (w) => w.phase === 'roundEnd', 60 * 200);
    return { phase: 'roundEnd' };
  }
  if (name === 'ko') {
    // The match decided: champion banner + rematch prompt.
    runUntil(world, (w) => w.phase === 'matchEnd', MAX_FRAMES);
    return { phase: 'matchEnd' };
  }
  // Any other name is the title screen over the live demo.
  runUntil(world, (w, f) => f > 60 * 6, 60 * 10);
  return { phase: 'title' };
}
