// 🎉 Party Pack: 1–4 players on ONE device, no strangers, no chat. Bots fill empty seats.
// Lobby (seats + game) → "how to play" → 3 rounds → podium with crowns.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, rng, star } from '../../core/Renderer.js';
import { DEFAULT_CAT, DEFAULT_CHICKEN, heroIcon } from '../../entities/Character.js';
import { UI, el, esc } from '../../ui/UIManager.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import { PartyInput, SEAT_COLORS, SEAT_NAMES, SEAT_DOTS, KEY_LABELS } from './PartyInput.js';
import { Bumpers } from './games/Bumpers.js';
import { Balloons } from './games/Balloons.js';
import { GreenLight } from './games/GreenLight.js';
import { StarCatch } from './games/StarCatch.js';
import { resultsOffers } from '../../ui/AdOffers.js';

const FAST = typeof location !== 'undefined' && /[?&]fast\b/.test(location.search);
export const PARTY_GAMES = [Bumpers, StarCatch, Balloons, GreenLight];
const SOON = [
  { icon: '🏄', name: 'Surf Off' }, { icon: '🪁', name: 'Kite Race' },
  { icon: '🫧', name: 'Bubble Pop' }, { icon: '🎵', name: 'Musical Mats' },
];
const ROUNDS = 3, KINDS = ['player', 'bot', 'empty'];
const SKILL = { little: 0.5, explorer: 0.8, pro: 1 };
const P = () => (Save.data.games.party ||= { wins: 0, played: 0, best: {} });

export class PartyScene {
  constructor(game, data = {}) { this.game = game; this.data = data; this.t = 0; this.state = 'lobby'; this.confetti = []; }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('party');
    this.onKey = e => { if (e.key === 'Escape') this.pause(); };
    addEventListener('keydown', this.onKey);
    // seat 1 is the active player; the others start as bots (or empty)
    this.seats = [{ kind: 'player' }, { kind: 'bot' }, { kind: 'bot' }, { kind: 'empty' }];
    this.lobby();
  }

  exit() {
    this.exited = true;
    removeEventListener('keydown', this.onKey);
    this.input?.destroy(); this.top?.remove();
    UI.clear();
  }

  back() { this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub'); }

  // who sits in each seat: other players' heroes first, then a cat or chicken in the seat colour
  heroFor(i, kind) {
    if (i === 0) return { ...Save.data.hero, cos: Save.data.cosmetics.equipped, name: Save.data.hero?.name || 'Player 1' };
    if (kind === 'player') {
      const others = Save.profiles().filter(p => !p.active && p.hero);
      const o = others[i - 1];
      if (o) return { ...o.hero, cos: Save.root.profiles[o.id]?.cosmetics?.equipped || {}, name: o.name };
    }
    const base = i % 2 ? DEFAULT_CHICKEN : DEFAULT_CAT, c = SEAT_COLORS[i];
    return { ...base, colors: { ...base.colors, main: i % 2 ? '#FFFFFF' : c, second: i % 2 ? c : base.colors.second }, cos: {}, name: kind === 'bot' ? `${SEAT_NAMES[i]} Bot` : `Player ${i + 1}` };
  }

  // ---------- lobby ----------
  lobby() {
    this.state = 'lobby';
    this.input?.destroy(); this.input = null; this.top?.remove(); this.top = null; this.g = null;
    const seatHtml = this.seats.map((s, i) => {
      const h = s.kind === 'empty' ? null : this.heroFor(i, s.kind);
      return `<button class="seat ${s.kind}" data-seat="${i}" style="--pc:${SEAT_COLORS[i]}" ${i === 0 ? 'disabled' : ''} aria-label="Seat ${i + 1}: ${s.kind}">
        <span class="s-dot">${SEAT_DOTS[i]}</span><span class="s-ico">${s.kind === 'empty' ? '＋' : s.kind === 'bot' ? '🤖' : heroIcon(h)}</span>
        <b>${s.kind === 'empty' ? 'Empty' : esc(h.name)}</b><small>${s.kind === 'player' ? `👤 Player · ${KEY_LABELS[i].join(' ')}` : s.kind === 'bot' ? 'Computer' : 'Tap to add'}</small></button>`;
    }).join('');
    const tiles = PARTY_GAMES.map(G => `<button class="pg-tile" data-game="${G.id}"><span>${G.icon}</span><b>${G.name}</b><small>${G.buttons === 1 ? '1 button' : '◀ ▶ buttons'}</small></button>`).join('')
      + SOON.map(g => `<div class="pg-tile soon"><span>${g.icon}</span><b>${g.name}</b><small>Coming soon</small></div>`).join('');
    const node = el(`<div class="screen overlay party-lobby"><div class="panel has-close party-panel">
      <button class="close-x" data-a="back" aria-label="Back">✕</button>
      <h2>🎉 Party Pack</h2>
      <p class="muted center">Up to 4 friends on one device. Tap a seat to add a player or a computer bot.</p>
      <div class="seats">${seatHtml}</div>
      <h3>Pick a game</h3><div class="pg-list">${tiles}</div>
      <p class="muted center small">👑 Party wins: ${P().wins}</p>
    </div></div>`);
    node.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      Audio.sfx('boop');
      if (b.dataset.a === 'back') { UI.close(node); this.back(); return; }
      if (b.dataset.seat) {
        const i = +b.dataset.seat, s = this.seats[i];
        s.kind = KINDS[(KINDS.indexOf(s.kind) + 1) % 3];
        UI.close(node); this.lobby(); return;
      }
      if (b.dataset.game) {
        if (this.seats.filter(s => s.kind !== 'empty').length < 2) { this.seats[1].kind = 'bot'; }
        UI.close(node);
        this.newMatch(PARTY_GAMES.find(G => G.id === b.dataset.game));
      }
    });
    UI.show(node);
  }

  // ---------- a match: 3 rounds ----------
  newMatch(G) {
    const filled = this.seats.map((s, i) => ({ ...s, seat: i })).filter(s => s.kind !== 'empty');
    this.players = filled.map(s => ({ seat: s.seat, kind: s.kind, bot: s.kind === 'bot', color: SEAT_COLORS[s.seat], hero: this.heroFor(s.seat, s.kind), name: this.heroFor(s.seat, s.kind).name }));
    this.match = { G, round: 0, totals: this.players.map(() => 0) };
    this.howTo();
  }

  howTo() {
    const G = this.match.G;
    const humans = this.players.filter(p => !p.bot);
    const corner = ['bottom-left', 'bottom-right', 'top-left', 'top-right'];
    const node = el(`<div class="screen overlay"><div class="panel center party-how">
      <div class="gc-icon">${G.icon}</div><h2>${G.name}</h2><p>${G.how}</p>
      <ul class="how-list">${humans.map(p => `<li style="--pc:${p.color}">${SEAT_DOTS[p.seat]} <b>${esc(p.name)}</b>: buttons ${corner[p.seat]} · keys ${G.buttons === 1 ? KEY_LABELS[p.seat][1] : KEY_LABELS[p.seat].join(' ')}</li>`).join('')}</ul>
      <p class="muted">${ROUNDS} rounds. The higher you finish, the more points you get.</p>
      <div class="row"><button class="btn big green" data-a="go">▶ Let's go!</button><button class="btn ghost" data-a="lobby">Back</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      Audio.sfx('boop'); UI.close(node);
      if (a === 'go') this.startRound(); else this.lobby();
    });
    UI.show(node);
  }

  startRound() {
    const G = this.match.G, { w, h } = this.game.view;
    this.match.round++;
    const tune = AgeMode.tune('party');
    const m = { W: w, H: h, players: this.players, speed: tune.speed || 1, skill: SKILL[AgeMode.id] ?? 0.8, fast: FAST, rand: rng((Date.now() & 0xffff) + this.match.round) };
    this.g = new G(m);
    this.input?.destroy();
    this.input = new PartyInput(this.players.map(p => ({ kind: p.kind, seat: p.seat })), G.buttons, G.labels);
    this.buildTop();
    this.count = FAST ? 0 : 2.4;
    this.state = 'count';
  }

  buildTop() {
    this.top?.remove();
    this.top = el(`<div class="party-top"><button class="pp-pause" aria-label="Pause">⏸</button>
      <span class="pt-round">Round ${this.match.round}/${ROUNDS}</span><span class="pt-status"></span>
      ${this.players.map((p, i) => `<span class="pt-chip" style="--pc:${p.color}" data-i="${i}">${SEAT_DOTS[p.seat]} <b></b></span>`).join('')}</div>`);
    document.getElementById('screens').appendChild(this.top);
    this.top.querySelector('.pp-pause').onclick = () => this.pause();
    this.chips = [...this.top.querySelectorAll('.pt-chip b')];
    this.statusEl = this.top.querySelector('.pt-status');
    this.refreshTop();
  }
  refreshTop() {
    if (!this.g || !this.top) return;
    this.chips.forEach((c, i) => { const s = this.g.chip(i); if (c.textContent !== s) c.textContent = s; });
    const st = this.g.status?.() || '';
    if (this.statusEl.textContent !== st) this.statusEl.textContent = st;
  }

  update(dt) {
    this.t += dt;
    dt = Math.min(dt, 1 / 30);
    for (const c of this.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 120 * dt; c.r += c.vr * dt; }
    this.confetti = this.confetti.filter(c => c.y < this.game.view.h + 20);
    if (this.state === 'count') { this.count -= dt; if (this.count <= 0) { this.state = 'play'; Audio.sfx('chime'); } return; }
    if (this.state !== 'play') return;
    const g = this.g;
    g.bots(dt, this.input);
    g.update(dt, this.input);
    this.input.endFrame();
    const said = new Set();
    for (const s of g.sfx) if (!said.has(s)) { said.add(s); Audio.sfx(s); if (s === 'boing' || s === 'splash') Platform.haptic('light'); }
    g.sfx.length = 0;
    if ((this._tt = (this._tt || 0) + dt) > 0.1) { this._tt = 0; this.refreshTop(); }
    if (g.over) this.endRound();
  }

  endRound() {
    this.state = 'round';
    this.refreshTop();
    this.input.show(false);
    const rank = this.g.ranking(), n = this.players.length;
    const gained = this.players.map(() => 0);
    rank.forEach((pi, r) => { gained[pi] = n - 1 - r; }); // 4 players: 3, 2, 1, 0
    gained.forEach((g, i) => { this.match.totals[i] += g; });
    const last = this.match.round >= ROUNDS;
    Audio.sfx(rank[0] === 0 ? 'fanfare' : 'chime');
    const medal = ['🥇', '🥈', '🥉', '🎈'];
    const node = el(`<div class="screen overlay"><div class="panel center party-round">
      <h2>Round ${this.match.round} ${last ? '· final round!' : ''}</h2>
      <ol class="pr-list">${rank.map((pi, r) => { const p = this.players[pi]; return `<li style="--pc:${p.color}"><span>${medal[r]}</span><b>${esc(p.name)}</b><em>+${gained[pi]}</em><small>${this.match.totals[pi]} pts</small></li>`; }).join('')}</ol>
      <button class="btn big green" data-a="next">${last ? '👑 See the winner' : '▶ Next round'}</button>
    </div></div>`);
    node.addEventListener('click', e => {
      if (!e.target.closest('[data-a]')) return;
      Audio.sfx('boop'); UI.close(node);
      if (last) this.podium(); else this.startRound();
    });
    setTimeout(() => !this.exited && UI.overlay(node), FAST ? 50 : 700);
  }

  podium() {
    this.state = 'podium';
    this.input?.destroy(); this.input = null; this.top?.remove(); this.top = null;
    const tot = this.match.totals, best = Math.max(...tot);
    const order = this.players.map((p, i) => i).sort((a, b) => tot[b] - tot[a]);
    const winners = order.filter(i => tot[i] === best);
    const youWon = winners.includes(0) && !this.players[0].bot;
    const pp = P(); pp.played++;
    if (youWon) pp.wins++;
    const id = this.match.G.id; pp.best[id] = Math.max(pp.best[id] || 0, tot[0]);
    const coins = 10 + (youWon ? 20 : 0);
    Economy.add(coins);
    Save.write();
    Audio.sfx('fanfare'); Platform.haptic('success');
    const { w } = this.game.view;
    for (let i = 0; i < 90; i++) this.confetti.push({ x: Math.random() * w, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 80, vy: 60 + Math.random() * 120, r: Math.random() * 6, vr: (Math.random() - 0.5) * 8, c: SEAT_COLORS[i % 4] });
    const names = winners.map(i => esc(this.players[i].name)).join(' & ');
    const node = el(`<div class="screen overlay"><div class="panel center party-podium">
      <div class="crown">👑</div><h2>${names} win${winners.length > 1 ? '' : 's'}!</h2>
      <ol class="pr-list">${order.map((pi, r) => { const p = this.players[pi]; return `<li style="--pc:${p.color}"><span>${tot[pi] === best ? '👑' : ['🥇', '🥈', '🥉', '🎈'][r]}</span><b>${esc(p.name)}</b><small>${tot[pi]} pts</small></li>`; }).join('')}</ol>
      <p class="r-reward">🪙 +${coins}${youWon ? ' · ⭐ a party win!' : ''}</p>
      <div class="row"><button class="btn green" data-a="again">🔁 Play again</button><button class="btn" data-a="lobby">🎉 Other game</button><button class="btn ghost" data-a="back">${backLabel(this.data.from || 'hub')}</button></div>
    </div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      Audio.sfx('boop'); UI.close(node);
      if (a === 'again') this.newMatch(this.match.G);
      if (a === 'lobby') this.lobby();
      if (a === 'back') this.back();
    });
    resultsOffers(node, { coins });
    setTimeout(() => !this.exited && UI.overlay(node), FAST ? 50 : 400);
  }

  pause() {
    if (this.state !== 'play' && this.state !== 'count') return;
    const was = this.state; this.state = 'pause';
    this.input.show(false);
    const node = el(`<div class="screen overlay"><div class="panel center"><h2>⏸ Paused</h2>
      <div class="row col"><button class="btn green" data-a="resume">▶ Keep playing</button><button class="btn ghost" data-a="lobby">🎉 Back to the party menu</button></div></div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      UI.close(node); Audio.sfx('boop');
      if (a === 'resume') { this.state = was; this.input.show(true); } else this.lobby();
    });
    UI.overlay(node);
  }

  // ---------- drawing ----------
  draw(ctx) {
    const { w, h } = this.game.view, t = this.t;
    if (this.g && this.state !== 'lobby') this.g.draw(ctx, t);
    else {
      for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? '#FF8FB1' : '#FFF3E3'; ctx.fillRect((i * w) / 16, 0, w / 16 + 1, h); }
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 12; i++) star(ctx, (i * 211 + t * 20) % w, 40 + ((i * 97) % (h - 80)), 8 + (i % 3) * 3, ['#FFE066', '#7FE3FF', '#B48CFF'][i % 3]);
    }
    if (this.state === 'count') text(ctx, this.count > 1.6 ? '3' : this.count > 0.8 ? '2' : '1', w / 2, h * 0.45, { size: 96, color: '#FFE066', width: 8 });
    for (const c of this.confetti) { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r); ctx.fillStyle = c.c; ctx.fillRect(-5, -3, 10, 6); ctx.restore(); }
  }
}
