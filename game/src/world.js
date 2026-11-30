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
import { VIEW, TIMER_SECONDS, ROUNDS_TO_WIN, MAX_METER, MIN_GAP, FIGHTER_DEFS } from './config.js';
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
    // Frames stepped since creation (drives the comeback ember rate).
    frames: 0,
    // V3 cinematic impact frame: { x, y, text, t, life, kind } while a
    // hit's speed lines + burst + onomatopoeia are on screen, or null.
    // Set in resolveAttack / updateProjectiles / endRound (KO echo),
    // advanced in updateFx. render.js draws it from the real impact
    // point — the word names the move that landed.
    impactFx: null,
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
      this.impactFx = null;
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
      this.frames += 1;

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
      this.updateComeback();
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
     * Body push (V2): the fighters never stand chest-to-chest. A minimum
     * readable gap (MIN_GAP) is kept between their hurt-box edges whenever
     * neither fighter is winding up or landing a strike — R1's cover and
     * play shots froze them as one orange-teal blob at 300px. During a
     * swing's startup + active frames the lunge needs contact, so only
     * hard overlap is pushed out then; once the active window ends
     * (recovery) the gap is enforced again. Stage bounds are respected,
     * with the remainder given to the side that still has room.
     */
    separateFighters() {
      const [f1, f2] = this.fighters;
      const inStrike = (f) => f.state === 'attack' && f.move &&
        f.t < ((f.move.startup || 0) + (f.move.active || 0));
      const need = (inStrike(f1) || inStrike(f2)) ? 0 : MIN_GAP;
      const a = f1.hurtBox();
      const b = f2.hurtBox();
      // Signed gap between the boxes (negative = overlapping).
      const leftFirst = a.x <= b.x;
      const gap = leftFirst ? b.x - (a.x + a.w) : a.x - (b.x + b.w);
      if (gap >= need) return;
      const push = need - gap;
      // Push half each; a fighter pinned at the wall gives its share to
      // the other side so the gap is still reached when there is room.
      const dir = f1.x <= f2.x ? -1 : 1;
      const c1 = Math.max(STAGE_MARGIN, Math.min(VIEW.w - STAGE_MARGIN, f1.x + dir * (push / 2)));
      const c2 = Math.max(STAGE_MARGIN, Math.min(VIEW.w - STAGE_MARGIN, f2.x - dir * (push / 2)));
      const moved1 = Math.abs(c1 - f1.x);
      const moved2 = Math.abs(c2 - f2.x);
      f1.x = c1;
      f2.x = c2;
      const rest = push - moved1 - moved2;
      if (rest > 0.01) {
        if (moved1 < push / 2) f2.x = Math.max(STAGE_MARGIN, Math.min(VIEW.w - STAGE_MARGIN, f2.x - dir * rest));
        else if (moved2 < push / 2) f1.x = Math.max(STAGE_MARGIN, Math.min(VIEW.w - STAGE_MARGIN, f1.x + dir * rest));
      }
    },

    /**
     * Comeback ("SEMANGAT MEMBARA", V2): when a fighter's HP drops under
     * COMEBACK_HP they ignite — 1.5x damage dealt, 1.25x damage taken,
     * spirit draining 5/s (the modifiers live in fighter.js takeHit /
     * update). On ignition: a one-time callout, a gold burst, and from
     * then on a rising ember particle every 6 frames while alight.
     */
    updateComeback() {
      for (const f of this.fighters) {
        const burning = f.isComeback();
        if (burning && !f.comebackAnnounced) {
          f.comebackAnnounced = true;
          this.events.push({ type: 'comeback' });
          this.addFloat(f.x, f.y - f.def.height - 40, 'SEMANGAT MEMBARA', '#ffd34d', { big: true, life: 1.6 });
          this.spawnBurst(f.x, f.y - f.def.height * 0.5, '#ff6a1a', 14, 300);
        }
        if (!burning) f.comebackAnnounced = false;
        if (burning && this.frames % 6 === 0) {
          this.particles.push({
            x: f.x + (this.rng() - 0.5) * 70,
            y: f.y - f.def.height * (0.25 + this.rng() * 0.6),
            vx: (this.rng() - 0.5) * 24,
            vy: -60 - this.rng() * 70,
            life: 0.7,
            t: 0,
            size: 3 + this.rng() * 3,
            color: this.rng() < 0.5 ? '#ff7a1a' : '#ffd34d',
          });
        }
      }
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
      // V3 impact frame: speed lines + burst + one onomatopoeia word at
      // the real impact point. The word names the move — BRAK! light,
      // DUAR! heavy, KRAK! special, PERFECT! (white) for a perfect block.
      // V3-fix2: one callout at a time — clear EVERY stale float before
      // the new impact word, not just the big ones: a previous hit's
      // small damage number ("-20", life 0.9s) survived the old filter
      // and ghosted over the "K!" of BRAK! in the cover shot. Every
      // float alive here is older than this impact by definition; the
      // current hit's own "-N" is added AFTER this point, so it stays.
      // Hitstop freezes the pose, so a staged shot taken now IS the
      // impact frame.
      this.floats = [];
      const ono = perfect ? 'PERFECT!' : move.key === 'heavy' ? 'DUAR!' : move.key === 'special' ? 'KRAK!' : 'BRAK!';
      this.impactFx = { x: ix, y: iy, text: ono, t: 0, life: 0.55, kind: perfect ? 'perfect' : 'hit', color: perfect ? '#ffffff' : '#ffc53d', owner: A };

      if (res.blocked) {
        // Half spirit on a blocked swing; a perfect block is free.
        A.meter = Math.min(MAX_METER, Math.max(0, A.meter + (move.meter || 0) / 2));
        if (perfect) {
          this.events.push({ type: 'perfect' });
          // V3: no separate PERFECT! big float — the impact frame IS the
          // callout (the word is the impact text, white). The V2 float
          // stacked on BRAK!/DUAR! in the first 300px check.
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
        // V3-fix2: same as resolveAttack — clear every stale float so an
        // old damage number cannot ghost over the new impact word; the
        // current hit's own "-N" is added after this point and stays.
        this.floats = [];
        this.impactFx = { x: p.x, y: p.y, text: 'DUAR!', t: 0, life: 0.55, kind: 'hit', color: '#ffc53d', owner: p.owner };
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
      // V2: the round is over, so the fight's callouts leave with it —
      // a leftover PERFECT! / SEMANGAT MEMBARA would ghost behind the
      // K.O. banner (first 300px check). The banner says it now.
      this.floats = [];
      if (w) {
        w.roundsWon += 1;
        w.state = 'win';
        const loser = w === this.fighters[0] ? this.fighters[1] : this.fighters[0];
        loser.state = ko ? 'ko' : 'idle';
        this.events.push({ type: ko ? 'ko' : 'round' });
        this.shake = 1;
        this.spawnBurst(w.x, w.y - w.def.height * 0.5, '#ffd34d', 26, 320);
        // V3: the KO blow's impact frame echoes into the round-end shot —
        // a longer life so the win screenshot still carries speed lines +
        // burst behind the K.O.! banner (lines + burst only — the banner
        // owns the words; a DUAR! text stacked on the winner line in the
        // first 300px check).
        if (ko) {
          this.impactFx = { x: loser.x, y: loser.y - loser.def.height * 0.55, text: 'DUAR!', t: 0, life: 1.2, kind: 'ko', color: '#ffc53d', owner: w };
        }
        // V2: no 'K.O.!' / 'TIME!' / 'DRAW' float here — the round-end
        // banner already says it, and the float ghosted behind "K.O.!"
        // in R1's win shot (defect #3).
      } else {
        this.events.push({ type: 'round' });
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
      // V3: the impact frame ages out on its own clock (it also advances
      // through hitstop, because the hitstop branch calls updateFx).
      if (this.impactFx) {
        this.impactFx.t += dt;
        if (this.impactFx.t > this.impactFx.life) this.impactFx = null;
      }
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

    /** Floating text rises and is removed when its life runs out.
     * Big callouts rise slower so they stay in frame for their whole life. */
    updateFloats(dt) {
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        f.t += dt;
        if (f.t > f.life) {
          this.floats.splice(i, 1);
          continue;
        }
        f.y -= (f.big ? 18 : FLOAT_RISE) * dt;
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

    /** Queue one floating text callout above the action. opts.big renders
     * it as a giant banner-style callout (PERFECT!, SEMANGAT MEMBARA);
     * opts.life overrides the default life (0.9s, 1.4s when big).
     * V2 rules for big callouts (learned from the first 300px check):
     * at most ONE big callout is ever alive — a second one replaces the
     * first instead of stacking on top of it — and a big callout is
     * pinned to the upper band (y <= 250), clear of the fighters' bodies,
     * so it never buries the duel it is celebrating. */
    addFloat(x, y, text, color, opts) {
      const big = !!(opts && opts.big);
      if (big) this.floats = this.floats.filter((fl) => !fl.big);
      if (big) y = Math.min(y, 250);
      this.floats.push({ x, y, text, color, t: 0, life: (opts && opts.life) || (big ? 1.4 : 0.9), big });
    },
  };

  return world;
}
