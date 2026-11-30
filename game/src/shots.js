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
//
// V3-fix (30 Nov, parent's 4 defects): the cover is now a LONG-RANGE
// spear hit and the play shot is a CENTRED burning exchange.
// - Cover: TIRTA's light (range 150) is the only move that connects from
//   far. Probe (seed 1, whole match): the ceiling for a connecting TIRTA
//   light is a hurtbox gap of 77.1px (frame 720) — centres ~185px apart,
//   the spear visibly spanning the whole gap. The search is tiered:
//   gap>=70, then >=55, then any clean hit (never a static poster).
// - Play: the V3 search hit the round-1 KO 62 frames in and fell back to
//   a plain mid-fight hit at the right edge. The search now spans round
//   boundaries (a KO blow sets phase='roundEnd' in the same step, so
//   phase==='fight' excludes it) and demands a LIGHT hit (no launch,
//   poses hold) with a fighter BURNING, a visible gap, and a centred
//   midpoint — tiered, with the old fallback only as a last resort.
// - Both shots settle 8 frames after the hit (3 hitstop + 5 live): the
//   knockback opens the gap ~6px more (cover gap ~83 at the photo) while
//   the impact frame is still ~73% strong and both poses are still live
//   (attacker t<24, defender hitstun t<12). Settle 2 kept the gap at the
//   hit value; settle 12 would weaken the impact to ~64% for +5px more.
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

// Hurtbox-edge to hurtbox-edge gap between the two fighters.
function hurtGap(world) {
  const [a, b] = world.fighters.map((f) => f.hurtBox());
  return a.x <= b.x ? b.x - (a.x + a.w) : a.x - (b.x + b.w);
}

// Identify the hit that landed THIS frame: the attacker in 'attack' with
// hasHit, inside (or one frame past) its active window. Returns
// { attacker, moveKey, gap, mid } or null. The gap is the hurtbox gap;
// mid is the fighters' midpoint. The one-frame-past bound catches a hit
// that landed on the last active frame (t has already advanced by then).
function hitInfo(world) {
  const [f1, f2] = world.fighters;
  const gap = hurtGap(world);
  const mid = (f1.x + f2.x) / 2;
  for (const att of [f1, f2]) {
    if (att.state === 'attack' && att.move && att.hasHit) {
      const m = att.move;
      if (att.t >= m.startup && att.t <= m.startup + m.active) {
        return { attacker: att, moveKey: m.key, gap, mid };
      }
    }
  }
  return null;
}

// Set `world` to the named scene and return the phase to draw.
export function stageShot(name, world) {
  world.reset();
  world.startMatch();
  if (name === 'cover') {
    // PAKET R3 — cover = MOMEN COMEBACK (bukan pukulan pertama, bukan
    // long-range): kedua petarung BURNING, HP rendah, pukulan bersih
    // dibekukan di hitstop. Probe seed 1: hanya 3 light hit dengan kedua
    // petarung burning di seluruh match — f=1072 (ronde 1, BARA, HP
    // [7,24], gap 41,7, mid 572,6) adalah yang pertama; f=3183/3211
    // (ronde 3) jatuh di dekat shot play. Cover mengambil yang PERTAMA
    // supaya cover (ronde 1) dan play (ronde 3) adalah momen yang
    // berbeda. Tiered: kedua burning -> satu burning + HP rendah ->
    // kelas play -> cover long-range lama -> pukulan bersih pertama.
    // Settle 8 (sama seperti V3-fix): gap ~+6 dari knockback.
    let matched = false;
    const bothBurn = (w, f, hit) => {
      if (!hit || w.phase !== 'fight' || f <= 60) return false;
      if (!w.fighters.every((x) => x.isComeback())) return false;
      const info = hitInfo(w);
      const ok = !!info && info.moveKey === 'light' && info.gap >= 35 &&
        info.mid >= 480 && info.mid <= 800;
      if (ok) matched = true;
      return ok;
    };
    runUntil(world, bothBurn, 60 * 200);
    if (!matched) {
      runUntil(world, (w, f, hit) => {
        if (!hit || w.phase !== 'fight' || f <= 60) return false;
        if (!w.fighters.some((x) => x.isComeback())) return false;
        if (Math.max(w.fighters[0].hp, w.fighters[1].hp) > 40) return false;
        const info = hitInfo(w);
        const ok = !!info && info.moveKey === 'light' && info.gap >= 35 &&
          info.mid >= 480 && info.mid <= 800;
        if (ok) matched = true;
        return ok;
      }, 60 * 120);
    }
    if (!matched) { // kelas play: satu burning, gap terlihat, tengah
      runUntil(world, (w, f, hit) => {
        if (!hit || w.phase !== 'fight') return false;
        if (Math.min(w.fighters[0].hp, w.fighters[1].hp) >= COMEBACK_HP) return false;
        const info = hitInfo(w);
        const ok = !!info && info.moveKey === 'light' && info.gap >= 50 &&
          info.mid >= 520 && info.mid <= 760;
        if (ok) matched = true;
        return ok;
      }, 60 * 120);
    }
    if (!matched) { // cover long-range V3-fix (TIRTA light, gap>=70)
      const coverHit = (minGap) => (w, f, hit) => {
        if (!hit || w.phase !== 'fight' || f <= 60) return false;
        const info = hitInfo(w);
        const ok = !!info && info.attacker.def.id === 'tirta' && info.moveKey === 'light' && info.gap >= minGap;
        if (ok) matched = true;
        return ok;
      };
      runUntil(world, coverHit(70), 60 * 30);
      if (!matched) runUntil(world, coverHit(55), 60 * 15);
    }
    if (!matched) { // last resort: pukulan bersih pertama (V3)
      world.reset();
      world.startMatch();
      runUntil(world, (w, f, hit) => hit && w.phase === 'fight' && f > 60, 60 * 30);
    }
    settle(world, 8);
    return { phase: 'fight' };
  }
  if (name === 'play') {
    // V3-fix — a late-round exchange with a fighter BURNING (V2), at the
    // CENTRE of the frame with a visible gap. The search spans round
    // boundaries (the V3 search died at the round-1 KO and fell back to
    // a plain hit at the right edge); a KO blow is excluded by the
    // phase==='fight' check. Light only — no launch, poses hold.
    runUntil(world, (w, f) => f > 60 * 18, 60 * 25);
    let matched = false;
    const playHit = (minGap, midLo, midHi) => (w, f, hit) => {
      if (!hit || w.phase !== 'fight') return false;
      if (Math.min(w.fighters[0].hp, w.fighters[1].hp) >= COMEBACK_HP) return false;
      const info = hitInfo(w);
      const ok = !!info && info.moveKey === 'light' && info.gap >= minGap &&
        info.mid >= midLo && info.mid <= midHi;
      if (ok) matched = true;
      return ok;
    };
    runUntil(world, playHit(50, 520, 760), 60 * 120);
    if (!matched) runUntil(world, playHit(40, 360, 920), 60 * 60);
    if (!matched) runUntil(world, playHit(0, 0, 1280), 60 * 60);
    if (!matched) { // last resort: the old V3 fallback, plain mid-fight hit
      world.reset();
      world.startMatch();
      runUntil(world, (w, f) => f > 60 * 12, 60 * 20);
      runUntil(world, (w, f, hit) => hit && w.phase === 'fight', 60 * 30);
    }
    settle(world, 8);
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
