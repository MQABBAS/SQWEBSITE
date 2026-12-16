// 🌊 Ambience: the sound of a place, mixed by where you stand. Gentle waves near the beach,
// splashing near the fountain, a murmur of people near the plaza, birds by day and crickets
// by night. Scenes call set({ sea, fountain, crowd, birds, night }) each frame (0..1 each).
import { Audio } from './Audio.js';
import { Save } from './Save.js';

let nodes = null, chirpT = 0;
const want = { sea: 0, fountain: 0, crowd: 0, birds: 0, night: 0, traffic: 0, sizzle: 0, rain: 0 };
let hornT = 3;

function loopNoise(ctx, out, { type = 'lowpass', freq = 800, q = 0.7 } = {}) {
  const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let b = 0; for (let i = 0; i < len; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.3; d[i] = b; }     // soft brown-ish noise
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = 0;
  src.connect(f).connect(g).connect(out); src.start();
  return { src, f, g };
}

export const Ambience = {
  get on() { return !!nodes; },
  start() {
    const r = Audio.raw();
    if (!r || nodes) return;
    const { ctx, sfxGain } = r;
    const sea = loopNoise(ctx, sfxGain, { freq: 500 });
    // waves: a slow swell on the sea's volume
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.5;
    const swell = ctx.createGain(); swell.gain.value = 0.5; lfo.connect(lg).connect(swell.gain); lfo.start();
    sea.g.disconnect(); sea.g.connect(swell).connect(sfxGain);
    const fountain = loopNoise(ctx, sfxGain, { type: 'highpass', freq: 2500 });
    const crowd = loopNoise(ctx, sfxGain, { type: 'bandpass', freq: 450, q: 1.5 });
    // a city: engines putt-putting (a low hum pulsed by a fast wobble) and a hot pan sizzling
    const traffic = loopNoise(ctx, sfxGain, { freq: 160, q: 2 });
    const putt = ctx.createOscillator(), pg = ctx.createGain(); putt.frequency.value = 11; pg.gain.value = 0.5;
    const pulse = ctx.createGain(); pulse.gain.value = 0.5; putt.connect(pg).connect(pulse.gain); putt.start();
    traffic.g.disconnect(); traffic.g.connect(pulse).connect(sfxGain);
    const sizzle = loopNoise(ctx, sfxGain, { type: 'highpass', freq: 4200 });
    const rain = loopNoise(ctx, sfxGain, { type: 'bandpass', freq: 1800, q: 0.4 });   // 🌧️ rain pattering
    nodes = { ctx, sea, fountain, crowd, traffic, sizzle, rain, lfo, swell, putt };
  },
  stop() {
    if (!nodes) return;
    const n = nodes; nodes = null;
    for (const k of ['sea', 'fountain', 'crowd', 'traffic', 'sizzle', 'rain']) { n[k].g.gain.setTargetAtTime(0, n.ctx.currentTime, 0.2); setTimeout(() => { try { n[k].src.stop(); } catch { /* stopped */ } }, 900); }
    setTimeout(() => { try { n.lfo.stop(); n.putt.stop(); } catch { /* stopped */ } }, 900);
  },
  set(levels) { Object.assign(want, levels); },
  // call every frame
  update(dt) {
    if (!nodes) { this.start(); if (!nodes) return; }
    const { ctx } = nodes, t = ctx.currentTime, on = Save.data.settings.sfx ? 1 : 0;
    nodes.sea.g.gain.setTargetAtTime(want.sea * 0.5 * on, t, 0.4);
    nodes.fountain.g.gain.setTargetAtTime(want.fountain * 0.05 * on, t, 0.3);
    nodes.crowd.g.gain.setTargetAtTime(want.crowd * 0.2 * on, t, 0.5);
    nodes.traffic.g.gain.setTargetAtTime(want.traffic * 0.22 * on, t, 0.4);
    nodes.rain.g.gain.setTargetAtTime(want.rain * 0.16 * on, t, 0.8);
    nodes.sizzle.g.gain.setTargetAtTime(want.sizzle * 0.06 * (0.7 + Math.random() * 0.3) * on, t, 0.15);
    // a friendly little horn now and then in traffic (beep-beep!)
    if (want.traffic > 0.3 && on && (hornT -= dt) <= 0) { hornT = 3 + Math.random() * 6; const f = 520 + Math.random() * 200; Audio.tone(f, 0.12, { type: 'square', vol: 0.03 * want.traffic }); Audio.tone(f * 1.06, 0.14, { type: 'square', vol: 0.03 * want.traffic, delay: 0.17 }); }
    // birds by day, crickets by night
    if ((chirpT -= dt) <= 0) {
      chirpT = 0.6 + Math.random() * 2.2;
      if (!on) return;
      if (want.night > 0.5) { for (let i = 0; i < 3; i++) Audio.tone(4200, 0.03, { type: 'square', vol: 0.012 * want.night, delay: i * 0.06 }); }
      else if (want.birds > 0.05) {
        const f = 2200 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) Audio.tone(f * (1 + i * 0.08), 0.07, { type: 'sine', vol: 0.05 * want.birds, delay: i * 0.09, slide: 1.3 });
      }
    }
  },
};
