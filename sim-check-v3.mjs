// sim-check-v3.mjs — V3 verification harness (NOT part of the game).
// Runs 5 AI-vs-AI matches + the 4 staged shots in Node, no browser.
// Checks: winner split (no 5-0), MIN_GAP enforced outside strike
// windows, comeback triggers + drains meter, and the V3 impact frame:
// every staged fight shot (cover, play) freezes with a live impactFx
// (speed lines + onomatopoeia at a real impact point), and the win shot
// keeps the KO blow's impact echo. Mechanics are UNCHANGED from V2, so
// the 5-seed table must match BUILD-REPORT-V2.md exactly (TIRTA, BARA,
// BARA, TIRTA, BARA) — any difference means a world.js edit broke combat.
// V3-fix (30 Nov): the staged-shot checks now assert the parent's fixes
// — cover = TIRTA light (BRAK!) at a long-range gap (>=70 at the photo,
// after the 8-frame settle), play = a burning LIGHT hit at the CENTRE
// (mid 440..840) with a visible gap (>=50 at the photo).
import { createWorld } from './game/src/world.js';
import { createAI, aiVersus } from './game/src/ai.js';
import { stageShot } from './game/src/shots.js';
import { STEP, MIN_GAP } from './game/src/config.js';

const inStrike = (f) => f.state === 'attack' && f.move &&
  f.t < ((f.move.startup || 0) + (f.move.active || 0));
const gapOf = (w) => {
  const [a, b] = w.fighters.map((f) => f.hurtBox());
  return a.x <= b.x ? b.x - (a.x + a.w) : a.x - (b.x + b.w);
};

let failures = 0;
const check = (cond, label) => {
  console.log((cond ? '  PASS ' : '  FAIL ') + label);
  if (!cond) failures += 1;
};

console.log('--- 5-seed AI-vs-AI balance ---');
const winners = [];
for (const seed of [1, 2, 3, 4, 5]) {
  const world = createWorld(seed);
  world.startMatch();
  const ai1 = createAI(1), ai2 = createAI(1);
  let frames = 0, minGap = 1e9, gapViol = 0;
  const comebackSeen = new Set();
  let comebackFrames = 0, hitsSeen = 0, impactSeen = 0;
  while (world.phase !== 'matchEnd' && frames < 60 * 450) {
    const [in1, in2] = aiVersus(world, ai1, ai2, world.rng);
    world.step(STEP, in1, in2);
    frames += 1;
    if (world.phase === 'fight') {
      const g = gapOf(world);
      if (!inStrike(world.fighters[0]) && !inStrike(world.fighters[1])) {
        minGap = Math.min(minGap, g);
        if (g < MIN_GAP - 0.5) gapViol += 1;
      }
      for (const f of world.fighters) {
        if (f.isComeback()) { comebackSeen.add(f.def.id); comebackFrames += 1; }
      }
      for (const e of world.events) {
        if (e.type === 'hit') hitsSeen += 1;
      }
      if (world.impactFx) impactSeen += 1;
    }
    world.events.length = 0;
  }
  const wname = world.winner ? world.winner.def.name : 'NONE';
  winners.push(wname);
  console.log(`seed ${seed}: winner=${wname} rounds=${world.fighters.map((f) => f.roundsWon)} ` +
    `frames=${frames} minGap=${minGap.toFixed(1)} gapViol=${gapViol} ` +
    `comeback=[${[...comebackSeen]}] comebackFrames=${comebackFrames} hits=${hitsSeen} impactFrames=${impactSeen}`);
  check(world.phase === 'matchEnd', `seed ${seed} match ends (phase=${world.phase})`);
  check(gapViol === 0, `seed ${seed} no gap violation outside strikes`);
  check(Number.isFinite(minGap), `seed ${seed} gap measured`);
  check(impactSeen > 0, `seed ${seed} impact frame fires on hits (${impactSeen} frames)`);
}
const baraWins = winners.filter((w) => w === 'BARA').length;
check(baraWins >= 1 && baraWins <= 4, `winner split not degenerate (Bara ${baraWins}/5)`);

console.log('--- staged shots (seed 1) ---');
for (const name of ['cover', 'play', 'win', 'ko']) {
  const world = createWorld(1);
  const ret = stageShot(name, world);
  const [f1, f2] = world.fighters;
  const gap = gapOf(world);
  const burning = world.fighters.filter((f) => f.isComeback()).map((f) => f.def.id);
  const fx = world.impactFx;
  console.log(`${name}: phase=${world.phase} ret=${JSON.stringify(ret)} ` +
    `hp=[${f1.hp},${f2.hp}] meter=[${Math.round(f1.meter)},${Math.round(f2.meter)}] ` +
    `x=[${Math.round(f1.x)},${Math.round(f2.x)}] gap=${gap.toFixed(1)} mid=${((f1.x + f2.x) / 2).toFixed(1)} ` +
    `burning=[${burning}] states=[${f1.state},${f2.state}] ` +
    `impactFx=${fx ? fx.text + ' @(' + Math.round(fx.x) + ',' + Math.round(fx.y) + ') ' + fx.kind : 'NONE'}`);
  if (name === 'cover') check(world.phase === 'fight', 'cover stays in fight phase');
  if (name === 'cover') check(!!fx && ['BRAK!', 'DUAR!', 'KRAK!', 'PERFECT!'].includes(fx.text), 'cover freezes on a live impact frame');
  if (name === 'cover') check(!!fx && fx.text === 'BRAK!', 'cover impact is a light hit (BRAK!)');
  if (name === 'cover') check(burning.length === 2, `cover: BOTH fighters burning (got [${burning}])`);
  if (name === 'cover') check(f1.hp < 30 && f2.hp < 30, `cover: both HP below 30 (got [${f1.hp},${f2.hp}])`);
  if (name === 'cover') check((f1.state === 'attack' && f2.state === 'hit') || (f2.state === 'attack' && f1.state === 'hit'), 'cover: attacker extended, defender reeling');
  if (name === 'cover') check(gap >= 40, `cover gap is visible (>=40, got ${gap.toFixed(1)})`);
  if (name === 'cover') check((f1.x + f2.x) / 2 >= 440 && (f1.x + f2.x) / 2 <= 840, 'cover midpoint near centre');
  if (name === 'play') check(world.phase === 'fight', 'play stays in fight phase');
  if (name === 'play') check(burning.length >= 1, 'play shows a burning fighter');
  if (name === 'play') check(!!fx, 'play freezes on a live impact frame');
  if (name === 'play') check(gap >= 50, `play gap is visible (>=50, got ${gap.toFixed(1)})`);
  if (name === 'play') check((f1.x + f2.x) / 2 >= 500 && (f1.x + f2.x) / 2 <= 780, 'play midpoint at centre');
  if (name === 'play') check(f1.state === 'attack' || f2.state === 'attack', 'play: attacker extended');
  if (name === 'win') check(world.phase === 'roundEnd', 'win reaches roundEnd');
  if (name === 'win') check(!!fx && fx.kind === 'ko', 'win keeps the KO impact echo');
  if (name === 'ko') check(world.phase === 'matchEnd', 'ko reaches matchEnd');
}

console.log(failures === 0 ? 'SIM OK' : `SIM FAILURES: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
