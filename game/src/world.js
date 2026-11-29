// world.js — EMBER CLASH: match state machine, combat resolution, FX.
// One job: own the match (phases, rounds, timer), resolve attacks and
// projectiles between the two fighters, and spawn the particles /
// floating text the renderer draws. Pure simulation: no DOM, no audio,
// no console output. Deterministic given the seed — the only randomness
// comes from this.rng (mulberry32); Math.random is never used.
//
// Phase flow:
//   title -> startMatch() -> intro (1.4s) -> fight (60s timer)
//   -> roundEnd (2.4s) -> intro (next round) ... -> matchEnd
// A round ends by KO or by the timer (higher HP wins, equal HP draws
// and the round is replayed). First to ROUNDS_TO_WIN takes the match.
//
// Conventions inherited from fighter.js: (x, y) is the feet position,
// y grows downward, y === VIEW.ground is standing on the floor.
// Combat timing is frames at 60fps; fighter.t counts frames in the
// current state, so t === move.startup is the first active frame.
import { VIEW, TIMER_SECONDS, ROUNDS_TO_WIN, MAX_METER, FIGHTER_DEFS } from './config.js';
import { createFighter } from './fighter.js';
import { mulberry32 } from './random.js';

// Phase timings (seconds) and combat tuning.
const INTRO_SECONDS = 1.4; // "ROUND 1 — FIGHT!" beat before control
const ROUND_END_SECONDS = 2.4; // KO / time-up beat before the next round
const PERFECT_BLOCK_FRAMES = 7; // block started within this window = perfect
const ROUND_START_METER = 25; // spirit carried into each fresh round
const SPARK_GRAVITY = 300; // px/s^2, pulls hit sparks downward
const FLOAT_RISE = 42; // px/s, damage numbers drift upward
const STAGE_MARGIN = 70; // px, matches fighter.js clampX

// True when two axis-aligned boxes overlap (touching edges is a miss).
function aabbOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Center of the intersection of two overlapping boxes (impact point).
function overlapCenter(a, b) {
  const x = (Math.max(a.x, b.x) + Math.min(a.x + a.w, b.x + b.w)) / 2;
  const y = (Math.max(a.y, b.y) + Math.min(a.y + a.h, b.y + b.h)) / 2;
  return { x, y };
}

export function createWorld(seed) {
  const world = {
    // Seeded RNG: the only source of randomness in this file.
    rng: mulberry32(seed),
    // 'title' | 'intro' | 'fight' | 'roundEnd' | 'matchEnd'
    phase: 'title',
    // Seconds spent in the current phase.
    phaseT: 0,
    // Current round (1-based; first to ROUNDS_TO_WIN takes the match).
    round: 1,
    // Seconds left on the round timer (counts down during 'fight').
    timer: TIMER_SECONDS,
    // [0] = Bara (left), [1] = Tirta (right).
    fighters: [createFighter(FIGHTER_DEFS[0], 380, 1), createFighter(FIGHTER_DEFS[1], 900, -1)],
    // Hit sparks: { x, y, vx, vy, life, t, size, color }.
    particles: [],
    // Damage / callout text: { x, y, text, color, t, life }.
    floats: [],
    // Live fireballs: { x, y, vx, owner, move, active }.
    projectiles: [],
    // Screen-shake magnitude, 0..1; decays every step.
    shake: 0,
    // Freeze frames left; while > 0 only particles / floats advance.
    hitstop: 0,
    // Match winner (set at 'matchEnd'), or null.
    winner: null,
    // Winner of the round that just ended (null on a draw), or null.
    roundWinner: null,
    // True when the round that just ended was a draw (replayed).
    drawRound: false,
    // Fighter that landed the KO blow (cleared by endRound).
    pendingWinner: null,
    // Event queue, drained by the main loop.
    // Each entry is { type } with type in
    // 'hit' | 'block' | 'perfect' | 'ko' | 'special' | 'bell' |
    // 'round' | 'projectile'.
    events: [],

    /** Back to the title screen: fresh match state, fighters on marks. */
    reset() {
      this.phase = 'title';
      this.phaseT = 0;
      this.round = 1;
      this.timer = TIMER_SECONDS;
      this.winner = null;
      this.roundWinner = null;
      this.drawRound = false;
      this.pendingWinner = null;
      this.particles = [];
      this.floats = [];
      this.projectiles = [];
      this.shake = 0;
      this.hitstop = 0;
      this.events = [];
      const [f1, f2] = this.fighters;
      f1.reset(380, 1);
      f2.reset(900, -1);
      f1.roundsWon = 0;
      f2.roundsWon = 0;
      f1.state = 'idle';
      f2.state = 'idle';
      // World-side per-attack flags live on the fighters; clear them so
      // a stale attack id can never suppress a fresh swing's FX.
      f1._projSpawnedFor = undefined;
      f2._projSpawnedFor = undefined;
      f1._specialEventFor = undefined;
      f2._specialEventFor = undefined;
    },

    /** Start a match from the title screen: bell rings, round 1 intro. */
    startMatch() {
      this.reset();
      this.phase = 'intro';
      this.phaseT = 0;
      this.events.push({ type: 'bell' });
      for (const f of this.fighters) {
        f.state = 'intro';
        f.t = 0;
      }
    },

    /**
     * Reset both fighters for a fresh round. roundsWon is kept (it spans
     * the match); HP is restored by fighter.reset and spirit starts at
     * ROUND_START_METER so neither fighter opens a round empty.
     */
    resetPositions() {
      const [f1, f2] = this.fighters;
      f1.reset(380, 1);
      f2.reset(900, -1);
      f1.meter = ROUND_START_METER;
      f2.meter = ROUND_START_METER;
      f1.state = 'intro';
      f2.state = 'intro';
      f1.t = 0;
      f2.t = 0;
      f1._projSpawnedFor = undefined;
      f2._projSpawnedFor = undefined;
      f1._specialEventFor = undefined;
      f2._specialEventFor = undefined;
      this.projectiles = [];
      this.hitstop = 0;
    },

    /**
     * Advance the simulation one frame.
     * dt is the frame delta in seconds (STEP = 1/60). in1 / in2 are the
     * input objects { left, right, jump, light, heavy, special, block }
     * with edge pulses for light / heavy / special / jump.
     */
    step(dt, in1, in2) {
      // phaseT always advances, even through hitstop.
      this.phaseT += dt;

      // Hitstop: freeze the fight, let only sparks and text breathe.
      if (this.hitstop > 0) {
        this.hitstop -= 1;
        this.updateFx(dt);
        return;
      }

      if (this.phase === 'intro') {
        if (this.phaseT >= INTRO_SECONDS) {
          this.phase = 'fight';
          this.phaseT = 0;
          this.timer = TIMER_SECONDS;
          for (const f of this.fighters) {
            f.state = 'idle';
            f.t = 0;
          }
        }
      } else if (this.phase === 'fight') {
        this.updateFight(dt, in1 || {}, in2 || {});
      } else if (this.phase === 'roundEnd') {
        if (this.phaseT >= ROUND_END_SECONDS) this.advanceRound();
      }
      // 'title' and 'matchEnd': no game logic; the main loop restarts.

      this.updateFx(dt);
    },

    /** One frame of the fighting phase: timer, fighters, hits, timer. */
    updateFight(dt, in1, in2) {
      this.timer -= dt;
      const [f1, f2] = this.fighters;
      f1.update(in1, dt);
      f2.update(in2, dt);
      this.separateFighters();
      this.updateFacing();
      this.maybeAnnounceSpecial(f1);
      this.maybeAnnounceSpecial(f2);
      this.maybeSpawnProjectile(f1);
      this.maybeSpawnProjectile(f2);
      this.resolveAttacks();
      // A KO ends the round at once; nothing else runs this frame.
      if (this.phase !== 'fight') return;
      this.updateProjectiles(dt);
      if (this.phase !== 'fight') return;
      if (this.timer <= 0) this.endRoundByTime();
    },

    /**
     * Body push: when the fighters' hurt boxes overlap horizontally,
     * shove each one apart by half the overlap so they can never stand
     * inside each other. Stage bounds are respected (same margin as
     * fighter.js clampX).
     */
    separateFighters() {
      const [f1, f2] = this.fighters;
      const a = f1.hurtBox();
      const b = f2.hurtBox();
      const overlap = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      if (overlap <= 0) return;
      const push = overlap / 2;
      if (f1.x <= f2.x) {
        f1.x -= push;
        f2.x += push;
      } else {
        f1.x += push;
        f2.x -= push;
      }
      f1.x = Math.max(STAGE_MARGIN, Math.min(VIEW.w - STAGE_MARGIN, f1.x));
      f2.x = Math.max(STAGE_MARGIN, Math.min(VIEW.w - STAGE_MARGIN, f2.x));
    },

    /**
     * Face the opponent — but only while idle, walking, or blocking.
     * Mid-swing, mid-jump, and hitstun keep the facing they started with.
     */
    updateFacing() {
      const [f1, f2] = this.fighters;
      for (const [f, o] of [[f1, f2], [f2, f1]]) {
        if (f.state === 'idle' || f.state === 'walk' || f.state === 'block') {
          f.facing = f.x < o.x ? 1 : -1;
        }
      }
    },

    /**
     * Fire a 'special' event once per special attack (drives the sound /
     * flash cue). A special is a move with a meter cost or a projectile.
     * attackId tells a fresh swing apart from the previous one.
     */
    maybeAnnounceSpecial(f) {
      const move = f.move;
      if (!move || !((move.cost || 0) > 0 || move.projectile)) return;
      if (typeof f.attackId === 'number') {
        if (f._specialEventFor === f.attackId) return;
        f._specialEventFor = f.attackId;
      } else if (f.t > 1) {
        // No attack id to key on: only announce on the opening frames.
        return;
      }
      this.events.push({ type: 'special' });
    },

    /**
     * Spawn a projectile special. The melee box is never used for these:
     * on the first active frame (t === move.startup) a fireball is born
     * just ahead of the fighter and flies in the facing direction.
     * Tracked per attackId so one swing spawns exactly one projectile.
     */
    maybeSpawnProjectile(f) {
      const move = f.move;
      if (!move || !move.projectile) return;
      if (typeof f.attackId === 'number' && f._projSpawnedFor === f.attackId) return;
      // t counts frames; floor() also covers a float frame counter.
      if (Math.floor(f.t) !== move.startup) return;
      f._projSpawnedFor = f.attackId;
      this.projectiles.push({
        x: f.x + f.facing * 60,
        y: f.y - f.def.height * 0.6,
        vx: f.facing * move.projSpeed,
        owner: f,
        move,
        active: true,
      });
      this.events.push({ type: 'projectile' });
    },

    /** Resolve both fighters' melee swings, in order. */
    resolveAttacks() {
      const [f1, f2] = this.fighters;
      this.resolveAttack(f1, f2);
      if (this.phase !== 'fight') return; // KO ended the round
      this.resolveAttack(f2, f1);
    },

    /**
     * One swing: if A's active attack box overlaps B's hurt box, the hit
     * lands exactly once (hasHit). A block held from its first frames is
     * a perfect block (no chip); any other block takes chip damage.
     * Meter: the attacker gains move.meter on a clean hit, half that on
     * a block. A KO ends the round immediately.
     */
    resolveAttack(A, B) {
      if (A.hasHit) return;
      const box = A.attackBox();
      if (!box) return;
      // Projectile specials resolve through the projectile, never here.
      // (Tirta's special would otherwise melee-hit with a 999px box.)
      if (box.move && box.move.projectile) return;
      const hb = B.hurtBox();
      if (!aabbOverlap(box, hb)) return;

      A.hasHit = true;
      const move = box.move;
      const perfect = B.state === 'block' && B.t <= PERFECT_BLOCK_FRAMES;
      const res = B.takeHit(box, { perfect });
      const damage = res.damage || 0;
      const { x: ix, y: iy } = overlapCenter(box, hb);

      // Impact freeze, shake, sparks, and the damage callout.
      this.hitstop = move.hitstop || 0;
      this.shake = res.ko ? 1 : 0.45;
      this.spawnBurst(ix, iy, '#ffd34d', 8, 300);
      this.spawnBurst(ix, iy, '#ff6a1a', 4, 220);

      if (res.blocked) {
        // Half spirit on a blocked swing; a perfect block is free.
        A.meter = Math.min(MAX_METER, Math.max(0, A.meter + (move.meter || 0) / 2));
        if (perfect) {
          this.events.push({ type: 'perfect' });
          this.addFloat(ix, iy - 24, 'PERFECT!', '#ffd34d');
        } else {
          this.events.push({ type: 'block' });
          this.addFloat(ix, iy - 24, 'BLOCK', '#cbd5e1');
        }
      } else {
        A.meter = Math.min(MAX_METER, Math.max(0, A.meter + (move.meter || 0)));
        this.events.push({ type: 'hit' });
        this.addFloat(ix, iy - 24, `-${damage}`, '#ffffff');
      }

      if (res.ko) {
        this.pendingWinner = A;
        this.endRound(A, true);
      }
    },

    /**
     * Move every live projectile one frame. A projectile that leaves the
     * stage fizzles; one that touches the foe's hurt box hits: blocking
     * still takes chip, but there is no perfect block against a fireball.
     * A KO from a projectile ends the round just like a melee KO.
     */
    updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.x += p.vx * dt;
        if (p.x < 0 || p.x > VIEW.w) {
          this.projectiles.splice(i, 1);
          continue;
        }
        const foe = p.owner === this.fighters[0] ? this.fighters[1] : this.fighters[0];
        const hb = foe.hurtBox();
        const pb = { x: p.x - 12, y: p.y - 12, w: 24, h: 24 };
        if (!aabbOverlap(pb, hb)) continue;

        const res = foe.takeHit(
          { x: pb.x, y: pb.y, w: pb.w, h: pb.h, move: p.move, key: 'special', owner: p.owner },
          { perfect: false },
        );
        const damage = res.damage || 0;
        this.projectiles.splice(i, 1);
        // Ember orange for Bara's fire, tidal teal for Tirta's wave.
        const sparkColor = p.owner === this.fighters[0] ? '#ff7a1a' : '#2ec4b6';
        this.spawnBurst(p.x, p.y, sparkColor, 10, 260);
        this.hitstop = p.move.hitstop || 0;
        this.shake = res.ko ? 1 : 0.35;
        if (res.blocked) {
          p.owner.meter = Math.min(MAX_METER, Math.max(0, p.owner.meter + (p.move.meter || 0) / 2));
          this.events.push({ type: 'block' });
          this.addFloat(p.x, p.y - 24, 'BLOCK', '#cbd5e1');
        } else {
          p.owner.meter = Math.min(MAX_METER, Math.max(0, p.owner.meter + (p.move.meter || 0)));
          this.events.push({ type: 'hit' });
          this.addFloat(p.x, p.y - 24, `-${damage}`, '#ffffff');
        }
        if (res.ko) {
          this.pendingWinner = p.owner;
          this.endRound(p.owner, true);
          return;
        }
      }
    },

    /** The timer hit zero: higher HP takes the round, equal HP draws. */
    endRoundByTime() {
      const [f1, f2] = this.fighters;
      if (f1.hp === f2.hp) {
        this.drawRound = true;
        this.endRound(null, false);
      } else {
        this.endRound(f1.hp > f2.hp ? f1 : f2, false);
      }
    },

    /**
     * Close the round. w is the winner, or null on a draw. ko is true
     * only when the round ended on a knockout (a timer win is not a KO).
     * roundsWon increments here — never in the hit resolution itself.
     * The winner celebrates, the loser drops (KO) or stands down (time),
     * and a burst of gold marks the spot.
     */
    endRound(w, ko) {
      this.phase = 'roundEnd';
      this.phaseT = 0;
      this.roundWinner = w || null;
      this.drawRound = !w;
      this.projectiles = [];
      this.hitstop = 0;
      if (w) {
        w.roundsWon += 1;
        w.state = 'win';
        const loser = w === this.fighters[0] ? this.fighters[1] : this.fighters[0];
        loser.state = ko ? 'ko' : 'idle';
        this.events.push({ type: ko ? 'ko' : 'round' });
        this.shake = 1;
        this.spawnBurst(w.x, w.y - w.def.height * 0.5, '#ffd34d', 26, 320);
        this.addFloat(w.x, w.y - w.def.height - 30, ko ? 'K.O.!' : 'TIME!', '#ffd34d');
      } else {
        this.events.push({ type: 'round' });
        this.addFloat(VIEW.w / 2, 220, 'DRAW', '#ffffff');
      }
      this.pendingWinner = null;
    },

    /**
     * The round-end beat is over: crown the match winner at
     * ROUNDS_TO_WIN, or set up the next round (same round number on a
     * draw) with an intro.
     */
    advanceRound() {
      if (this.roundWinner && this.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
        this.phase = 'matchEnd';
        this.phaseT = 0;
        this.winner = this.roundWinner;
        this.events.push({ type: 'bell' });
        return;
      }
      if (!this.drawRound) this.round += 1;
      this.roundWinner = null;
      this.drawRound = false;
      this.resetPositions();
      this.phase = 'intro';
      this.phaseT = 0;
      this.timer = TIMER_SECONDS;
    },

    /** Sparks, floating text, and shake decay — runs every step. */
    updateFx(dt) {
      this.updateParticles(dt);
      this.updateFloats(dt);
      this.shake = Math.max(0, this.shake - dt * 2.2);
    },

    /** Sparks fly with gravity and die when their life runs out. */
    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.t += dt;
        if (p.t > p.life) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += SPARK_GRAVITY * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    },

    /** Floating text rises and is removed when its life runs out. */
    updateFloats(dt) {
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        f.t += dt;
        if (f.t > f.life) {
          this.floats.splice(i, 1);
          continue;
        }
        f.y -= FLOAT_RISE * dt;
      }
    },

    /** Push n sparks out of (x, y) in random directions (seeded RNG). */
    spawnBurst(x, y, color, n, speed) {
      for (let i = 0; i < n; i++) {
        const angle = this.rng() * Math.PI * 2;
        const sp = speed * (0.3 + this.rng() * 0.7);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * sp,
          vy: Math.sin(angle) * sp - speed * 0.25,
          life: 0.35 + this.rng() * 0.5,
          t: 0,
          size: 2 + this.rng() * 4,
          color,
        });
      }
    },

    /** Queue one floating text callout above the action. */
    addFloat(x, y, text, color) {
      this.floats.push({ x, y, text, color, t: 0, life: 0.9 });
    },
  };

  return world;
}
