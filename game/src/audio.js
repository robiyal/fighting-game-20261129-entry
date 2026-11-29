// EMBER CLASH — audio: every sound is synthesized with Web Audio, no files.
// A thump for hits, a metallic clink for blocks, a bright chirp for a perfect
// block, a sweep for specials, a boom for K.O., a bell for the round.
export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    muted: false,
    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.35;
        this.master.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
      }
    },
    tone(freq, dur, type, vol, slideTo) {
      if (!this.ctx || !this.master) return;
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    noise(dur, vol, lowpass) {
      if (!this.ctx || !this.master) return;
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    },
    sfx(name) {
      this.ensure();
      if (!this.ctx) return;
      switch (name) {
        case 'hit':
          this.noise(0.09, 0.5, 900);
          this.tone(140, 0.12, 'sine', 0.5, 60);
          break;
        case 'heavy':
          this.noise(0.16, 0.6, 700);
          this.tone(110, 0.2, 'sine', 0.6, 45);
          break;
        case 'block':
          this.tone(620, 0.07, 'square', 0.22, 480);
          this.noise(0.05, 0.2, 3000);
          break;
        case 'perfect':
          this.tone(880, 0.09, 'triangle', 0.35);
          this.tone(1320, 0.12, 'triangle', 0.3);
          break;
        case 'special':
          this.tone(220, 0.35, 'sawtooth', 0.3, 880);
          this.noise(0.25, 0.25, 2400);
          break;
        case 'ko':
          this.noise(0.5, 0.7, 500);
          this.tone(90, 0.5, 'sine', 0.7, 30);
          break;
        case 'bell':
          this.tone(1046, 0.5, 'triangle', 0.4);
          this.tone(1568, 0.4, 'triangle', 0.25);
          break;
        case 'round':
          this.tone(523, 0.15, 'triangle', 0.3);
          this.tone(784, 0.2, 'triangle', 0.3);
          break;
        default:
          break;
      }
    },
    toggleMute() {
      this.muted = !this.muted;
      try {
        localStorage.setItem('emberclash-muted', this.muted ? '1' : '0');
      } catch {
        // storage unavailable; mute still applies for this session
      }
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
      return this.muted;
    },
  };
  try {
    audio.muted = localStorage.getItem('emberclash-muted') === '1';
  } catch {
    audio.muted = false;
  }
  return audio;
}
