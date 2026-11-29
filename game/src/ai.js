// EMBER CLASH — ai: one policy that plays both fighters (demo mode and the
// staged screenshots). It reads range, knows each move's reach, blocks when
// the foe winds up, and spends its spirit when the special can land.
// Returns fresh input objects with edge pulses, like the keyboard does.
import { VIEW } from './config.js';

export function createAI(difficulty = 1) {
  const brain = {
    cooldown: 0,
    blockUntil: 0,
    nextBlockAt: 0,
    jumpAt: 0,
    frame: 0,
    decide(world, me, foe, rng) {
      this.frame += 1;
      const out = { left: false, right: false, jump: false, light: false, heavy: false, special: false, block: false };
      if (me.state === 'ko' || me.state === 'down' || me.state === 'win') return out;
      const dist = Math.abs(foe.x - me.x);
      const toward = foe.x > me.x ? 'right' : 'left';
      const away = foe.x > me.x ? 'left' : 'right';
      const light = me.def.moves.light;
      const heavy = me.def.moves.heavy;
      const special = me.def.moves.special;
      if (this.cooldown > 0) this.cooldown -= 1;

      // Block: foe is winding up or mid-swing and close. A block lasts at
      // most 10 frames and cannot restart for 40 frames after it ends, so
      // a fighter pinned in block still gets windows to strike back; a foe
      // in recovery is a punish window, never a reason to block.
      const foeMove = foe.state === 'attack' ? foe.move : null;
      const foeAttacking = !!foeMove && foe.t >= foeMove.startup - 4 && foe.t <= foeMove.startup + foeMove.active;
      if (foeAttacking && dist < (foeMove.range + 120) && this.frame >= this.nextBlockAt && rng() < 0.55 * difficulty) {
        out.block = true;
        this.blockUntil = this.frame + 10;
        this.nextBlockAt = this.frame + 40;
        return out;
      }
      if (this.frame < this.blockUntil) {
        out.block = true;
        return out;
      }

      // Spend spirit: special when in range and the foe is not blocking.
      if (me.meter >= (special.cost || 50) && this.cooldown === 0 && foe.state !== 'block') {
        const inRange = special.projectile ? dist > 200 && dist < 700 : dist < special.range + 30;
        if (inRange && rng() < 0.5) {
          out.special = true;
          this.cooldown = 50;
          return out;
        }
      }

      // Attack when a move can reach; heavy sometimes, to keep the mix honest.
      // V2: true reach of a move from the current centre distance — the
      // swing starts ahead of the body, crosses the enforced gap, and the
      // lunge closes distance during startup. With MIN_GAP the fighters
      // never stand at 100px, so the old `range + 15` trigger would never
      // fire and the AI would walk in place forever.
      const reachOf = (mv) => (mv.range || 0) + 0.2 * me.width + foe.width / 2
        + ((mv.lunge || 0) * (mv.startup || 0)) / 60 - 10;
      if (this.cooldown === 0 && me.state !== 'attack') {
        if (dist < reachOf(light) && rng() < 0.75) {
          out.light = true;
          this.cooldown = 26;
          return out;
        }
        if (dist < reachOf(heavy) && rng() < 0.45) {
          out.heavy = true;
          this.cooldown = 40;
          return out;
        }
      }

      // Move: close the gap to my light range, or back off after whiffing.
      // V2: stop just inside light reach (the enforced gap is already in
      // reachOf), so the fighter plants its feet and strikes instead of
      // pressing against the invisible wall.
      const want = reachOf(light) * 0.85;
      if (dist > want + 12) {
        out[toward] = true;
        // Occasional jump-in to close distance fast.
        if (dist > 320 && this.frame > this.jumpAt && rng() < 0.02) {
          out.jump = true;
          this.jumpAt = this.frame + 240;
        }
      } else if (dist < 55 && rng() < 0.3) {
        out[away] = true;
      }
      return out;
    },
  };
  return brain;
}

// Drive a whole AI-vs-AI step: returns [input1, input2] for world.step.
export function aiVersus(world, ai1, ai2, rng) {
  const [f1, f2] = world.fighters;
  return [ai1.decide(world, f1, f2, rng), ai2.decide(world, f2, f1, rng)];
}
