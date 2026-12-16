// 🎵 Music 2.0: real little songs with sections (intro, A, B, bridge), chords, bass, a
// counter-melody and drums, scheduled ahead on the audio clock so they never stumble.
// Moods change the arrangement at the next bar: day (full band) and night (soft, no drums).
// Old games keep using Audio.music('name') with the simple themes; songs listed here take over
// automatically when a scene asks for them.
import { Audio } from './Audio.js';
import { Save } from './Save.js';

// melody: one string per bar of "beat semitone length" notes; 'r' = rest
const SONGS = {
  // 🏝️ Banana Island town: bouncy and sunny, in G
  town: {
    key: 392, bpm: 112, meter: 4,
    form: ['intro', 'A', 'A', 'B', 'A', 'C', 'B', 'A'],
    sections: {
      intro: { chords: [0, 5, 7, 0], melody: ['', '', '', '3 7 .5,3.5 9 .5'] },
      A: { chords: [0, 5, 7, 0], melody: ['0 7 1,1 9 .5,1.5 11 .5,2 12 1,3 11 1', '0 9 1.5,1.5 7 .5,2 5 1,3 4 1', '0 2 1,1 4 .5,1.5 5 .5,2 7 1,3 11 1', '0 12 2,2 7 1'] },
      B: { chords: [9, 5, 0, 7], counter: true, melody: ['0 16 1,1 14 1,2 12 1,3 9 1', '0 9 1,1 12 1,2 14 2', '0 12 1,1 11 .5,1.5 9 .5,2 7 2', '0 7 1,1 9 1,2 11 1,3 14 1'] },
      C: { chords: [2, 7, 4, 7], counter: true, melody: ['0 14 2,2 11 2', '0 14 1,1 16 1,2 14 2', '0 11 2,2 12 2', '0 14 4'] },
    },
  },
  // 🏠 My Home: a cosy waltz in F
  home: {
    key: 349, bpm: 92, meter: 3, calm: true,
    form: ['A', 'A', 'B', 'A'],
    sections: {
      A: { chords: [0, 9, 5, 7], melody: ['0 7 1,1 9 1,2 12 1', '0 12 2,2 9 1', '0 9 1,1 7 1,2 5 1', '0 7 3'] },
      B: { chords: [5, 0, 2, 7], counter: true, melody: ['0 9 1,1 12 1,2 14 1', '0 12 3', '0 14 1,1 12 1,2 9 1', '0 11 2,2 7 1'] },
    },
  },
  // 🇵🇰 Lahore streets: a harmonium tune in a bright raag-like scale (with the flat 2nd and
  // flat 6th), a drone, and a bouncy dhol beat. Original music, written for this game.
  lahore: {
    key: 294, bpm: 104, meter: 4, drums: 'dhol', inst: 'reed', drone: true,
    form: ['intro', 'A', 'A', 'B', 'A', 'C', 'B', 'A'],
    sections: {
      intro: { chords: [0, 0, 0, 0], melody: ['', '0 7 2,2 8 1,3 7 1', '0 4 2,2 5 1,3 4 1', '0 1 1,1 0 3'] },
      A: { chords: [0, 0, 5, 0], melody: ['0 7 1,1 8 .5,1.5 7 .5,2 5 1,3 4 1', '0 5 1,1 4 1,2 1 1,3 0 1', '0 4 .5,.5 5 .5,1 7 1,2 8 1,3 11 1', '0 12 2,2 11 .5,2.5 8 .5,3 7 1'] },
      B: { chords: [5, 5, 7, 0], counter: true, melody: ['0 12 1,1 13 1,2 12 1,3 11 1', '0 8 1.5,1.5 7 .5,2 5 2', '0 7 1,1 8 1,2 11 1,3 12 1', '0 13 1,1 12 1,2 11 .5,2.5 8 .5,3 7 1'] },
      C: { chords: [0, 5, 0, 7], melody: ['0 0 .5,.5 1 .5,1 4 .5,1.5 5 .5,2 7 .5,2.5 8 .5,3 11 .5,3.5 12 .5', '0 12 3', '0 11 .5,.5 8 .5,1 7 .5,1.5 5 .5,2 4 .5,2.5 1 .5,3 0 1', '0 0 4'] },
    },
  },
  // 🫖 Lahore rooms: the same scale, slow and cosy, with soft tabla
  lahoreIn: {
    key: 294, bpm: 84, meter: 4, drums: 'tabla', inst: 'reed', drone: true, calm: true,
    form: ['A', 'B', 'A', 'B'],
    sections: {
      A: { chords: [0, 0, 5, 0], melody: ['0 7 2,2 8 1,3 7 1', '0 5 2,2 4 2', '0 4 1,1 5 1,2 7 2', '0 4 1,1 1 1,2 0 2'] },
      B: { chords: [5, 7, 5, 0], melody: ['0 12 2,2 11 2', '0 8 1,1 7 1,2 5 2', '0 7 1,1 8 1,2 11 2', '0 12 4'] },
    },
  },
  // 🌙 The secret rooftop: very slow, no drums, just the drone and a soft harmonium line
  // drifting over the lit-up city. Original music, written for this game.
  lahoreRoof: {
    key: 262, bpm: 66, meter: 4, inst: 'reed', drone: true, calm: true,
    form: ['A', 'B', 'A', 'C'],
    sections: {
      A: { chords: [0, 0, 5, 0], melody: ['0 7 3,3 8 1', '0 7 2,2 5 2', '0 4 2,2 5 1,3 7 1', '0 4 4'] },
      B: { chords: [5, 5, 0, 0], melody: ['0 12 3,3 11 1', '0 8 2,2 7 2', '0 8 1,1 11 1,2 12 2', '0 7 4'] },
      C: { chords: [0, 5, 7, 0], melody: ['0 4 2,2 5 2', '0 7 2,2 8 2', '0 7 2,2 4 1,3 1 1', '0 0 4'] },
    },
  },
};
// chords in the Lahore scale: a bright major-ish triad with no minor thirds
const MINOR = new Set([2, 4, 9]);
const triad = r => [r, r + (MINOR.has(((r % 12) + 12) % 12) ? 3 : 4), r + 7];
const parse = s => s ? s.split(',').map(n => n.trim().split(/\s+/)).filter(a => a[1] !== 'r').map(([b, n, l]) => ({ b: +b, n: +n, l: +l })) : [];
for (const song of Object.values(SONGS)) for (const sec of Object.values(song.sections)) sec.notes = sec.melody.map(parse);

const hz = (key, semi) => key * 2 ** (semi / 12);

export const Music = {
  name: null, mood: 'day', timer: null, next: null, sec: 0, bar: 0,
  has(name) { return !!SONGS[name]; },
  play(name) {
    this.stop();
    this.name = name; this.sec = 0; this.bar = 0; this.next = null;
    this.timer = setInterval(() => this.pump(), 50);
    this.pump();
  },
  stop() { clearInterval(this.timer); this.timer = null; this.name = null; },
  setMood(m) { this.mood = m; },           // picked up at the next bar
  pump() {
    const r = Audio.raw(), song = SONGS[this.name];
    if (!r || !song || r.ctx.state !== 'running' || !Save.data.settings.music) { this.next = null; return; }
    const now = r.ctx.currentTime;
    if (this.next == null || this.next < now) this.next = now + 0.06;
    const night = this.mood === 'night';
    const beat = 60 / (song.bpm * (night ? 0.88 : 1));
    while (this.next < now + 0.3) {
      this.playBar(song, this.next, beat, night, now);
      this.next += beat * song.meter;
    }
  },
  playBar(song, t0, beat, night, now) {
    const secName = song.form[this.sec % song.form.length], sec = song.sections[secName];
    const i = this.bar, root = sec.chords[i % sec.chords.length], ch = triad(root);
    const T = (f, d, o) => Audio.tone(f, d, { ...o, music: true, delay: Math.max(0, o.at - now) });
    const N = (d, o) => Audio.noise(d, { ...o, music: true, delay: Math.max(0, o.at - now) });
    const calm = song.calm || night;
    // pad: the chord, softly
    for (const n of ch) T(hz(song.key, n - 12), beat * song.meter * 0.95, { type: 'triangle', vol: calm ? 0.05 : 0.04, at: t0 });
    // bass on the strong beats
    for (let b = 0; b < song.meter; b += song.meter === 3 ? 3 : 2) T(hz(song.key, root - 24 + (b ? 7 : 0)), beat * 1.6, { type: 'sine', vol: 0.24, at: t0 + b * beat });
    if (song.meter === 3) for (const b of [1, 2]) T(hz(song.key, ch[b] - 12), beat * 0.6, { type: 'triangle', vol: 0.05, at: t0 + b * beat });
    // a drone on the home note (harmonium and tanpura feel)
    if (song.drone) { T(hz(song.key, -24), beat * song.meter, { type: 'sawtooth', vol: 0.018, at: t0 }); T(hz(song.key, -17), beat * song.meter, { type: 'triangle', vol: 0.03, at: t0 }); }
    // melody (a reedy harmonium: a square wave plus a soft octave)
    for (const n of sec.notes[i % sec.notes.length] || []) {
      const f = hz(song.key, n.n - (night ? 12 : 0)), d = beat * n.l * 0.95, at = t0 + n.b * beat;
      if (song.inst === 'reed') { T(f, d, { type: 'square', vol: night ? 0.035 : 0.045, at }); T(f * 2, d, { type: 'sine', vol: 0.04, at }); }
      else T(f, d, { type: night ? 'sine' : 'triangle', vol: night ? 0.16 : 0.15, at });
    }
    // counter-melody: a little arpeggio on the off-beats
    if (sec.counter && !night) for (let b = 0; b < song.meter; b++) T(hz(song.key, ch[(b + i) % 3] + 12), beat * 0.4, { type: 'sine', vol: 0.05, at: t0 + (b + 0.5) * beat });
    // 🥁 dhol (a deep "dha" and a sharp "ta", the bhangra bounce) and soft tabla
    if (song.drums === 'dhol' && secName !== 'intro' && !night) {
      for (const [b, k] of [[0, 'D'], [0.75, 't'], [1, 't'], [1.5, 'D'], [2, 'D'], [2.75, 't'], [3, 't'], [3.5, 't']]) {
        if (k === 'D') T(95, 0.22, { vol: 0.45, slide: 0.6, at: t0 + b * beat });
        else { T(420, 0.06, { type: 'triangle', vol: 0.1, slide: 0.8, at: t0 + b * beat }); N(0.05, { vol: 0.07, freq: 3000, filter: 'bandpass', q: 2, at: t0 + b * beat }); }
      }
    } else if (song.drums === 'tabla' || (song.drums === 'dhol' && night)) {
      for (const [b, f] of [[0, 120], [1, 520], [1.5, 480], [2, 140], [3, 560], [3.5, 520]]) T(f, f < 200 ? 0.3 : 0.1, { type: 'sine', vol: f < 200 ? 0.22 : 0.07, slide: f < 200 ? 1.25 : 0.9, at: t0 + b * beat });
    } else if (!calm && secName !== 'intro') {
      for (let b = 0; b < song.meter; b++) {
        if (b % 2 === 0) T(70, 0.16, { vol: 0.5, slide: 0.5, at: t0 + b * beat });
        else N(0.12, { vol: 0.12, freq: 1800, filter: 'bandpass', q: 1.2, at: t0 + b * beat });
        N(0.04, { vol: 0.04, freq: 7000, filter: 'highpass', at: t0 + b * beat }); N(0.03, { vol: 0.03, freq: 7000, filter: 'highpass', at: t0 + (b + 0.5) * beat });
      }
    }
    this.bar++;
    if (this.bar >= sec.chords.length) { this.bar = 0; this.sec++; }
  },
};
Audio.song = Music;
