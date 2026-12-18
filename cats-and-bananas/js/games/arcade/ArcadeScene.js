// 🕹️ Minigame Arcade: replay the full-screen story minigames and chase high scores.
// Each cabinet opens when you finish its level in the story (Star Catch is free to try).
// The arcade stands in for the level the minigame normally runs in: it gives it the game,
// particles, dialogue and an endMini() that shows the score instead of moving the story on.
import { ALL_OPEN } from '../../core/Open.js';
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { Input } from '../../core/Input.js';
import { OUTLINE as OUT, ell, rr, text, star } from '../../core/Renderer.js';
import { Particles } from '../../systems/ParticleSystem.js';
import { Dialogue } from '../../systems/DialogueSystem.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { backLabel } from '../../hub/nav.js';
import { StarCatch } from '../story/minigames/StarCatch.js';
import { Surf } from '../story/minigames/Surf.js';
import { RocketFlight } from '../story/minigames/RocketFlight.js';
import { MineCart } from '../story/minigames/MineCart.js';
import { BalloonFlight } from '../story/minigames/BalloonFlight.js';
import { resultsOffers } from '../../ui/AdOffers.js';

const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);

// score(mini, secs) → number; low = true when a smaller number is better (a time)
export const CABINETS = [
  { id: 'starCatch', M: StarCatch, icon: '⭐', name: 'Star Catch', level: 4, free: true, task: { count: 15 }, low: true, score: (m, s) => Math.round(s * 10) / 10, fmt: v => `⏱ ${v.toFixed(1)} s`, how: 'Catch 15 stars as fast as you can. ◀ ▶ or tap where to go.', color: '#6B5BD6' },
  { id: 'surf', M: Surf, icon: '🏄', name: 'Surf Contest', level: 3, task: { seconds: 45 }, score: m => m.caught || 0, fmt: v => `⭐ ${v}`, how: 'Ride the waves and grab stars. Tap or ▲ to jump.', color: '#2BB5A9' },
  { id: 'rocket', M: RocketFlight, icon: '🚀', name: 'Rocket Flight', level: 6, task: { seconds: 45 }, score: m => m.stars || 0, fmt: v => `⭐ ${v}`, how: 'Fly through space, dodge rocks, grab stars. ▲ ▼ or tap up and down.', color: '#3E4475' },
  { id: 'minecart', M: MineCart, icon: '🛤️', name: 'Mine Cart', level: 10, task: { seconds: 42 }, score: m => m.gems || 0, fmt: v => `💎 ${v}`, how: 'Race through the mine and collect gems. ▲ ▼ or tap up and down.', color: '#946A40' },
  { id: 'balloon', M: BalloonFlight, icon: '🎈', name: 'Balloon Flight', level: 11, task: { seconds: 45 }, score: m => m.coins || 0, fmt: v => `🪙 ${v}`, how: 'Float up to the Cloud Temple and pop coin balloons. ▲ ▼ or tap.', color: '#FF8FC8' },
];
const A = () => (Save.data.games.arcade ||= { best: {}, plays: 0 });

export class ArcadeScene {
  constructor(game, data = {}) { this.game = game; this.data = data; this.t = 0; this.state = 'menu'; this.particles = new Particles(); }

  async enter() {
    UI.hud(false); UI.clear();
    this.onKey = e => { if (e.key === 'Escape') this.quitAsk(); };
    addEventListener('keydown', this.onKey);
    if (this.data.play) this.play(CABINETS.find(c => c.id === this.data.play)); else this.menu();
  }

  exit() {
    this.exited = true;
    removeEventListener('keydown', this.onKey);
    this.mini?.destroy?.(); this.mini = null;
    this.top?.remove();
    Dialogue.cancel();
    UI.clear();
  }

  back() { this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub'); }
  open(c) { return ALL_OPEN || c.free || Save.data.levelsDone.includes(c.level); }

  // ---------- the arcade room ----------
  menu() {
    this.state = 'menu'; this.mini = null; this.top?.remove(); this.top = null;
    Audio.music('arcade');
    const best = A().best;
    const cards = CABINETS.map(c => {
      const ok = this.open(c), b = best[c.id];
      return `<button class="cab ${ok ? '' : 'locked'}" data-c="${c.id}" style="--cc:${c.color}" ${ok ? '' : 'aria-disabled="true"'}>
        <span class="c-screen">${ok ? c.icon : '🔒'}</span><b>${c.name}</b>
        <small>${ok ? (b != null ? `Best ${c.fmt(b)}` : 'No score yet') : `Finish Level ${c.level} in the story`}</small></button>`;
    }).join('');
    const node = el(`<div class="screen overlay arcade-room"><div class="panel has-close arcade-panel">
      <button class="close-x" data-a="back" aria-label="Back">✕</button>
      <h2>🕹️ Minigame Arcade</h2>
      <p class="muted center">Play your favourite story minigames again and beat your best score. New cabinets open as you play the story.</p>
      <div class="cabs">${cards}</div>
    </div></div>`);
    node.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.a === 'back') { Audio.sfx('boop'); UI.close(node); this.back(); return; }
      const c = CABINETS.find(x => x.id === b.dataset.c);
      if (!c) return;
      if (!this.open(c)) { Audio.sfx('oops'); return; }
      Audio.sfx('chime'); UI.close(node); this.howTo(c);
    });
    UI.show(node);
  }

  howTo(c) {
    const b = A().best[c.id];
    const node = el(`<div class="screen overlay"><div class="panel center arcade-how" style="--cc:${c.color}">
      <div class="gc-icon">${c.icon}</div><h2>${c.name}</h2><p>${c.how}</p>
      <p class="muted">${b != null ? `Your best: <b>${c.fmt(b)}</b>` : 'Set your first score!'}</p>
      <div class="row"><button class="btn big green" data-a="go">▶ Play</button><button class="btn ghost" data-a="menu">Back</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      Audio.sfx('boop'); UI.close(node);
      if (a === 'go') this.play(c); else this.menu();
    });
    UI.show(node);
  }

  play(c) {
    if (!c) return this.menu();
    UI.clear();
    this.cab = c; this.state = 'play'; this.playT = 0; this.doneT = null; this.ended = false;
    this.particles = new Particles();
    Input.releaseAll();
    this.mini = new c.M(this, { type: 'minigame', minigame: c.id, ...c.task });
    this.mini.kind = c.id;
    this.top?.remove();
    this.top = el(`<div class="arcade-top"><button class="ar-quit" aria-label="Quit">✕</button></div>`);
    this.top.querySelector('.ar-quit').onclick = () => this.quitAsk();
    document.getElementById('screens').appendChild(this.top);
  }

  // ---------- what a minigame expects from its level ----------
  get hero() { return Save.data.hero; }
  get level() { return { music: 'arcade' }; }
  get world() { return { find: () => null, groundY: 450 }; }
  teleport() {}
  fill(s) { return String(s).replaceAll('{name}', Save.data.hero?.name || 'friend'); }
  say(lines) {
    const cat = Save.data.hero?.type !== 'chicken';
    return Dialogue.say(lines.map(l => ({ ...l, text: this.fill(l.text) })), {
      hero: { name: Save.data.hero?.name, face: cat ? '🐱' : '🐔' }, gully: { name: 'Gully', face: '🐦' }, narrator: { name: '✨', face: '📖' },
    });
  }
  // the minigame is over: show the score instead of moving the story on
  endMini() {
    if (this.ended || this.exited) return;
    this.ended = true;
    const c = this.cab, v = c.score(this.mini, this.doneT ?? this.playT), a = A();
    const old = a.best[c.id];
    const newBest = old == null || (c.low ? v < old : v > old);
    if (newBest) a.best[c.id] = v;
    a.plays++;
    Save.write();
    this.mini?.destroy?.();
    this.state = 'results';
    this.top?.remove(); this.top = null;
    Audio.music('arcade'); Audio.sfx(newBest ? 'fanfare' : 'chime');
    if (newBest) this.particles.confetti(this.game.view.w / 2, 120, 80);
    const node = el(`<div class="screen overlay"><div class="panel center rally-results arcade-results">
      <h2>${c.icon} ${c.name}</h2>
      <div class="r-big">${c.fmt(v)}</div>
      ${newBest ? '<div class="tag best">⭐ NEW BEST! ⭐</div>' : `<p class="muted">Your best: ${c.fmt(old)}</p>`}
      <div class="row"><button class="btn green" data-a="again">🔁 Play again</button><button class="btn" data-a="menu">🕹️ Arcade</button><button class="btn ghost" data-a="back">${backLabel(this.data.from || 'hub')}</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const a2 = e.target.closest('[data-a]')?.dataset.a;
      if (!a2) return;
      Audio.sfx('boop'); UI.close(node);
      if (a2 === 'again') this.play(c);
      if (a2 === 'menu') this.menu();
      if (a2 === 'back') this.back();
    });
    resultsOffers(node);
    setTimeout(() => !this.exited && UI.overlay(node), FAST ? 50 : 300);
  }

  quitAsk() {
    if (this.state !== 'play') return;
    this.state = 'paused';
    const node = el(`<div class="screen overlay"><div class="panel center"><h2>⏸ Paused</h2>
      <div class="row col"><button class="btn green" data-a="resume">▶ Keep playing</button><button class="btn ghost" data-a="quit">🕹️ Back to the arcade</button></div></div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      UI.close(node); Audio.sfx('boop');
      if (a === 'resume') this.state = 'play';
      else { this.mini?.destroy?.(); this.mini = null; Dialogue.cancel(); this.menu(); }
    });
    UI.overlay(node);
  }

  update(dt) {
    this.t += dt;
    if (this.state === 'play' && this.mini && !Dialogue.active) { this.playT += dt; this.mini.update(dt); if (this.mini?.done && this.doneT == null) this.doneT = this.playT; } // the clock stops at the last catch
    this.particles.update(dt);
  }

  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    if ((this.state === 'play' || this.state === 'paused') && this.mini) { this.mini.draw(ctx); this.particles.draw(ctx); return; }
    // the arcade room: neon floor grid and glowing stars
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#24123F'); g.addColorStop(1, '#4B1F6E');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,110,220,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 14; i++) { ctx.beginPath(); ctx.moveTo(w / 2, h * 0.55); ctx.lineTo((i / 14) * w * 2 - w / 2, h); ctx.stroke(); }
    for (let k = 0; k < 6; k++) { const y = h * 0.55 + ((k + (t * 0.5) % 1) ** 2 / 36) * h * 0.45; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (let i = 0; i < 14; i++) star(ctx, (i * 173) % w, 30 + ((i * 61) % (h * 0.45)), 4 + (i % 3) * 2, ['#FFE066', '#7FE3FF', '#FF8FC8'][i % 3], null);
    this.particles.draw(ctx);
  }
}
