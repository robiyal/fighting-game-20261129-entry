// EMBER CLASH — config: every number the game tunes from lives here.
// One file, one job: constants, palette, and the two fighters' move tables.
// Palette: night-market forge at dusk — deep indigo night, warm ember vs cool teal.
// Named light source: the giant paper lantern (lampion raksasa) top-right.

export const VIEW = { w: 1280, h: 720, ground: 600 };
export const STEP = 1 / 60;
export const TIMER_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;

// V2 — minimum readable gap between the two fighters (px, hurt-box edge
// to hurt-box edge). R1's cover + play shots froze the fighters
// chest-to-chest as one orange-teal blob at 300px; the gap is enforced
// whenever neither fighter is winding up or landing a strike (world.js
// separateFighters). Attacks still connect: every light reaches 125px+,
// and the AI's reach test (ai.js reachOf) counts the same geometry, so
// the enforced gap can never strand the AI out of range.
export const MIN_GAP = 48;

// V2 — comeback ("SEMANGAT MEMBARA"): when a fighter's HP drops below
// this they ignite — a visible state change, not a hidden number. The
// modifiers live in fighter.js (takeHit / update); the callout and the
// rising embers live in world.js (updateComeback).
export const COMEBACK_HP = 30;
export const COMEBACK_DMG_OUT = 1.5; // damage this fighter deals while burning
export const COMEBACK_DMG_IN = 1.25; // damage this fighter takes while burning
export const COMEBACK_DRAIN_PER_SEC = 5; // spirit meter burned while alight

export const PALETTE = {
  sky: '#141a33',
  far: '#232c52',
  mid: '#2e3a68',
  ground: '#3a2a22',
  groundTop: '#5a4030',
  ember: '#ff7a1a',
  gold: '#ffc53d',
  teal: '#2ec4b6',
  cream: '#fff3d6',
  red: '#e63946',
  dark: '#10142a',
};

// A move: range in px from the fighter's front, frames at 60fps.
// startup = wind-up, active = hit window, recovery = punishable.
// knock = horizontal push, launch = upward pop (sets 'down'), hitstop = freeze frames.
// meter = spirit gained on hit; cost = spirit spent to use the move.
export const FIGHTER_DEFS = [
  {
    id: 'bara',
    name: 'BARA',
    epithet: 'Si Pandai Bara',
    color: '#ff7a1a',
    dark: '#b33c00',
    accent: '#ffc53d',
    skin: '#e8a06a',
    walk: 260,
    jumpV: 780,
    height: 280,
    width: 104,
    moves: {
      light: { label: 'JAB BARA', range: 125, startup: 4, active: 4, recovery: 8, damage: 6, chip: 1, knock: 120, hitstop: 3, meter: 8, lunge: 140 },
      heavy: { label: 'UPPERCUT', range: 85, startup: 12, active: 5, recovery: 18, damage: 14, chip: 3, knock: 320, hitstop: 6, meter: 14, lunge: 90, launch: 380 },
      special: { label: 'LEDAKAN BARA', range: 150, startup: 16, active: 6, recovery: 24, damage: 20, chip: 5, knock: 420, hitstop: 8, meter: -50, lunge: 60, cost: 50 },
    },
  },
  {
    id: 'tirta',
    name: 'TIRTA',
    epithet: 'Penombak Pasang',
    color: '#2ec4b6',
    dark: '#0e6e66',
    accent: '#7fe7dc',
    skin: '#d9b48f',
    walk: 230,
    jumpV: 760,
    height: 295,
    width: 100,
    moves: {
      light: { label: 'TUSUK TOMBAK', range: 150, startup: 7, active: 5, recovery: 12, damage: 7, chip: 1, knock: 140, hitstop: 3, meter: 8, lunge: 110 },
      heavy: { label: 'SAPUAN PASANG', range: 120, startup: 14, active: 6, recovery: 20, damage: 13, chip: 3, knock: 300, hitstop: 6, meter: 14, lunge: 70, launch: 340 },
      special: { label: 'GELOMBANG PASANG', range: 999, startup: 18, active: 6, recovery: 26, damage: 16, chip: 4, knock: 380, hitstop: 8, meter: -50, lunge: 0, cost: 50, projectile: true, projSpeed: 520 },
    },
  },
];
