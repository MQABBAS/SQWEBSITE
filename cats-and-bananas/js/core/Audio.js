import { Save } from './Save.js';

// All sounds are synthesised with the Web Audio API, so no audio files are needed.
// Real recorded sounds can replace these later.
let ctx = null, master = null, musicGain = null, sfxGain = null;

const THEMES = {
  title:  { base: 392, tempo: 0.30, notes: [0, 4, 7, 12, 9, 7, 4, 2, 0, 4, 7, 9, 7, 4, 2, 4], bass: [0, 0, 5, 5, 7, 7, 5, 5] },
  map:    { base: 349, tempo: 0.34, notes: [0, 2, 4, 7, 4, 2, 0, 9, 7, 4, 2, 4, 7, 9, 12, 7], bass: [0, 5, 7, 5] },
  lab:    { base: 330, tempo: 0.42, notes: [0, 3, 7, 3, 5, 3, 0, -2, 0, 3, 7, 10, 8, 7, 3, 2], bass: [0, 0, -4, -4, -2, -2, -5, -5] },
  street: { base: 440, tempo: 0.28, notes: [0, 2, 4, 7, 9, 7, 4, 2, 4, 7, 9, 12, 9, 7, 4, 2], bass: [0, 0, 5, 5, 7, 7, 0, 0] },
  forest: { base: 392, tempo: 0.36, notes: [0, 4, 7, 11, 9, 7, 4, 2, 0, 2, 4, 7, 4, 2, 0, -1], bass: [0, 0, -3, -3, 5, 5, 7, 7] },
  beach:  { base: 466, tempo: 0.26, notes: [0, 4, 7, 4, 9, 7, 4, 7, 0, 4, 7, 12, 11, 9, 7, 4], bass: [0, 5, 7, 5, 0, 5, 7, 0] },
  mountain: { base: 349, tempo: 0.48, notes: [0, 7, 12, 7, 14, 12, 7, 5, 0, 7, 12, 16, 14, 12, 7, 9], bass: [0, 0, 5, 5, -2, -2, 3, 3] },
  haven:  { base: 523, tempo: 0.3, notes: [0, 4, 7, 12, 11, 7, 9, 7, 5, 4, 2, 4, 7, 9, 12, 7], bass: [0, 0, 5, 5, 7, 7, 0, 0] },
  ending: { base: 392, tempo: 0.4, notes: [0, 4, 7, 12, 7, 4, 9, 7, 5, 9, 12, 9, 7, 4, 2, 0], bass: [0, 5, 7, 0, -3, 5, 7, 0] },
};

export const Audio = {
  current: null,
  timer: null,

  unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.connect(master);
    sfxGain = ctx.createGain(); sfxGain.connect(master);
    this.apply();
  },

  apply() {
    if (!ctx) return;
    const s = Save.data.settings;
    musicGain.gain.value = s.music ? 0.12 : 0;
    sfxGain.gain.value = s.sfx ? 0.55 : 0;
  },

  tone(freq, dur, { type = 'sine', vol = 0.3, slide = 1, delay = 0, music = false } = {}) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(music ? musicGain : sfxGain);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  },

  sfx(name) {
    if (!ctx) return;
    const T = (f, d, o) => this.tone(f, d, o);
    switch (name) {
      case 'boop': T(660, 0.08, { type: 'triangle', vol: 0.3 }); break;
      case 'pop': T(480, 0.1, { vol: 0.4, slide: 2 }); break;
      case 'bigpop': T(160, 0.4, { vol: 0.6, slide: 3 }); T(900, 0.25, { type: 'triangle', vol: 0.3, delay: 0.05, slide: 0.5 }); break;
      case 'clank': T(1300, 0.06, { type: 'square', vol: 0.1 }); T(820, 0.09, { type: 'square', vol: 0.09, delay: 0.04 }); break;
      case 'coin': T(988, 0.08, { type: 'square', vol: 0.1 }); T(1319, 0.2, { type: 'square', vol: 0.1, delay: 0.07 }); break;
      case 'chime': [523, 659, 784].forEach((f, i) => T(f, 0.28, { type: 'triangle', vol: 0.25, delay: i * 0.07 })); break;
      case 'jump': T(300, 0.2, { type: 'triangle', vol: 0.22, slide: 2.3 }); break;
      case 'oops': T(420, 0.25, { type: 'triangle', vol: 0.3, slide: 0.5 }); T(300, 0.35, { type: 'triangle', vol: 0.25, delay: 0.16, slide: 0.6 }); break;
      case 'snort': T(110, 0.28, { type: 'sawtooth', vol: 0.1, slide: 1.5 }); break;
      case 'talk': T(520 + Math.random() * 140, 0.05, { type: 'triangle', vol: 0.14 }); break;
      case 'nom': T(300, 0.07, { vol: 0.3 }); T(360, 0.07, { vol: 0.3, delay: 0.12 }); T(320, 0.07, { vol: 0.3, delay: 0.24 }); break;
      case 'gulp': T(260, 0.12, { vol: 0.35, slide: 1.8 }); T(240, 0.12, { vol: 0.3, delay: 0.16, slide: 1.8 }); break;
      case 'powerup': [392, 523, 659, 784, 1046].forEach((f, i) => T(f, 0.16, { type: 'triangle', vol: 0.22, delay: i * 0.06 })); break;
      case 'magic': [880, 1175, 1397, 1760, 2093].forEach((f, i) => T(f, 0.35, { vol: 0.16, delay: i * 0.05 })); break;
      case 'meow': T(720, 0.38, { type: 'triangle', vol: 0.25, slide: 0.6 }); break;
      case 'bawk': T(520, 0.08, { type: 'square', vol: 0.1 }); T(760, 0.22, { type: 'square', vol: 0.1, delay: 0.1, slide: 0.7 }); break;
      case 'fanfare': [523, 659, 784, 1046, 784, 1046].forEach((f, i) => T(f, 0.24, { type: 'triangle', vol: 0.25, delay: i * 0.12 })); break;
      case 'drip': T(1500, 0.07, { vol: 0.1, slide: 0.45 }); break;
      case 'open': T(260, 0.35, { type: 'triangle', vol: 0.3, slide: 2.5 }); break;
      case 'yawn': T(400, 0.8, { type: 'triangle', vol: 0.2, slide: 0.5 }); break;
      case 'whoosh': T(900, 0.45, { type: 'sawtooth', vol: 0.05, slide: 0.3 }); T(500, 0.5, { vol: 0.12, slide: 0.4, delay: 0.05 }); break;
      case 'splash': T(700, 0.18, { type: 'triangle', vol: 0.2, slide: 0.4 }); T(1200, 0.12, { vol: 0.08, delay: 0.05, slide: 0.5 }); break;
      case 'portal': [300, 450, 600, 900, 1200].forEach((f, i) => T(f, 0.3, { type: 'sine', vol: 0.15, delay: i * 0.05, slide: 1.4 })); break;
      case 'boing': T(220, 0.3, { type: 'triangle', vol: 0.3, slide: 3 }); break;
      case 'bark': T(520, 0.08, { type: 'square', vol: 0.1, slide: 0.7 }); T(480, 0.1, { type: 'square', vol: 0.1, delay: 0.14, slide: 0.7 }); break;
      case 'squawk': T(1000, 0.14, { type: 'sawtooth', vol: 0.06, slide: 0.7 }); T(900, 0.16, { type: 'sawtooth', vol: 0.06, delay: 0.16, slide: 0.6 }); break;
      case 'hoot': T(420, 0.25, { vol: 0.25, slide: 0.9 }); T(380, 0.35, { vol: 0.25, delay: 0.3, slide: 0.9 }); break;
    }
  },

  music(name) {
    if (this.current === name) return;
    this.current = name;
    clearInterval(this.timer);
    if (!name || !THEMES[name]) return;
    const th = THEMES[name];
    let i = 0;
    this.timer = setInterval(() => {
      if (ctx && Save.data.settings.music && ctx.state === 'running') {
        const n = th.notes[i % th.notes.length];
        this.tone(th.base * 2 ** (n / 12), th.tempo * 1.5, { type: 'triangle', vol: 0.16, music: true });
        if (i % 2 === 0) {
          const b = th.bass[(i / 2) % th.bass.length];
          this.tone(th.base / 2 * 2 ** (b / 12), th.tempo * 2, { vol: 0.22, music: true });
        }
      }
      i++;
    }, th.tempo * 1000);
  },
};
