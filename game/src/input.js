// EMBER CLASH — input: keyboard for two players on one screen.
// P1: A/D move, W jump, S block, F light, G heavy, H special.
// P2: arrows move/jump/block, , light, . heavy, / special.
// Enter starts, R restarts, M mutes. Edge pulses: light/heavy/special/jump
// are true only on the frame the key goes down.
const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  light: 'Comma', heavy: 'Period', special: 'Slash',
};
const EDGE_KEYS = ['jump', 'light', 'heavy', 'special'];

export class Keyboard {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Slash'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    };
    this.onKeyUp = (e) => this.down.delete(e.code);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  readPlayer(map) {
    const out = {};
    for (const [action, code] of Object.entries(map)) {
      out[action] = EDGE_KEYS.includes(action) ? this.pressed.has(code) : this.down.has(code);
    }
    return out;
  }

  // One frame of input for both players, plus UI keys. Call once per step.
  poll() {
    const p1 = this.readPlayer(P1_KEYS);
    const p2 = this.readPlayer(P2_KEYS);
    const ui = {
      start: this.pressed.has('Enter') || this.pressed.has('NumpadEnter'),
      restart: this.pressed.has('KeyR'),
      mute: this.pressed.has('KeyM'),
      demo: this.pressed.has('KeyT'),
    };
    this.pressed.clear();
    return { p1, p2, ui };
  }
}
