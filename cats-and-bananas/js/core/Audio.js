import { Save } from './Save.js';

// All sounds are synthesised with the Web Audio API, so no audio files are needed.
// Real recorded sounds can replace these later.
let ctx = null, master = null, musicGain = null, sfxGain = null, noiseBuf = null, droneNodes = null, engineNodes = null;

const THEMES = {
  title:  { base: 392, tempo: 0.30, notes: [0, 4, 7, 12, 9, 7, 4, 2, 0, 4, 7, 9, 7, 4, 2, 4], bass: [0, 0, 5, 5, 7, 7, 5, 5] },
  map:    { base: 349, tempo: 0.34, notes: [0, 2, 4, 7, 4, 2, 0, 9, 7, 4, 2, 4, 7, 9, 12, 7], bass: [0, 5, 7, 5] },
  lab:    { base: 330, tempo: 0.42, notes: [0, 3, 7, 3, 5, 3, 0, -2, 0, 3, 7, 10, 8, 7, 3, 2], bass: [0, 0, -4, -4, -2, -2, -5, -5] },
  street: { base: 440, tempo: 0.28, notes: [0, 2, 4, 7, 9, 7, 4, 2, 4, 7, 9, 12, 9, 7, 4, 2], bass: [0, 0, 5, 5, 7, 7, 0, 0] },
  forest: { base: 392, tempo: 0.36, notes: [0, 4, 7, 11, 9, 7, 4, 2, 0, 2, 4, 7, 4, 2, 0, -1], bass: [0, 0, -3, -3, 5, 5, 7, 7] },
  beach:  { base: 466, tempo: 0.26, notes: [0, 4, 7, 4, 9, 7, 4, 7, 0, 4, 7, 12, 11, 9, 7, 4], bass: [0, 5, 7, 5, 0, 5, 7, 0] },
  mountain: { base: 349, tempo: 0.48, notes: [0, 7, 12, 7, 14, 12, 7, 5, 0, 7, 12, 16, 14, 12, 7, 9], bass: [0, 0, 5, 5, -2, -2, 3, 3] },
  haven:  { base: 523, tempo: 0.3, notes: [0, 4, 7, 12, 11, 7, 9, 7, 5, 4, 2, 4, 7, 9, 12, 7], bass: [0, 0, 5, 5, 7, 7, 0, 0] },
  // 👽 the alien battle: loud, fast, minor key with tritones, a heartbeat kick and screeches
  alien:  { base: 110, tempo: 0.17, wave: 'square', gain: 0.4, calmGain: 0.18, kick: true, screech: true, drone: true,
            notes: [0, 6, 1, 6, 0, 6, 3, -1, 0, 6, 1, 7, 6, 3, 1, -2], bass: [0, 0, 6, 6, 1, 1, -1, -1] },
  // 🚀 Chapter 2
  space:  { base: 330, tempo: 0.44, notes: [0, 7, 12, 14, 12, 7, 4, 7, 0, 7, 11, 14, 16, 14, 11, 7], bass: [0, 0, 4, 4, 5, 5, 7, 7] },
  moon:   { base: 392, tempo: 0.5, notes: [0, 4, 9, 12, 16, 12, 9, 4, 2, 5, 9, 14, 12, 9, 5, 2], bass: [0, 0, 9, 9, 5, 5, 7, 7] },
  bloop:  { base: 494, tempo: 0.22, notes: [0, 4, 7, 9, 7, 4, 0, 12, 11, 7, 4, 7, 9, 11, 12, 7], bass: [0, 7, 5, 7, 0, 7, 5, 4] },
  rocket: { base: 440, tempo: 0.18, notes: [0, 0, 7, 0, 12, 0, 7, 4, 0, 0, 7, 0, 14, 12, 11, 7], bass: [0, 0, 0, 0, 5, 5, 7, 7], kick: true },
  gloom:  { base: 262, tempo: 0.4, notes: [0, 3, 7, 3, 8, 7, 3, 2, 0, 3, 7, 10, 8, 7, 5, 3], bass: [0, 0, 8, 8, 5, 5, 7, 7] },
  crown:  { base: 196, tempo: 0.19, wave: 'square', gain: 0.28, calmGain: 0.14, kick: true,
            notes: [0, 3, 7, 12, 10, 7, 3, 7, 0, 3, 8, 12, 15, 12, 8, 7], bass: [0, 0, 8, 8, 3, 3, 7, 7] },
  friends: { base: 523, tempo: 0.24, notes: [0, 4, 7, 12, 16, 12, 7, 4, 5, 9, 12, 17, 16, 12, 7, 12], bass: [0, 0, 5, 5, 7, 7, 0, 0] },
  // 🧱 Chapter 3
  cubehaven: { base: 440, tempo: 0.25, wave: 'triangle', notes: [0, 4, 7, 4, 9, 7, 4, 2, 0, 2, 4, 7, 9, 12, 9, 7], bass: [0, 0, 5, 5, 9, 9, 7, 7] },
  night:  { base: 330, tempo: 0.55, notes: [0, 4, 7, 11, 12, 11, 7, 4, 2, 5, 9, 12, 11, 9, 5, 2], bass: [0, 0, 9, 9, 5, 5, 7, 7] },
  caves:  { base: 294, tempo: 0.42, wave: 'triangle', notes: [0, 7, 3, 7, 10, 7, 3, 2, 0, 7, 3, 7, 12, 10, 7, 5], bass: [0, 0, 8, 8, 5, 5, 7, 7] },
  sky:    { base: 523, tempo: 0.32, notes: [0, 7, 12, 16, 14, 12, 7, 9, 5, 9, 12, 17, 16, 14, 12, 7], bass: [0, 0, 5, 5, 7, 7, 4, 4] },
  ruins:  { base: 349, tempo: 0.3, wave: 'triangle', notes: [0, 1, 4, 5, 7, 5, 4, 1, 0, 1, 4, 7, 8, 7, 5, 4], bass: [0, 0, 5, 5, 1, 1, 0, 0] },
  minecart: { base: 440, tempo: 0.15, notes: [0, 4, 7, 12, 7, 4, 0, 4, 5, 9, 12, 9, 7, 11, 14, 11], bass: [0, 0, 5, 5, 7, 7, 0, 0], kick: true },
  grumblock: { base: 147, tempo: 0.21, wave: 'square', gain: 0.26, calmGain: 0.13, kick: true,
            notes: [0, 0, 7, 5, 3, 0, 3, 5, 0, 0, 7, 10, 8, 7, 5, 3], bass: [0, 0, 5, 5, 3, 3, 7, 7] },
  builders: { base: 523, tempo: 0.22, wave: 'triangle', notes: [0, 4, 7, 12, 9, 12, 16, 12, 5, 9, 12, 17, 14, 12, 11, 7], bass: [0, 0, 5, 5, 9, 9, 7, 7], kick: true },
  // 🏁 Banana Hill Rally
  rally:  { base: 392, tempo: 0.2, wave: 'triangle', notes: [0, 4, 7, 9, 7, 4, 7, 12, 9, 7, 4, 2, 4, 7, 9, 7], bass: [0, 0, 5, 5, 7, 7, 5, 5], kick: true },
  rallyMoon: { base: 330, tempo: 0.3, notes: [0, 7, 12, 7, 14, 12, 9, 7, 5, 9, 12, 16, 14, 12, 9, 7], bass: [0, 0, 9, 9, 5, 5, 7, 7] },
  // 🏃 Banana Dash
  dash:   { base: 440, tempo: 0.16, wave: 'triangle', notes: [0, 7, 4, 7, 9, 7, 4, 2, 0, 4, 7, 12, 11, 9, 7, 4], bass: [0, 0, 5, 5, 9, 9, 7, 7], kick: true },
  // 🧩 Block Pop (calm)
  blockpop: { base: 523, tempo: 0.42, notes: [0, 4, 7, 11, 9, 7, 4, 2, 0, 2, 4, 7, 9, 7, 4, 0], bass: [0, 0, 9, 9, 5, 5, 7, 7] },
  // 🎉 Party Pack
  party:  { base: 466, tempo: 0.17, wave: 'triangle', notes: [0, 4, 7, 4, 9, 7, 12, 7, 5, 9, 12, 9, 7, 4, 2, 4], bass: [0, 0, 5, 5, 7, 7, 0, 0], kick: true },
  // 🕹️ Minigame Arcade
  arcade: { base: 523, tempo: 0.14, wave: 'square', notes: [0, 12, 7, 12, 4, 12, 7, 12, 5, 12, 9, 12, 7, 11, 14, 11], bass: [0, 0, 5, 5, 7, 7, 0, 0], kick: true },
  // 🌱 Banana Garden (sunny and bouncy)
  garden: { base: 494, tempo: 0.26, wave: 'triangle', notes: [0, 4, 7, 9, 7, 4, 2, 4, 5, 9, 12, 9, 7, 5, 4, 2], bass: [0, 0, 5, 5, 7, 7, 0, 0] },
  // 🎣 Fishing: lazy, lapping water
  artstudio: { base: 392, tempo: 0.34, wave: 'triangle', notes: [0, 4, 7, 11, 9, 7, 4, 2, 4, 7, 9, 7, 4, 2, 0, -1], bass: [0, 0, 9, 9, 5, 5, 7, 7] },
  fishing: { base: 330, tempo: 0.3, wave: 'triangle', notes: [0, 4, 7, 4, 9, 7, 4, 2, 0, 2, 4, 7, 4, 2, 0, -1], bass: [0, 0, 5, 5, 0, 0, 7, 7] },
  // 🏎️ Go-Karts: fast and zippy
  karts: { base: 392, tempo: 0.15, wave: 'square', notes: [0, 7, 12, 7, 0, 7, 12, 14, 12, 7, 5, 7, 0, 4, 7, 12], bass: [0, 0, 7, 7, 5, 5, 7, 7] },
  // 🚒 Rescue Heroes: brave and bouncy
  rescue: { base: 440, tempo: 0.2, wave: 'square', notes: [0, 4, 7, 12, 7, 4, 7, 9, 7, 5, 4, 2, 4, 7, 4, 0], bass: [0, 0, 5, 5, 7, 7, 0, 0] },
  // 🦕 Dino Dig: an adventurous stomp
  dino: { base: 392, tempo: 0.26, wave: 'triangle', notes: [0, 0, 7, 5, 3, 5, 7, 10, 12, 10, 7, 5, 3, 2, 0, -2], bass: [0, 0, -4, -4, -2, -2, 0, 0] },
  // 💇 Salon: a sparkly pop groove
  salon: { base: 494, tempo: 0.22, wave: 'square', notes: [0, 7, 12, 7, 9, 7, 4, 2, 0, 4, 7, 11, 12, 11, 7, 4], bass: [0, 0, 9, 9, 5, 5, 7, 7] },
  // 🍰 Bakery: a bouncy café tune
  bakery: { base: 587, tempo: 0.24, wave: 'triangle', notes: [0, 4, 7, 9, 7, 4, 2, 4, 5, 9, 12, 9, 7, 5, 4, 2], bass: [0, 0, 5, 5, 7, 7, 0, 0] },
  // 🐾 Pet Vet: calm and kind
  vet: { base: 523, tempo: 0.3, wave: 'triangle', notes: [0, 4, 7, 12, 11, 7, 4, 2, 0, 2, 4, 9, 7, 4, 2, 0], bass: [0, 0, 5, 5, 9, 9, 7, 7] },
  // 🐴 Horse Stables: a bouncy 6/8-ish country trot
  stables: { base: 440, tempo: 0.22, wave: 'triangle', notes: [0, 4, 7, 4, 9, 7, 4, 2, 0, 2, 4, 7, 9, 12, 9, 7], bass: [0, 7, 5, 7, 0, 7, 2, 7], kick: true },
  // 🎨 Doodle Lab (calm and plinky)
  bridge: { base: 523, tempo: 0.28, wave: 'triangle', notes: [0, 7, 4, 7, 9, 7, 4, 2, 0, 4, 7, 12, 11, 9, 7, 4], bass: [0, 0, 7, 7, 5, 5, 7, 7] },
  fly: { base: 523, tempo: 0.18, wave: 'triangle', notes: [0, 4, 7, 12, 11, 7, 4, 7, 9, 12, 16, 12, 11, 9, 7, 4], bass: [0, 0, 5, 5, 7, 7, 0, 0], kick: true },
  hangar: { base: 392, tempo: 0.22, wave: 'square', gain: 0.24, calmGain: 0.12, kick: true, notes: [0, 7, 0, 7, 5, 4, 2, 0, 0, 7, 12, 7, 5, 7, 4, 2], bass: [0, 0, 5, 5, 0, 0, 7, 7] },
  obby: { base: 494, tempo: 0.2, wave: 'square', gain: 0.22, calmGain: 0.11, kick: true, notes: [0, 4, 7, 4, 9, 7, 12, 7, 5, 9, 12, 9, 7, 4, 2, 4], bass: [0, 0, 5, 5, 7, 7, 4, 4] },
  tower: { base: 440, tempo: 0.24, wave: 'triangle', notes: [0, 7, 4, 7, 9, 7, 4, 2, 0, 4, 7, 12, 11, 7, 9, 7], bass: [0, 0, 9, 9, 5, 5, 7, 7], kick: true },
  airport: { base: 466, tempo: 0.3, wave: 'triangle', notes: [0, 4, 7, 11, 12, 11, 7, 4, 5, 9, 12, 9, 7, 4, 2, 4], bass: [0, 0, 5, 5, 7, 7, 4, 4] },
  guess: { base: 523, tempo: 0.22, wave: 'square', notes: [0, 4, 7, 12, 7, 4, 9, 7, 5, 9, 12, 9, 7, 4, 2, 4], bass: [0, 0, 5, 5, 7, 7, 5, 5] },
  doodle: { base: 587, tempo: 0.34, notes: [0, 4, 7, 4, 9, 7, 4, 2, 0, 2, 4, 7, 12, 9, 7, 4], bass: [0, 0, 5, 5, 9, 9, 7, 7] },
  garage: { base: 440, tempo: 0.3, notes: [0, 4, 7, 4, 5, 9, 12, 9, 7, 11, 14, 11, 12, 7, 4, 7], bass: [0, 5, 7, 0] },
  ending: { base: 392, tempo: 0.4, notes: [0, 4, 7, 12, 7, 4, 9, 7, 5, 9, 12, 9, 7, 4, 2, 0], bass: [0, 5, 7, 0, -3, 5, 7, 0] },
};

export const Audio = {
  current: null,
  timer: null,
  song: null,            // 🎵 Music 2.0 player (js/core/Music.js) for songs with sections and layers

  // the raw Web Audio nodes, for Voice / Music / Ambience
  raw() { return ctx ? { ctx, master, musicGain, sfxGain } : null; },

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
    const th = THEMES[this.current];
    const g = th?.gain ? (s.calmMode ? th.calmGain : th.gain) : 0.12;
    musicGain.gain.value = s.music ? g : 0;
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

  // a burst of filtered white noise (explosions, slime, static, hiss)
  noise(dur, { vol = 0.3, freq = 1200, q = 0.8, filter = 'lowpass', slide = 1, delay = 0, music = false } = {}) {
    if (!ctx) return;
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf;
    f.type = filter; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t0);
    if (slide !== 1) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(music ? musicGain : sfxGain);
    src.start(t0, Math.random()); src.stop(t0 + dur + 0.05);
  },

  // a deep, wobbling rumble that keeps going until switched off
  drone(on) {
    if (!ctx) return;
    if (!on) {
      if (droneNodes) { const n = droneNodes; droneNodes = null; n.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3); setTimeout(() => n.oscs.forEach(o => { try { o.stop(); } catch { /* already stopped */ } }), 1500); }
      return;
    }
    if (droneNodes) return;
    const g = ctx.createGain(); g.gain.value = 0.0001;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
    const oscs = [55, 55.7, 82.4].map((fr, i) => { const o = ctx.createOscillator(); o.type = i === 2 ? 'triangle' : 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(); return o; });
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.35; lg.gain.value = 140; lfo.connect(lg).connect(f.frequency); lfo.start(); oscs.push(lfo);
    f.connect(g).connect(musicGain);
    g.gain.setTargetAtTime(0.5, ctx.currentTime, 0.6);
    droneNodes = { g, oscs };
  },

  // 🏁 a car engine that keeps purring; rpm 0..1 changes its pitch
  engine(on) {
    if (!ctx) return;
    if (!on) {
      if (engineNodes) { const n = engineNodes; engineNodes = null; n.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08); setTimeout(() => n.oscs.forEach(o => { try { o.stop(); } catch { /* already stopped */ } }), 600); }
      return;
    }
    if (engineNodes) return;
    const g = ctx.createGain(); g.gain.value = 0.0001;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 3;
    const a = ctx.createOscillator(), b = ctx.createOscillator();
    a.type = 'sawtooth'; b.type = 'square'; a.frequency.value = 50; b.frequency.value = 25.3;
    const bg = ctx.createGain(); bg.gain.value = 0.5;
    a.connect(f); b.connect(bg).connect(f); f.connect(g).connect(sfxGain);
    a.start(); b.start();
    g.gain.setTargetAtTime(0.16, ctx.currentTime, 0.1);
    engineNodes = { g, f, a, b, oscs: [a, b] };
  },
  engineRpm(r, load = 0) {
    if (!engineNodes) return;
    const n = engineNodes, t = ctx.currentTime, hz = 42 + r * 120;
    n.a.frequency.setTargetAtTime(hz, t, 0.05);
    n.b.frequency.setTargetAtTime(hz / 2 + 0.7, t, 0.05);
    n.f.frequency.setTargetAtTime(300 + r * 900 + load * 600, t, 0.05);
    n.g.gain.setTargetAtTime(0.09 + load * 0.1, t, 0.08);
  },

  // speed the current theme up or down (1 = normal)
  setTempo(mult) {
    if (this.tempoMul === mult) return;
    this.tempoMul = mult;
    const name = this.current; this.current = null; this.music(name);
  },

  sfx(name) {
    if (!ctx) return;
    const T = (f, d, o) => this.tone(f, d, o);
    const N = (d, o) => this.noise(d, o);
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
      // ---- 🚀 chapter 2 ----
      case 'rocket': N(1.8, { vol: 0.35, freq: 600, slide: 0.4 }); T(80, 1.8, { type: 'sawtooth', vol: 0.15, slide: 2.5 }); break;
      case 'bonk': T(180, 0.2, { type: 'square', vol: 0.15, slide: 0.5 }); N(0.2, { vol: 0.3, freq: 400 }); break;
      case 'batPop': T(900, 0.08, { type: 'triangle', vol: 0.2, slide: 2 }); T(1400, 0.1, { vol: 0.12, delay: 0.05 }); N(0.1, { vol: 0.15, freq: 3000, filter: 'highpass' }); break;
      case 'colour': [523, 659, 784, 1046, 1319].forEach((f, i) => T(f, 0.3, { type: 'triangle', vol: 0.15, delay: i * 0.05, slide: 1.05 })); break;
      case 'crownLaugh': for (let i = 0; i < 4; i++) T(300 - i * 30, 0.14, { type: 'square', vol: 0.1, delay: i * 0.16, slide: 0.8 }); break;
      case 'crack': N(0.4, { vol: 0.4, freq: 2500, filter: 'highpass' }); T(1200, 0.3, { type: 'triangle', vol: 0.15, slide: 0.3 }); break;
      case 'twinkle': [1568, 2093, 2637, 3136].forEach((f, i) => T(f, 0.4, { vol: 0.1, delay: i * 0.08 })); break;
      case 'searchlight': T(700, 0.5, { type: 'square', vol: 0.08, slide: 0.7 }); T(700, 0.5, { type: 'square', vol: 0.08, slide: 0.7, delay: 0.55 }); break;
      // ---- 🧱 building ----
      case 'click': T(1200, 0.04, { type: 'square', vol: 0.08 }); break;
      case 'thunk': T(180, 0.09, { type: 'triangle', vol: 0.4, slide: 0.6 }); N(0.06, { vol: 0.15, freq: 900 }); break;
      case 'crunch': N(0.16, { vol: 0.3, freq: 1600, slide: 0.5 }); T(220, 0.08, { type: 'triangle', vol: 0.2, slide: 0.5 }); break;
      case 'chop': N(0.08, { vol: 0.3, freq: 2200 }); T(330, 0.1, { type: 'square', vol: 0.1, slide: 0.5 }); N(0.12, { vol: 0.2, freq: 700, delay: 0.06 }); break;
      case 'fuel': [523, 784, 1046].forEach((f, i) => T(f, 0.12, { type: 'triangle', vol: 0.25, delay: i * 0.05 })); T(200, 0.25, { vol: 0.2, slide: 2.5 }); break;
      case 'flip': [659, 880, 1175, 1568].forEach((f, i) => T(f, 0.18, { type: 'square', vol: 0.08, delay: i * 0.06 })); break;
      case 'boost': N(0.5, { vol: 0.3, freq: 900, slide: 2.5 }); T(120, 0.4, { type: 'sawtooth', vol: 0.08, slide: 2 }); break;
      case 'landing': T(90, 0.18, { vol: 0.5, slide: 0.6 }); N(0.12, { vol: 0.2, freq: 600 }); break;
      case 'skid': N(0.25, { vol: 0.12, freq: 2400, q: 4, filter: 'bandpass' }); break;
      case 'tink': T(1760, 0.12, { type: 'triangle', vol: 0.22 }); T(2637, 0.1, { vol: 0.1, delay: 0.03 }); N(0.12, { vol: 0.18, freq: 3000, filter: 'highpass' }); break;
      case 'tap': N(0.03, { vol: 0.12, freq: 2500 }); break;
      case 'craft': [523, 659, 784].forEach((f, i) => T(f, 0.12, { type: 'triangle', vol: 0.2, delay: i * 0.07 })); N(0.1, { vol: 0.15, freq: 1500, delay: 0.2 }); break;
      case 'crumble': N(0.5, { vol: 0.25, freq: 500, slide: 0.4 }); T(120, 0.4, { type: 'triangle', vol: 0.2, slide: 0.5 }); break;
      case 'stomp': T(70, 0.35, { type: 'sine', vol: 0.6, slide: 0.5 }); N(0.3, { vol: 0.3, freq: 300 }); break;
      case 'rattle': for (let i = 0; i < 4; i++) N(0.04, { vol: 0.12, freq: 1800, delay: i * 0.07 }); break;
      case 'baa': T(440, 0.35, { type: 'sawtooth', vol: 0.06, slide: 0.95 }); T(445, 0.35, { type: 'triangle', vol: 0.1, slide: 0.95 }); break;
      case 'beep': T(880, 0.07, { type: 'square', vol: 0.1 }); T(1320, 0.07, { type: 'square', vol: 0.1, delay: 0.09 }); break;
      case 'snore': T(110, 0.6, { type: 'triangle', vol: 0.15, slide: 1.4 }); break;
      // ---- 🦄 unicorns ----
      case 'neigh': for (let i = 0; i < 6; i++) T(880 - i * 60 + (i % 2) * 120, 0.09, { type: 'triangle', vol: 0.16, delay: i * 0.07, slide: 0.9 }); T(520, 0.3, { type: 'triangle', vol: 0.12, delay: 0.42, slide: 0.7 }); break;
      case 'harp': [523, 659, 784, 988, 1175, 1319, 1568, 2093].forEach((f, i) => T(f, 0.5, { vol: 0.13, delay: i * 0.055 })); break;
      case 'gallop': for (let i = 0; i < 8; i++) T(i % 2 ? 260 : 200, 0.06, { type: 'triangle', vol: 0.2, delay: i * 0.11 - (i % 2) * 0.04, slide: 0.6 }); break;
      case 'wish': [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => T(f, 0.6, { vol: 0.14, delay: i * 0.09 })); T(392, 1.2, { type: 'triangle', vol: 0.12, slide: 2 }); break;
      // ---- 👽 alien invasion ----
      case 'siren': for (let i = 0; i < 3; i++) { T(520, 0.45, { type: 'sawtooth', vol: 0.12, slide: 1.7, delay: i * 0.9 }); T(880, 0.45, { type: 'sawtooth', vol: 0.12, slide: 0.6, delay: i * 0.9 + 0.45 }); } break;
      case 'ufo': for (let i = 0; i < 8; i++) T(300 + (i % 2) * 140, 0.16, { type: 'sine', vol: 0.18, delay: i * 0.12, slide: i % 2 ? 0.8 : 1.25 }); break;
      case 'beam': T(140, 1.6, { type: 'sawtooth', vol: 0.08, slide: 6 }); T(1600, 1.6, { type: 'sine', vol: 0.06, slide: 0.4 }); N(1.4, { vol: 0.08, freq: 3000, filter: 'bandpass', q: 6, slide: 0.3 }); break;
      case 'roar': T(160, 1.2, { type: 'sawtooth', vol: 0.32, slide: 0.35 }); T(110, 1.3, { type: 'square', vol: 0.18, slide: 0.4, delay: 0.05 }); N(1.2, { vol: 0.35, freq: 900, slide: 0.3 }); break;
      case 'screech': T(2200, 0.5, { type: 'sawtooth', vol: 0.1, slide: 0.6 }); T(2350, 0.5, { type: 'sawtooth', vol: 0.08, slide: 0.55 }); N(0.4, { vol: 0.12, freq: 4000, filter: 'highpass' }); break;
      case 'blaster': T(1400, 0.14, { type: 'square', vol: 0.12, slide: 0.25 }); T(700, 0.1, { type: 'triangle', vol: 0.15, slide: 0.4 }); break;
      case 'hitAlien': N(0.22, { vol: 0.35, freq: 700, slide: 0.4 }); T(180, 0.18, { type: 'square', vol: 0.15, slide: 0.5 }); break;
      case 'crit': N(0.3, { vol: 0.4, freq: 1200, slide: 0.3 }); [880, 1320, 1760].forEach((f, i) => T(f, 0.12, { type: 'square', vol: 0.08, delay: i * 0.04 })); break;
      case 'slime': N(0.35, { vol: 0.3, freq: 500, filter: 'bandpass', q: 3, slide: 0.4 }); T(240, 0.3, { vol: 0.2, slide: 0.4 }); break;
      case 'laser': T(1800, 0.7, { type: 'sawtooth', vol: 0.1, slide: 0.3 }); N(0.7, { vol: 0.1, freq: 2500, filter: 'bandpass', q: 5, slide: 0.5 }); break;
      case 'shieldBlock': T(1046, 0.18, { type: 'triangle', vol: 0.2 }); T(1568, 0.25, { type: 'sine', vol: 0.12, delay: 0.04 }); break;
      case 'teleport': T(200, 0.35, { type: 'square', vol: 0.1, slide: 8 }); N(0.3, { vol: 0.15, freq: 5000, filter: 'highpass' }); break;
      case 'heroHurt': T(500, 0.25, { type: 'square', vol: 0.14, slide: 0.45 }); N(0.18, { vol: 0.25, freq: 900 }); break;
      case 'explode': N(1.6, { vol: 0.6, freq: 1500, slide: 0.08 }); T(90, 1.2, { type: 'sine', vol: 0.5, slide: 0.4 }); T(60, 1.4, { type: 'triangle', vol: 0.3, slide: 0.5, delay: 0.1 }); break;
      case 'bubblePop': T(600, 0.1, { vol: 0.3, slide: 2.5 }); T(1200, 0.15, { type: 'triangle', vol: 0.15, delay: 0.06 }); break;
      case 'heartbeat': T(62, 0.16, { vol: 0.6, slide: 0.7 }); T(58, 0.16, { vol: 0.5, slide: 0.7, delay: 0.22 }); break;
      case 'hoot': T(420, 0.25, { vol: 0.25, slide: 0.9 }); T(380, 0.35, { vol: 0.25, delay: 0.3, slide: 0.9 }); break;
    }
  },

  music(name) {
    if (this.current === name) return;
    const prev = THEMES[this.current];
    this.current = name;
    clearInterval(this.timer);
    if (prev?.drone && !THEMES[name]?.drone) this.drone(false);
    if (!THEMES[name]?.gain) this.tempoMul = 1;
    this.apply();
    if (this.song?.has(name)) { this.song.play(name); return; }
    this.song?.stop();
    if (!name || !THEMES[name]) return;
    const th = THEMES[name];
    if (th.drone && Save.data.settings.music) this.drone(true);
    const tempo = th.tempo / (this.tempoMul || 1);
    let i = 0;
    this.timer = setInterval(() => {
      if (ctx && Save.data.settings.music && ctx.state === 'running') {
        const n = th.notes[i % th.notes.length];
        this.tone(th.base * 2 ** (n / 12), tempo * 1.5, { type: th.wave || 'triangle', vol: th.wave ? 0.1 : 0.16, music: true });
        if (i % 2 === 0) {
          const b = th.bass[(i / 2) % th.bass.length];
          this.tone(th.base / 2 * 2 ** (b / 12), tempo * 2, { type: th.wave ? 'sawtooth' : 'sine', vol: th.wave ? 0.14 : 0.22, music: true });
        }
        if (th.kick && i % 2 === 0) { this.tone(70, 0.18, { vol: 0.7, slide: 0.5, music: true }); if (i % 8 === 2) this.tone(64, 0.16, { vol: 0.55, slide: 0.5, music: true }); }
        if (th.screech && i % 16 === 12) { this.tone(1975, 0.4, { type: 'sawtooth', vol: 0.05, slide: 0.94, music: true }); this.tone(2093, 0.4, { type: 'sawtooth', vol: 0.05, slide: 0.94, music: true }); }
      }
      i++;
    }, tempo * 1000);
  },
};
