// 🗣️ Character voices: a cute babble made as the speech bubble types, one little syllable for
// every few letters. Each character has its own pitch, speed and "flavour" (squeaky, deep,
// bubbly, soft), and the vowels in the text pick the mouth shape (formants), so "Bonjour!"
// sounds different from "Hello!". In Little mode the device can read the words out instead.
import { Audio } from './Audio.js';
import { Save } from './Save.js';

const FLAVOURS = {
  squeaky: { base: 420, wave: 'triangle', vib: 9, q: 6, vol: 0.16 },
  bubbly: { base: 300, wave: 'sine', vib: 14, q: 5, vol: 0.2 },
  soft: { base: 260, wave: 'triangle', vib: 4, q: 4, vol: 0.14 },
  deep: { base: 150, wave: 'sawtooth', vib: 3, q: 7, vol: 0.09 },
};
// vowel → two formant frequencies (a gentle, cartoon version)
const FORMANTS = { a: [800, 1200], e: [500, 1900], i: [320, 2300], o: [500, 900], u: [350, 800], y: [320, 2100] };
export const VOICE_FLAVOURS = Object.keys(FLAVOURS);
export const DEFAULT_VOICE = { pitch: 1, speed: 1, flavour: 'bubbly' };

let speaking = 0;

export const Voice = {
  get busy() { return speaking > 0; },
  // babble a line. Returns how long it lasts in seconds.
  say(text, voice = DEFAULT_VOICE, { maxSyll = 22, accent = null } = {}) {
    const r = Audio.raw();
    if (!r || !Save.data?.settings?.sfx) return 0;
    const { ctx, sfxGain } = r;
    const v = { ...DEFAULT_VOICE, ...voice }, F = FLAVOURS[v.flavour] || FLAVOURS.bubbly;
    const words = String(text).toLowerCase().replace(/[^a-zÀ-ɏ ?!.,]/g, '').split(/\s+/).filter(Boolean);
    const syll = [];
    for (const w of words) {
      const vowels = w.match(/[aeiouy]/g) || ['a'];
      const n = Math.max(1, Math.min(3, Math.round(w.length / 3)));
      for (let i = 0; i < n; i++) syll.push({ v: vowels[Math.min(vowels.length - 1, i)], end: i === n - 1 });
      if (/[?]$/.test(w)) syll[syll.length - 1].ask = true;
    }
    const step = 0.095 / v.speed;
    let t = ctx.currentTime + 0.02;
    speaking++;
    syll.slice(0, maxSyll).forEach((s, i) => {
      const len = (s.end ? 0.13 : 0.085) / v.speed;
      // a little sing-song melody: up and down, rising at the end of a question
      const contour = 1 + 0.08 * Math.sin(i * 1.7) + (s.ask ? 0.25 : 0) - (s.end && !s.ask ? 0.06 : 0);
      const f0 = F.base * v.pitch * contour * (accent?.pitch || 1);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = F.wave; o.frequency.setValueAtTime(f0, t);
      o.frequency.linearRampToValueAtTime(f0 * (s.ask ? 1.15 : 0.94), t + len);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = F.vib; lg.gain.value = f0 * 0.03; lfo.connect(lg).connect(o.frequency);
      const [f1, f2] = FORMANTS[s.v] || FORMANTS.a;
      const b1 = ctx.createBiquadFilter(), b2 = ctx.createBiquadFilter();
      b1.type = b2.type = 'bandpass'; b1.frequency.value = f1 * (accent?.formant || 1); b2.frequency.value = f2 * (accent?.formant || 1); b1.Q.value = b2.Q.value = F.q;
      const mix = ctx.createGain(); mix.gain.value = 1;
      o.connect(b1).connect(mix); o.connect(b2).connect(mix);
      const dry = ctx.createGain(); dry.gain.value = 0.25; o.connect(dry).connect(mix);   // keep some body
      mix.connect(g).connect(sfxGain);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(F.vol * 3, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.start(t); lfo.start(t); o.stop(t + len + 0.03); lfo.stop(t + len + 0.03);
      t += step + (s.end ? 0.05 / v.speed : 0);
    });
    const dur = t - ctx.currentTime;
    setTimeout(() => { speaking = Math.max(0, speaking - 1); }, dur * 1000);
    return dur;
  },
  // 📢 read the words aloud with the device's own voice (Little mode, or "read aloud" setting)
  read(text, { lang = 'en-GB', rate = 0.95, pitch = 1.1 } = {}) {
    if (typeof speechSynthesis === 'undefined' || !Save.data?.settings?.sfx) return false;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text).replace(/[\u{1F000}-\u{1FFFF}☀-➿]/gu, ''));
      u.lang = lang; u.rate = rate; u.pitch = pitch;
      speechSynthesis.speak(u);
      return true;
    } catch { return false; }
  },
  // does this device have a voice for a language (e.g. 'ur-PK')? Many devices have no Urdu voice.
  hasLang(lang) {
    try { const l = lang.slice(0, 2); return typeof speechSynthesis !== 'undefined' && speechSynthesis.getVoices().some(v => v.lang.replace('_', '-').toLowerCase().startsWith(l)); } catch { return false; }
  },
  stop() { try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch { /* not supported */ } },
};
