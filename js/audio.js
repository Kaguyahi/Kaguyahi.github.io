// 轻量 WebAudio 音效引擎：无需任何外部音频资源
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ambientStarted = false;
  }

  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
    } catch (e) { /* audio unavailable */ }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.05);
  }

  _tone({ freq = 440, endFreq = null, dur = 0.15, type = 'sine', gain = 0.08, delay = 0, attack = 0.008 }) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(this.master);
      osc.start(t0); osc.stop(t0 + dur + 0.03);
    } catch (e) { /* ignore */ }
  }

  _noise({ dur = 0.2, gain = 0.05, freq = 900, q = 0.8, delay = 0, sweepTo = null }) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const flt = this.ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.setValueAtTime(freq, t0); flt.Q.value = q;
      if (sweepTo) flt.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.05, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt); flt.connect(g); g.connect(this.master);
      src.start(t0); src.stop(t0 + dur + 0.02);
    } catch (e) { /* ignore */ }
  }

  hover() { this._tone({ freq: 1560, dur: 0.045, type: 'sine', gain: 0.025 }); }
  click() {
    this._tone({ freq: 880, endFreq: 1320, dur: 0.09, type: 'triangle', gain: 0.06 });
    this._tone({ freq: 1760, dur: 0.07, type: 'sine', gain: 0.03, delay: 0.03 });
  }
  open() {
    this._noise({ dur: 0.22, gain: 0.035, freq: 500, sweepTo: 2600, q: 0.7 });
    this._tone({ freq: 520, endFreq: 880, dur: 0.16, type: 'sine', gain: 0.05 });
  }
  close() {
    this._noise({ dur: 0.18, gain: 0.03, freq: 1800, sweepTo: 420, q: 0.7 });
    this._tone({ freq: 700, endFreq: 440, dur: 0.14, type: 'sine', gain: 0.04 });
  }
  start() {
    // iconic rising sequence
    const seq = [392, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    seq.forEach((f, i) => {
      this._tone({ freq: f, dur: 0.5, type: 'triangle', gain: 0.055, delay: i * 0.11, attack: 0.02 });
      this._tone({ freq: f * 2, dur: 0.4, type: 'sine', gain: 0.022, delay: i * 0.11 });
    });
    this._noise({ dur: 1.3, gain: 0.05, freq: 300, sweepTo: 4200, q: 0.6, delay: 0.1 });
    this._tone({ freq: 98, endFreq: 65.4, dur: 1.2, type: 'sawtooth', gain: 0.035, delay: 0.2 });
  }
  whoosh() {
    this._noise({ dur: 0.5, gain: 0.035, freq: 400, sweepTo: 1400, q: 0.6 });
  }
  teleport() {
    this._noise({ dur: 1.5, gain: 0.085, freq: 260, sweepTo: 5200, q: 0.55 });
    const seq = [523.25, 783.99, 1046.5, 1567.98, 2093];
    seq.forEach((f, i) => {
      this._tone({ freq: f, endFreq: f * 1.5, dur: 0.55, type: 'sine', gain: 0.06, delay: 0.14 + i * 0.16, attack: 0.03 });
      this._tone({ freq: f / 2, dur: 0.7, type: 'triangle', gain: 0.035, delay: 0.14 + i * 0.16 });
    });
    this._tone({ freq: 110, endFreq: 55, dur: 1.5, type: 'sine', gain: 0.09, delay: 0.1 });
  }
  unlinked() {
    this._tone({ freq: 660, dur: 0.18, type: 'triangle', gain: 0.06 });
    this._tone({ freq: 440, dur: 0.3, type: 'triangle', gain: 0.06, delay: 0.16 });
    this._noise({ dur: 0.25, gain: 0.025, freq: 700, sweepTo: 300, q: 0.8, delay: 0.05 });
  }
  arrive() {
    this._tone({ freq: 1046.5, dur: 0.35, type: 'sine', gain: 0.045 });
    this._tone({ freq: 1318.5, dur: 0.45, type: 'sine', gain: 0.04, delay: 0.08 });
  }

  startAmbient() {
    if (!this.ctx || this.ambientStarted) return;
    this.ambientStarted = true;
    try {
      const len = Math.floor(this.ctx.sampleRate * 4);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const flt = this.ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 420;
      const g = this.ctx.createGain(); g.gain.value = 0.11;
      const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.08;
      const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.045;
      lfo.connect(lfoGain); lfoGain.connect(g.gain);
      src.connect(flt); flt.connect(g); g.connect(this.master);
      src.start(); lfo.start();
      // very soft warm pad
      for (const [f, gain] of [[130.8, 0.014], [196, 0.011], [329.6, 0.007]]) {
        const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        const og = this.ctx.createGain(); og.gain.value = gain;
        const ol = this.ctx.createOscillator(); ol.frequency.value = 0.05 + Math.random() * 0.05;
        const olg = this.ctx.createGain(); olg.gain.value = gain * 0.5;
        ol.connect(olg); olg.connect(og.gain);
        o.connect(og); og.connect(this.master);
        o.start(); ol.start();
      }
    } catch (e) { /* ignore */ }
  }
}
