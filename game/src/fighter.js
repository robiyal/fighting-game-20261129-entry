// fighter.js — EMBER CLASH, original 2D canvas fighting game.
// One combatant: pure simulation, no DOM / audio / external assets.
// The renderer reads the fields below and draws the fighter; the game
// loop resolves hits via attackBox() / hurtBox() / takeHit().
// All tuning lives in config.js (FIGHTER_DEFS) — this file only
// interprets those definitions, it never redefines them.
// Convention: (x, y) is the FEET position, y grows downward, so
// y === VIEW.ground is standing on the floor. facing is 1 (right) or
// -1 (left). Combat timing is frames at 60 fps; t counts frames in
// the current state. Bara: short fast light, launching heavy, 50-meter
// special (150px, 20 dmg). Tirta: long light (150px), launching heavy,
// 50-meter projectile special (520 px/s, 16 dmg).
import { VIEW, MAX_HP, MAX_METER, COMEBACK_HP, COMEBACK_DMG_OUT, COMEBACK_DMG_IN, COMEBACK_DRAIN_PER_SEC } from './config.js';

// Physics / frame-count tuning (not per-fighter data).
const GRAVITY = 2200; // px/s^2 downward while airborne
const HITSTUN_FRAMES = 12; // hitstun after a non-launching hit
const DOWN_FRAMES = 40; // time knocked down after a launching hit
const VX_DECAY = 6; // per-second bleed-off of knockback / lunge velocity

/** Create a fighter from one FIGHTER_DEFS entry (def, start x, facing). */
export function createFighter(def, x, facing) {
  const fighter = {
    // Identity / tuning (read-only after creation).
    def,
    width: def.width,
    height: def.height,
    // Feet position; y starts on the ground. vx/vy in px/s.
    x,
    y: VIEW.ground,
    vx: 0,
    vy: 0,
    facing: facing >= 0 ? 1 : -1,
    // Combat resources.
    hp: MAX_HP,
    meter: 0,
    roundsWon: 0,
    // State machine: 'idle'|'walk'|'jump'|'attack'|'block'|'hit'|'down'|
    // 'ko'|'win'|'intro'. t = frames spent in the current state.
    state: 'idle',
    t: 0,
    // Active attack { key, ...moveDef } or null when not attacking.
    move: null,
    // True once the current attack has connected, so one swing hits once.
    hasHit: false,
    // Walk-cycle phase; advances only while walking.
    walkPhase: 0,
    // Counts attacks started (lets the loop tell a fresh swing apart).
    attackId: 0,
    // True while the block input is held (mirrors input.block).
    blockHeld: false,
    // True once the comeback ignition callout has fired this round
    // (world.js updateComeback sets it; reset() clears it).
    comebackAnnounced: false,

    // True while this fighter burns with comeback spirit: alive and
    // under COMEBACK_HP. Read by the renderer (flame aura, MEMBARA
    // meter) and by takeHit (damage modifiers, both directions).
    isComeback() {
      return this.hp > 0 && this.hp < COMEBACK_HP && this.state !== 'ko';
    },

    /** Restore the fighter for a new round. roundsWon spans the match. */
    reset(nx, nfacing) {
      this.x = nx;
      this.y = VIEW.ground;
      this.vx = 0;
      this.vy = 0;
      this.facing = nfacing >= 0 ? 1 : -1;
      this.hp = MAX_HP;
      this.meter = 0;
      this.state = 'idle';
      this.t = 0;
      this.move = null;
      this.hasHit = false;
      this.walkPhase = 0;
      this.blockHeld = false;
      this.comebackAnnounced = false;
    },

    /**
     * Begin an attack ('light'|'heavy'|'special'). Only from idle/walk.
     * Special costs meter (deducted up front, refused when short).
     * Lunge velocity is applied at once; update() bleeds it off over
     * the swing so the fighter does not slide through the whole attack.
     * Returns true when the attack started, false otherwise.
     */
    startMove(key) {
      if (this.state !== 'idle' && this.state !== 'walk') return false;
      const moveDef = this.def.moves[key];
      if (!moveDef) return false;
      if (key === 'special') {
        const cost = moveDef.cost || 0;
        if (this.meter < cost) return false;
        this.meter -= cost;
      }
      this.state = 'attack';
      this.t = 0;
      this.move = { key, ...moveDef };
      this.hasHit = false;
      this.attackId += 1;
      this.vx = this.facing * (moveDef.lunge || 0);
      return true;
    },

    /**
     * Advance one frame. input = { left, right, jump, light, heavy,
     * special, block }, all booleans. light/heavy/special/jump are EDGE
     * pulses (true only on the pressed frame); left/right/block are HELD.
     * dt is the frame delta in seconds (STEP = 1/60).
     */
    update(input, dt) {
      this.blockHeld = !!(input && input.block);
      this.t += 1; // t counts frames in the current state

      // Terminal / cinematic states: time passes, nothing else moves.
      // 'win' gets a small bounce from the renderer, which reads t.
      if (this.state === 'ko' || this.state === 'win' || this.state === 'intro') {
        this.vx = 0;
        this.vy = 0;
        return;
      }

      // Comeback burn (V2): while alight the spirit meter drains steadily.
      // That is the price of the comeback — no saving for a special and
      // no carry-over while burning (see BUILD-REPORT-V2.md).
      if (this.isComeback()) {
        this.meter = Math.max(0, this.meter - COMEBACK_DRAIN_PER_SEC * dt);
      }

      // Attack: ride out startup + active + recovery, then recover.
      if (this.state === 'attack') {
        const mv = this.move;
        const total = mv ? mv.startup + mv.active + mv.recovery : 1;
        this.x += this.vx * dt; // lunge carries the fighter forward
        this.vx *= Math.max(0, 1 - VX_DECAY * dt);
        if (this.t >= total) {
          this.state = 'idle';
          this.t = 0;
          this.move = null;
          this.vx = 0;
        }
        this.x = clampX(this.x);
        return;
      }

      // Hitstun / knocked down: slide with knockback, fall with gravity,
      // then recover. A launching hit leaves the fighter airborne, but
      // gravity brings them back inside the 40-frame down window.
      if (this.state === 'hit' || this.state === 'down') {
        const down = this.state === 'down';
        const limit = down ? DOWN_FRAMES : HITSTUN_FRAMES;
        this.x += this.vx * dt;
        this.vx *= Math.max(0, 1 - VX_DECAY * dt);
        this.applyAir(dt);
        if (this.t >= limit) {
          this.state = 'idle';
          this.t = 0;
          this.vx = 0;
          if (down) { this.vy = 0; this.y = VIEW.ground; }
        }
        this.x = clampX(this.x);
        return;
      }

      // Block: hold while the button is held, release to stand.
      if (this.state === 'block') {
        this.vx = 0;
        if (!input || !input.block) { this.state = 'idle'; this.t = 0; }
        return;
      }

      // Airborne (jump): drift at 80% walk speed, gravity, land.
      if (this.state === 'jump') {
        this.vx = dirOf(input) * this.def.walk * 0.8;
        this.x += this.vx * dt;
        this.applyAir(dt);
        if (this.y >= VIEW.ground) {
          this.y = VIEW.ground;
          this.vy = 0;
          this.vx = 0;
          this.state = 'idle';
          this.t = 0;
        }
        this.x = clampX(this.x);
        return;
      }

      // Grounded and actionable (idle / walk).
      // Block takes priority over walking: holding block plants the feet.
      if (input && input.block) {
        this.state = 'block';
        this.t = 0;
        this.vx = 0;
        return;
      }
      // Attack inputs are edge pulses; one press starts one swing.
      if (input && input.light) { this.startMove('light'); return; }
      if (input && input.heavy) { this.startMove('heavy'); return; }
      if (input && input.special) { this.startMove('special'); return; }
      // Jump is an edge pulse and only works from the ground.
      if (input && input.jump && this.y >= VIEW.ground) {
        this.vy = -this.def.jumpV;
        this.state = 'jump';
        this.t = 0;
        this.vx = 0;
        return;
      }
      // Walk: exactly one direction held moves the fighter; both or
      // neither means standing still.
      const dir = dirOf(input);
      if (dir !== 0) {
        this.vx = dir * this.def.walk;
        this.x += this.vx * dt;
        this.walkPhase += dt * 10;
        this.state = 'walk';
      } else {
        this.vx = 0;
        this.state = 'idle';
      }
      this.x = clampX(this.x);
    },

    /** Gravity + floor integration shared by jump / hit / down. */
    applyAir(dt) {
      if (this.y < VIEW.ground || this.vy !== 0) {
        this.vy += GRAVITY * dt;
        this.y += this.vy * dt;
        if (this.y >= VIEW.ground) { this.y = VIEW.ground; this.vy = 0; }
      }
    },

    /**
     * Active damaging box of the current swing, or null. Live only in
     * the active frames (startup <= t < startup + active). Starts just
     * ahead of the body and extends `range` px in the facing direction;
     * vertically it covers the upper body (70px tall, top at
     * y - height * 0.85, since y is the feet).
     */
    attackBox() {
      if (this.state !== 'attack' || !this.move) return null;
      const mv = this.move;
      if (this.t < mv.startup || this.t >= mv.startup + mv.active) return null;
      const bx = this.facing === 1
        ? this.x + this.width * 0.2
        : this.x - this.width * 0.2 - mv.range;
      return { x: bx, y: this.y - this.height * 0.85, w: mv.range, h: 70, move: mv, key: mv.key, owner: this };
    },

    /**
     * Hittable body box. Standing it is the full body; knocked down or
     * KO'd the fighter is on the floor, so the box is low and a little
     * wider (the sprawled body).
     */
    hurtBox() {
      if (this.state === 'down' || this.state === 'ko') {
        return { x: this.x - this.width / 2, y: this.y - 40, w: this.width + 30, h: 40 };
      }
      return { x: this.x - this.width / 2, y: this.y - this.height, w: this.width, h: this.height };
    },

    /**
     * Resolve an incoming attack att = { move, key, owner },
     * opts = { perfect: boolean } (perfectly timed block).
     * Returns { blocked, perfect, ko, damage }.
     * Blocked: chip damage only, no hitstun (state stays 'block'),
     * +6 meter; a perfect block takes no chip at all.
     * Clean hit: full damage, +4 meter, knockback away from the
     * attacker; a launching move knocks the fighter down instead of
     * hitstun. Lethal damage ends in 'ko'.
     */
    takeHit(att, opts) {
      const mv = att.move;
      const perfect = !!(opts && opts.perfect);
      if (this.state === 'block' || (this.blockHeld && this.state === 'block')) {
        if (perfect) return { blocked: true, perfect: true, ko: false, damage: 0 };
        this.hp -= mv.chip;
        this.meter = Math.min(MAX_METER, this.meter + 6);
        // Chip damage can still finish a fighter: a blocked fighter at
        // 1 HP does not stand forever. Lethal chip ends in 'ko'.
        if (this.hp <= 0) {
          this.hp = 0;
          this.state = 'ko';
          this.t = 0;
          return { blocked: true, perfect: false, ko: true, damage: mv.chip };
        }
        return { blocked: true, perfect: false, ko: false, damage: mv.chip };
      }
      // Comeback modifiers (V2): a burning fighter deals 1.5x damage and
      // takes 1.25x damage — the comeback is a gamble, not a free buff.
      // Chip damage on a block is NOT scaled: blocking stays the safe answer.
      let dmg = mv.damage;
      if (att.owner && att.owner.isComeback && att.owner.isComeback()) {
        dmg = Math.ceil(dmg * COMEBACK_DMG_OUT);
      }
      if (this.isComeback()) dmg = Math.ceil(dmg * COMEBACK_DMG_IN);
      this.hp -= dmg;
      this.meter = Math.min(MAX_METER, this.meter + 4);
      const away = att.owner && att.owner.x < this.x ? 1 : -1;
      this.vx = away * mv.knock;
      if (mv.launch) { this.vy = -mv.launch; this.state = 'down'; }
      else { this.state = 'hit'; }
      this.t = 0;
      if (this.hp <= 0) {
        this.hp = 0;
        this.state = 'ko';
        this.t = 0;
        return { blocked: false, perfect: false, ko: true, damage: dmg };
      }
      return { blocked: false, perfect: false, ko: false, damage: dmg };
    },
  };

  return fighter;
}

// Keep a fighter inside the stage walls (70px margin each side).
function clampX(x) {
  return Math.min(VIEW.w - 70, Math.max(70, x));
}

// Held horizontal direction: -1 left, +1 right, 0 none / both held.
function dirOf(input) {
  if (!input) return 0;
  if (input.left && !input.right) return -1;
  if (input.right && !input.left) return 1;
  return 0;
}
