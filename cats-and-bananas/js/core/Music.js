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
};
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
    // melody
    for (const n of sec.notes[i % sec.notes.length] || []) T(hz(song.key, n.n - (night ? 12 : 0)), beat * n.l * 0.95, { type: night ? 'sine' : 'triangle', vol: night ? 0.16 : 0.15, at: t0 + n.b * beat });
    // counter-melody: a little arpeggio on the off-beats
    if (sec.counter && !night) for (let b = 0; b < song.meter; b++) T(hz(song.key, ch[(b + i) % 3] + 12), beat * 0.4, { type: 'sine', vol: 0.05, at: t0 + (b + 0.5) * beat });
    // drums (daytime in town only)
    if (!calm && secName !== 'intro') {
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
