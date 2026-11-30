// EMBER CLASH — shots: deterministic screenshot staging behind ?shot=.
// Each scene plays the real rules forward from a fresh world with the real
// AI on both sides, from a fixed seed, so the same seed always gives the
// same frame. No hand-placed poses: what you see is what a short game
// really looks like.
//
// V3 "DUEL SINEMATIK": every shot is frozen AT a real impact. The cover is
// no longer a posed poster (V2's fixed silhouettes never showed a hit
// landing — the R2 lesson: a poster can read as "not a fighting game").
// Instead the cover plays to the first clean hit and stops 2 frames in,
// inside the hitstop freeze: attacker extended, defender recoiling, the
// impact frame (speed lines + burst + BRAK!/DUAR!) live at the real impact
// point, HUD counting down, HP already chipped. The play shot is the same
// idea one round later, with a fighter BURNING. The win shot keeps the
// KO blow's impact echo behind the K.O.! banner (world.js refreshes
// impactFx with a 1.2s life on a KO).
import { STEP, COMEBACK_HP } from './config.js';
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
    // V3: only a CLEAN hit ('hit' = damage landed) counts — a perfect
    // block ('perfect') freezes on a block, not on a hit landing on a
    // body, and the cover/play frame must show a strike CONNECTING with
    // the defender recoiling. ('heavy' is never emitted by world.js.)
    const hit = world.events.some((e) => e.type === 'hit');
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
    // V3 impact cover: a real fight played forward to the first clean
    // hit, frozen 2 frames in — still inside the hitstop freeze, so the
    // impact frame (speed lines + burst + onomatopoeia) is at full
    // strength and the strike pose + recoil are exactly as played.
    runUntil(world, (w, f, hit) => hit && f > 60, 60 * 30);
    settle(world, 2);
    return { phase: 'fight' };
  }
  if (name === 'play') {
    // A late-round exchange with a fighter BURNING (V2): run until a
    // fighter drops under COMEBACK_HP and a hit lands, so the shot shows
    // the flame aura + MEMBARA! meter + low health bar — frozen 2 frames
    // after the hit, inside the hitstop, with the impact frame live.
    // If the round ends first, fall back to a plain mid-fight moment
    // (never a roundEnd shot).
    runUntil(world, (w, f) => f > 60 * 18, 60 * 25);
    runUntil(world, (w, f, hit) => hit && Math.min(w.fighters[0].hp, w.fighters[1].hp) < COMEBACK_HP, 60 * 50);
    if (world.phase !== 'fight') {
      world.reset();
      world.startMatch();
      runUntil(world, (w, f) => f > 60 * 12, 60 * 20);
      runUntil(world, (w, f, hit) => hit, 60 * 30);
    }
    settle(world, 2);
    return { phase: 'fight' };
  }
  if (name === 'win') {
    // A round decided: K.O. banner or time-up, winner named. The KO
    // blow's impact frame echoes behind the banner (1.2s life).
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
