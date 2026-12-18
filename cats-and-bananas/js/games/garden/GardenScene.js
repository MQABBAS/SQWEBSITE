// 🌱 Banana Garden: plant seeds, water them, pick the fruit, sell it at the stand.
// Plants grow in real time, even while the game is closed. The weather changes every few
// minutes: rain makes Wet fruit, snow makes Frozen fruit, the Golden Sun makes Golden
// fruit, a Rainbow Shower makes the rarest of all. Night makes things glow.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { OUTLINE as OUT, ell, rr, text, star, cloud, banana as drawBanana } from '../../core/Renderer.js';
import { drawCharacter } from '../../entities/Character.js';
import { drawPet } from '../../entities/Critters.js';
import { UI, el, esc, confirmPanel } from '../../ui/UIManager.js';
import { toast } from '../../ui/Toast.js';
import { Economy } from '../../systems/EconomySystem.js';
import { Platform } from '../../platform/Platform.js';
import { AgeMode } from '../../hub/AgeMode.js';
import { backLabel } from '../../hub/nav.js';
import * as G from './Garden.js';

const COLS = 4, ROWS = 3, PW = 112, PH = 74, GX = 16, GY = 18;
const fmt = ms => { const s = Math.ceil(ms / 1000); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}s`; };
const mutText = muts => muts.map(m => G.MUTS[m].icon).join('');
const fruitName = f => `${f.muts.map(m => G.MUTS[m].name).join(' ')} ${G.seedById(f.seed).name}`.trim();

export class GardenScene {
  constructor(game, data = {}) {
    this.game = game; this.data = data; this.t = 0;
    this.tool = null; this.fx = []; this.floats = []; this.fruitCache = new Map();
    this.hero = { x: 0, y: 0, tx: null, facing: 1 };
  }

  get g() { return G.fix(Save.data.games.garden ||= G.newGarden()); }
  now() { return Date.now(); }
  get mode() { return AgeMode.id; }
  get luck() { return Save.data.pets.active ? 0.15 : 0; }

  async enter() {
    UI.hud(false); UI.clear();
    Audio.music('garden');
    const g = this.g; Save.write();
    const c = this.game.canvas;
    this.onDown = e => this.tap(e);
    c.addEventListener('pointerdown', this.onDown);
    this.onKey = e => { if (e.key === 'Escape') this.back(); };
    addEventListener('keydown', this.onKey);
    const L = this.layout();
    this.hero.x = L.x0 - 70; this.hero.y = L.y0 + L.h - 6;
    // pick the first seed you have
    this.tool = Object.keys(g.seeds)[0] ? 'seed:' + Object.keys(g.seeds)[0] : 'water';
    this.buildHud();
    const now = this.now(), ripe = g.plots.filter(p => p && G.isRipe(p, now, this.mode)).length;
    if (ripe) setTimeout(() => !this.exited && toast(`🌱 ${ripe} ${ripe === 1 ? 'plant is' : 'plants are'} ready to pick!`, 'good'), 400);
    else if (!g.harvested && !g.plots.some(Boolean)) setTimeout(() => !this.exited && toast('🥕 Pick a seed at the bottom, then tap the soil to plant it!'), 400);
    // a new season: say what's special (once per season per year)
    const se = G.seasonAt(now), key = `${new Date(now).getFullYear()}-${se.id}`;
    if (g.seasonSeen !== key) { g.seasonSeen = key; Save.write(); setTimeout(() => !this.exited && toast(`${se.icon} ${se.name} in the garden! ${se.tip}`, 'good'), ripe ? 2600 : 1400); }
  }

  exit() {
    this.exited = true;
    this.game.canvas.removeEventListener('pointerdown', this.onDown);
    removeEventListener('keydown', this.onKey);
    this.hudNode?.remove();
    UI.clear();
  }

  back() { Audio.sfx('boop'); this.game.go(['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub', { isle: 2 }); }

  // ---------- HUD ----------
  buildHud() {
    this.hudNode?.remove();
    this.hudNode = el(`<div class="gd-hud">
      <div class="gd-top">
        <button class="gd-b round" data-a="back" aria-label="${esc(backLabel(this.data.from || 'hub', 'Back to the '))}">⬅</button>
        <span class="gd-pill gd-coins">🪙 <b></b></span>
        <span class="gd-pill gd-weather"></span>
        <span class="grow"></span>
        <button class="gd-b" data-a="shop">🛒 Seeds<small class="gd-restock"></small></button>
        <button class="gd-b" data-a="basket">🧺 <b class="gd-bn">0</b></button>
        <button class="gd-b" data-a="book" aria-label="Garden book">📒</button>
      </div>
      <div class="gd-hint"></div>
      <div class="gd-tray"></div>
    </div>`);
    document.getElementById('screens').appendChild(this.hudNode);
    this.hudNode.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'back') return this.back();
      if (a === 'shop') return this.openShop();
      if (a === 'basket') return this.openBasket();
      if (a === 'book') return this.openBook();
      if (b.dataset.tool) { this.tool = b.dataset.tool; Audio.sfx('click'); this.refreshTray(); }
    });
    this.$ = {
      coins: this.hudNode.querySelector('.gd-coins b'), weather: this.hudNode.querySelector('.gd-weather'),
      restock: this.hudNode.querySelector('.gd-restock'), bn: this.hudNode.querySelector('.gd-bn'),
      hint: this.hudNode.querySelector('.gd-hint'), tray: this.hudNode.querySelector('.gd-tray'),
    };
    this.refreshTray();
    requestAnimationFrame(() => this.hudNode?.classList.add('in'));
  }

  refreshTray() {
    const g = this.g;
    const seeds = G.SEEDS.filter(s => g.seeds[s.id] > 0);
    if (this.tool?.startsWith('seed:') && !(g.seeds[this.tool.slice(5)] > 0)) this.tool = seeds[0] ? 'seed:' + seeds[0].id : 'water';
    this.$.tray.innerHTML =
      `<button class="gd-tool ${this.tool === 'water' ? 'on' : ''}" data-tool="water" aria-label="Watering can">💧<small>Water</small></button>` +
      seeds.map(s => `<button class="gd-tool ${this.tool === 'seed:' + s.id ? 'on' : ''}" data-tool="seed:${s.id}" style="--rc:${G.RARITY[s.rarity].color}" aria-label="${esc(s.name)} seeds">${s.icon}<small>×${g.seeds[s.id]}</small></button>`).join('') +
      (seeds.length ? '' : '<span class="gd-empty">No seeds! Tap 🛒 Seeds</span>') +
      `<button class="gd-tool ${this.tool === 'dig' ? 'on' : ''}" data-tool="dig" aria-label="Spade">🪏<small>Dig</small></button>`;
    this.$.bn.textContent = g.basket.length;
    this.$.coins.textContent = Save.data.coins;
  }

  refreshTop() {
    if (!this.$) return;
    const now = this.now(), w = G.weatherAt(now), night = G.isNight(now);
    const se = G.seasonAt(now);
    const txt = `<span title="${se.name}">${se.icon}</span> ${w.icon} ${w.name}${night ? ' · 🌙' : ''} <small>${fmt(w.endsAt - now)}</small>`;
    if (this.$.weather.innerHTML !== txt) this.$.weather.innerHTML = txt;
    const rs = fmt(G.shopStock(now).restockAt - now);
    if (this.$.restock.textContent !== rs) this.$.restock.textContent = rs;
    const c = String(Save.data.coins);
    if (this.$.coins.textContent !== c) this.$.coins.textContent = c;
    const n = String(this.g.basket.length);
    if (this.$.bn.textContent !== n) this.$.bn.textContent = n;
    const hint = this.hint();
    if (this.$.hint.textContent !== hint) this.$.hint.textContent = hint;
  }
  hint() {
    const g = this.g, now = this.now();
    if (this.tool?.startsWith('seed:')) return `Tap empty soil to plant ${G.seedById(this.tool.slice(5)).icon}`;
    if (this.tool === 'dig') return 'Tap a plant to dig it up';
    if (g.plots.some(p => p && G.isRipe(p, now, this.mode))) return 'Tap ripe plants to pick them!';
    return 'Tap growing plants to water them 💧';
  }

  // ---------- layout ----------
  layout() {
    const W = this.game.view.w;
    const w = COLS * PW + (COLS - 1) * GX, h = ROWS * PH + (ROWS - 1) * GY;
    const x0 = Math.round(W / 2 - w / 2 + 50), y0 = 166;
    return { W, x0, y0, w, h, plot: i => ({ x: x0 + (i % COLS) * (PW + GX), y: y0 + Math.floor(i / COLS) * (PH + GY) }) };
  }
  plotAt(x, y) {
    const L = this.layout();
    for (let i = 0; i < G.PLOTS; i++) { const p = L.plot(i); if (x >= p.x - 6 && x <= p.x + PW + 6 && y >= p.y - 40 && y <= p.y + PH + 6) return i; }
    return -1;
  }

  // ---------- tapping the garden ----------
  tap(e) {
    if (document.querySelector('#screens .overlay:not(.closing)')) return;   // a panel is open
    const { x, y } = this.game.toVirtual(e.clientX, e.clientY);
    const i = this.plotAt(x, y);
    if (i < 0) return;
    const g = this.g, now = this.now(), p = g.plots[i], L = this.layout(), pp = L.plot(i);
    this.hero.tx = pp.x - 26; this.hero.ty = pp.y + PH - 4;
    if (i >= g.open) return this.buyPlot(i);
    if (p && this.tool === 'dig') {
      const s = G.seedById(p.seed);
      confirmPanel(`Dig up this ${s.name}? You won't get the seed back.`, () => { G.dig(g, i); Save.write(); Audio.sfx('crunch'); this.burst(pp.x + PW / 2, pp.y + PH / 2, ['#8A5A2B', '#C98B4F'], 10); }, { yes: '🪏 Dig it up', no: 'Keep it' });
      return;
    }
    if (p && G.isRipe(p, now, this.mode)) return this.pick(i);
    if (p) {
      const add = G.water(p, now, this.mode);
      if (add > 0) { Audio.sfx('drip'); Platform.haptic('light'); this.splash(pp.x + PW / 2, pp.y + 20); this.float(pp.x + PW / 2, pp.y - 10, `💧 −${Math.round(add / 1000)}s`, '#5BC0FF'); Save.write(); }
      else this.float(pp.x + PW / 2, pp.y - 10, 'Fully watered!', '#fff');
      return;
    }
    // empty soil: plant
    if (this.tool?.startsWith('seed:')) {
      const id = this.tool.slice(5);
      if (G.plant(g, i, id, now)) {
        Audio.sfx('pop'); Platform.haptic('light'); Save.write();
        this.burst(pp.x + PW / 2, pp.y + PH / 2, ['#8A5A2B', '#7CE8A3'], 8);
        this.refreshTray();
      }
    } else if (!Object.keys(g.seeds).length) { Audio.sfx('oops'); toast('No seeds left! Buy some in the 🛒 Seeds shop.'); }
    else { Audio.sfx('oops'); toast('Pick a seed from the bottom first! 🌱'); }
  }

  pick(i) {
    const g = this.g, now = this.now(), L = this.layout(), pp = L.plot(i);
    const r = G.harvest(g, i, now, this.mode, this.luck);
    if (!r) return;
    if (r.full) { Audio.sfx('oops'); toast('🧺 Your basket is full! Sell some fruit first.'); return; }
    Save.write();
    const f = r.fruit, x = pp.x + PW / 2, y = pp.y + 10;
    this.fx.push({ kind: 'fly', f, x, y, t: 0 });
    const rare = f.muts.includes('rainbow') || f.muts.includes('golden');
    Audio.sfx(rare ? 'fanfare' : 'nom'); Platform.haptic(rare ? 'success' : 'light');
    this.burst(x, y, f.muts.includes('rainbow') ? ['#FF6B6B', '#FFE06B', '#7FD17A', '#6BB8FF', '#B48CFF'] : f.muts.includes('golden') ? ['#FFE06B', '#FFC83D', '#fff'] : [G.seedById(f.seed).color, '#fff'], rare ? 30 : 10);
    this.float(x, y - 20, `${G.seedById(f.seed).icon}${mutText(f.muts)} 🪙${f.value}`, rare ? '#FFE06B' : '#fff');
    if (f.muts.includes('rainbow')) toast(`🌈 WOW! A RAINBOW ${G.seedById(f.seed).name.toUpperCase()}! Worth 🪙 ${f.value}!`, 'gold');
    else if (f.muts.includes('golden')) toast(`🌟 A Golden ${G.seedById(f.seed).name}! Worth 🪙 ${f.value}`, 'gold');
    for (const m of r.fresh) if (m !== 'plain') setTimeout(() => !this.exited && toast(`📒 New in your Garden Book: ${G.MUTS[m].icon} ${G.MUTS[m].name} ${G.seedById(f.seed).name}!`, 'good'), 900);
    this.refreshTray();
  }

  buyPlot(i) {
    const g = this.g;
    if (i !== g.open) { toast('Open the plots in order! 🔒'); return; }
    const cost = G.plotCost(g.open);
    if (cost == null) return;
    if (Save.data.coins < cost) { Audio.sfx('oops'); toast(`You need 🪙 ${cost} to open this plot. Sell some fruit!`); return; }
    confirmPanel(`Open a new garden plot for 🪙 ${cost}?`, () => {
      if (!Economy.spend(cost)) return;
      G.openPlot(g); Save.write(); Audio.sfx('fanfare');
      const pp = this.layout().plot(i); this.burst(pp.x + PW / 2, pp.y + PH / 2, ['#8A5A2B', '#FFE06B'], 16);
      this.refreshTray();
    }, { yes: `Open it! 🪙 ${cost}`, no: 'Not now' });
  }

  // ---------- panels ----------
  openShop() {
    Audio.sfx('open');
    const node = el(`<div class="screen overlay"><div class="panel has-close gd-panel"><button class="close-x" aria-label="Close">✕</button>
      <h2>🛒 Seed Shop</h2><p class="center muted gd-rs"></p><div class="gd-shop"></div></div></div>`);
    const render = () => {
      const g = this.g, now = this.now(), st = G.shopStock(now);
      node.querySelector('.gd-rs').textContent = `New seeds in ${fmt(st.restockAt - now)} · 🪙 ${Save.data.coins}`;
      const se = G.seasonAt(now);
      const list = [...G.SEEDS.filter(s => s.season && G.inSeason(s, now)), ...G.SEEDS.filter(s => !s.season), ...G.SEEDS.filter(s => s.season && !G.inSeason(s, now))];
      node.querySelector('.gd-shop').innerHTML = `<p class="center gd-season">${se.icon} <b>${se.name}</b> · ${esc(se.tip)}</p>` + list.map(s => {
        const n = G.left(g, now, s.id), R = G.RARITY[s.rarity], off = s.season && !G.inSeason(s, now), S = s.season && G.SEASONS[s.season];
        const can = n > 0 && Save.data.coins >= s.price;
        return `<div class="gd-seed ${n ? '' : 'out'} ${S ? 'seasonal' : ''}" style="--rc:${R.color}">
          <span class="gd-si">${s.icon}</span>
          <span class="gd-st"><b>${esc(s.name)}</b><small>${S ? `${S.icon} <i>${S.name} only</i> · ` : `<i>${R.name}</i> · `}${s.grow} min${s.regrow ? ' · fruit again and again' : ''}${s.night ? ' · glows at night' : ''}</small></span>
          <span class="gd-sn">${off ? `Back in ${S.name.toLowerCase()}` : n ? `${n} left` : 'Sold out'}</span>
          <button class="btn small ${can ? 'green' : ''}" data-buy="${s.id}" ${n ? '' : 'disabled'}>🪙 ${s.price}</button></div>`;
      }).join('');
      g.shop.slot = st.slot;
    };
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('close-x')) { clearInterval(tick); UI.close(node); this.refreshTray(); return; }
      if (b.dataset.buy) {
        const s = G.seedById(b.dataset.buy);
        if (Save.data.coins < s.price) { Audio.sfx('oops'); toast('Not enough coins yet! Sell some fruit 🧺'); return; }
        if (G.left(this.g, this.now(), s.id) <= 0) return;
        Economy.spend(s.price); G.buySeed(this.g, s.id, this.now()); Save.write();
        Audio.sfx('coin'); this.tool = 'seed:' + s.id;
        render(); this.refreshTray();
      }
    });
    const tick = setInterval(() => { if (!node.isConnected) clearInterval(tick); else render(); }, 1000);
    render();
    UI.overlay(node);
  }

  openBasket() {
    Audio.sfx('open');
    const node = el(`<div class="screen overlay"><div class="panel has-close gd-panel"><button class="close-x" aria-label="Close">✕</button>
      <h2>🧺 Your Basket</h2><div class="gd-basket"></div><div class="row"><button class="btn big gold" data-a="sellall"></button></div></div></div>`);
    const render = () => {
      const g = this.g;
      const list = [...g.basket].sort((a, b) => b.value - a.value);
      node.querySelector('.gd-basket').innerHTML = list.length ? list.map(f => `<button class="gd-fruit ${f.muts.length ? 'mut' : ''}" data-sell="${f.id}" title="Sell ${esc(fruitName(f))}" style="--fc:${f.muts.length ? G.MUTS[f.muts[f.muts.length - 1]].color : '#fff'}">
          <span class="gd-fi">${G.seedById(f.seed).icon}</span><span class="gd-fm">${mutText(f.muts)}</span><small>🪙 ${f.value}</small></button>`).join('')
        : '<p class="center muted">Empty! Pick ripe plants to fill it. 🌱</p>';
      const tot = g.basket.reduce((a, f) => a + f.value, 0);
      const b = node.querySelector('[data-a="sellall"]');
      b.textContent = `💰 Sell all for 🪙 ${tot}`; b.disabled = !tot;
    };
    node.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('close-x')) { UI.close(node); this.refreshTray(); return; }
      if (b.dataset.a === 'sellall' || b.dataset.sell) {
        const r = G.sell(this.g, b.dataset.sell ? [+b.dataset.sell] : null);
        if (!r.coins) return;
        Economy.add(r.coins); Save.write();
        Audio.sfx('coin'); Platform.haptic('medium');
        if (r.n > 1) toast(`💰 Sold ${r.n} fruit for 🪙 ${r.coins}!`, 'gold');
        if (AgeMode.id === 'pro') Platform.gameCenter.submitScore('cab.garden.sale', this.g.bestSale);
        render(); this.refreshTray();
      }
    });
    render();
    UI.overlay(node);
  }

  openBook() {
    Audio.sfx('open');
    const g = this.g, kinds = ['plain', ...G.MUT_ORDER];
    const head = kinds.map(k => `<th title="${k === 'plain' ? 'Normal' : G.MUTS[k].name}">${k === 'plain' ? '🌱' : G.MUTS[k].icon}</th>`).join('');
    const rows = G.SEEDS.map(s => `<tr><th>${s.icon} <span>${esc(s.name)}</span></th>${kinds.map(k => `<td>${(g.book[s.id] || []).includes(k) ? '✅' : '·'}</td>`).join('')}</tr>`).join('');
    const node = el(`<div class="screen overlay"><div class="panel has-close gd-panel"><button class="close-x" aria-label="Close">✕</button>
      <h2>📒 Garden Book</h2>
      <p class="center muted">Found <b>${G.bookCount(g)}</b> of ${G.bookTotal()} · every 3 finds = ⭐ 1 Banana Star${Save.data.pets.active ? ' · 🐾 your pet brings extra luck!' : ''}</p>
      <div class="gd-book"><table><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table></div>
      <p class="center muted gd-legend">${G.MUT_ORDER.map(m => `${G.MUTS[m].icon} ${G.MUTS[m].name} ×${G.MUTS[m].mul}`).join(' · ')}</p>
      <p class="center muted">🌧️ Rain → Wet · ❄️ Snow → Frozen · 🌙 Night → Glowing · 🌟 Golden Sun → Golden · 🌈 Rainbow Shower → Rainbow</p>
      <p class="center muted">🧺 Sold so far: 🪙 ${g.sold} · Best sale: 🪙 ${g.bestSale} · Picked: ${g.harvested}</p></div></div>`);
    node.querySelector('.close-x').onclick = () => UI.close(node);
    UI.overlay(node);
  }

  // ---------- effects ----------
  burst(x, y, cols, n) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 160; this.fx.push({ kind: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, t: 0.7, c: cols[i % cols.length] }); } }
  splash(x, y) { for (let i = 0; i < 9; i++) this.fx.push({ kind: 'drop', x: x - 20 + Math.random() * 40, y: y - 40 - Math.random() * 20, vy: 120 + Math.random() * 80, t: 0.5 }); this.can = 0.6; }
  float(x, y, txt, c) { this.floats.push({ x, y, txt, c, t: 1.3 }); }

  update(dt) {
    this.t += dt;
    for (const f of this.fx) {
      if (f.kind === 'fly') f.t += dt * 1.6;
      else { f.t -= dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; if (f.kind === 'p') f.vy += 400 * dt; }
    }
    this.fx = this.fx.filter(f => (f.kind === 'fly' ? f.t < 1 : f.t > 0));
    for (const f of this.floats) f.t -= dt;
    this.floats = this.floats.filter(f => f.t > 0);
    if (this.can > 0) this.can -= dt;
    const h = this.hero;
    if (h.tx != null) {
      const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy), sp = 520 * dt;
      if (d < sp) { h.x = h.tx; h.y = h.ty; h.tx = null; } else { h.x += dx / d * sp; h.y += dy / d * sp; h.facing = dx >= 0 ? 1 : -1; }
    }
    this.topT = (this.topT || 0) - dt;
    if (this.topT <= 0) { this.topT = 0.25; this.refreshTop(); }
  }

  // a ripe plant shows what its fruit will be (worked out once, then remembered)
  fruitFor(p, now) {
    const key = p.id + ':' + p.n;
    let f = this.fruitCache.get(key);
    if (!f) { f = G.rollFruit(p, G.ripeAt(p, now, this.mode), this.luck); this.fruitCache.set(key, f); }
    return f;
  }

  // ---------- drawing ----------
  draw(ctx) {
    const W = this.game.view.w, H = this.game.view.h, t = this.t, now = this.now();
    const w = G.weatherAt(now), night = G.nightAmount(now);
    // sky
    let gr = ctx.createLinearGradient(0, 0, 0, H * 0.4);
    gr.addColorStop(0, w.kind === 'rain' ? '#9FB7C9' : w.kind === 'snow' ? '#C9DCEB' : w.kind === 'golden' ? '#FFD98A' : '#8FD3FF');
    gr.addColorStop(1, w.kind === 'golden' ? '#FFF1C9' : '#E2F5FF');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    if (w.kind === 'sunny' || w.kind === 'golden') { ctx.fillStyle = w.kind === 'golden' ? '#FFC83D' : '#FFE680'; ell(ctx, W * 0.88, 70, 36, 36); ctx.fill(); }
    if (w.kind === 'golden') { ctx.save(); ctx.translate(W * 0.88, 70); ctx.rotate(t * 0.2); ctx.fillStyle = 'rgba(255,200,60,.25)'; for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.fillRect(40, -6, 80, 12); } ctx.restore(); }
    if (w.kind === 'rainbow') {
      ctx.lineWidth = 14;
      ['#FF6B6B', '#FFB35A', '#FFE06B', '#7FD17A', '#6BB8FF', '#B48CFF'].forEach((c, i) => { ctx.strokeStyle = c; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(W * 0.5, H * 0.62, W * 0.42 - i * 14, Math.PI, 0); ctx.stroke(); });
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < 4; i++) cloud(ctx, ((i * 330 + t * 8) % (W + 300)) - 150, 40 + (i % 2) * 30, w.kind === 'rain' || w.kind === 'snow' ? 1.1 : 0.8);
    // hills and ground
    ctx.fillStyle = '#9EDC7A'; ell(ctx, W * 0.2, 150, W * 0.35, 60); ctx.fill(); ell(ctx, W * 0.8, 150, W * 0.4, 70); ctx.fill();
    gr = ctx.createLinearGradient(0, 130, 0, H); gr.addColorStop(0, '#8ED66B'); gr.addColorStop(1, '#6FBF4E');
    ctx.fillStyle = gr; ctx.fillRect(0, 140, W, H);
    if (w.kind === 'snow') { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(0, 140, W, H); }
    const L = this.layout();
    // fence behind the garden
    ctx.fillStyle = '#F4E3C3'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    for (let x = L.x0 - 40; x < L.x0 + L.w + 40; x += 26) { rr(ctx, x, 120, 16, 40, [8, 8, 0, 0]); ctx.fill(); ctx.stroke(); }
    ctx.fillRect(L.x0 - 44, 132, L.w + 88, 8); ctx.strokeRect(L.x0 - 44, 132, L.w + 88, 8);
    // the sign
    rr(ctx, L.x0 - 140, 120, 104, 34, 8); ctx.fillStyle = '#C98B4F'; ctx.fill(); ctx.stroke();
    text(ctx, '🌱 My Garden', L.x0 - 88, 137, { size: 14, color: '#fff', width: 4 });
    // the fruit stand
    this.drawStand(ctx, L.x0 + L.w + 64, L.y0 + 140);

    // plots
    const g = this.g;
    for (let i = 0; i < G.PLOTS; i++) this.drawPlot(ctx, i, L.plot(i), g, now, night);
    // hero + pet
    const h = this.hero, s = Save.data, walking = h.tx != null;
    if (s.pets.active) { try { drawPet(ctx, s.pets.active, h.x - 40 * h.facing, h.y + 4, t, { facing: h.facing, scale: 0.55, anim: walking ? 'walk' : 'idle' }); } catch { /* */ } }
    if (s.hero) drawCharacter(ctx, s.hero, { x: h.x, y: h.y, scale: 0.72, t, anim: walking ? 'walk' : 'idle', facing: h.facing, cos: s.cosmetics.equipped });
    if (this.can > 0) { ctx.font = '30px serif'; ctx.textAlign = 'center'; ctx.fillText('🚿', h.x + 26 * h.facing, h.y - 70); }

    // weather on top
    if (w.kind === 'rain' || w.kind === 'rainbow') {
      ctx.strokeStyle = 'rgba(80,140,220,.55)'; ctx.lineWidth = 2;
      for (let i = 0; i < 90; i++) { const x = (i * 97 + t * 60) % W, y = (i * 53 + t * 520) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 12); ctx.stroke(); }
    }
    if (w.kind === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      for (let i = 0; i < 70; i++) { const x = (i * 131 + Math.sin(t + i) * 20) % W, y = (i * 71 + t * 50) % H; ell(ctx, x, y, 3, 3); ctx.fill(); }
    }
    const se = G.seasonAt(now);
    if (se.id === 'spring' || se.id === 'autumn') {   // 🌸 petals / 🍂 leaves drifting down
      const cols = se.id === 'spring' ? ['#FFB7D5', '#FFD1E6', '#FFFFFF'] : ['#E8862A', '#C8522A', '#F2B134'];
      for (let i = 0; i < 16; i++) {
        const k = (t * 0.07 + i / 16) % 1, x = ((i * 211) % W) + Math.sin(t * 1.3 + i) * 30, y = k * H;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i); ctx.fillStyle = cols[i % 3]; ell(ctx, 0, 0, se.id === 'spring' ? 4 : 6, se.id === 'spring' ? 2.5 : 3.5); ctx.fill(); ctx.restore();
      }
    }
    if (w.kind === 'rainbow' || w.kind === 'golden') for (let i = 0; i < 10; i++) { const k = (t * 0.6 + i / 10) % 1; ctx.globalAlpha = 1 - k; star(ctx, (i * 173) % W, 150 + k * 300, 5, w.kind === 'golden' ? '#FFE06B' : `hsl(${i * 36},90%,65%)`, null); ctx.globalAlpha = 1; }
    if (night > 0) {
      ctx.fillStyle = `rgba(20,24,70,${0.45 * night})`; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = `rgba(255,255,220,${night})`;
      for (let i = 0; i < 24; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 2 + i); ell(ctx, (i * 211) % W, (i * 37) % 120, 1.5 + tw, 1.5 + tw); ctx.fill(); }
      // glowing plants show through the dark
      for (let i = 0; i < g.open; i++) {
        const p = g.plots[i]; if (!p) continue;
        const ss = G.seedById(p.seed); if (!ss.night) continue;
        const pp = L.plot(i); ctx.fillStyle = `rgba(127,227,255,${0.25 * night})`; ell(ctx, pp.x + PW / 2, pp.y + PH / 2 - 10, 46, 30); ctx.fill();
      }
    }
    // effects
    for (const f of this.fx) {
      if (f.kind === 'p') { ctx.globalAlpha = Math.min(1, f.t * 2); ctx.fillStyle = f.c; ell(ctx, f.x, f.y, 4, 4); ctx.fill(); ctx.globalAlpha = 1; }
      if (f.kind === 'drop') { ctx.fillStyle = '#5BC0FF'; ell(ctx, f.x, f.y, 3, 5); ctx.fill(); }
      if (f.kind === 'fly') {
        // fruit flies into the basket (top right)
        const k = f.t, ex = W - 120, ey = 26, x = f.x + (ex - f.x) * k, y = f.y + (ey - f.y) * k - Math.sin(k * Math.PI) * 120;
        drawFruit(ctx, f.f.seed, x, y, 14 * (1 - k * 0.4), f.f.muts, this.t);
      }
    }
    for (const f of this.floats) { ctx.globalAlpha = Math.min(1, f.t * 2); text(ctx, f.txt, f.x, f.y - (1.3 - f.t) * 40, { size: 17, color: f.c }); ctx.globalAlpha = 1; }
  }

  drawStand(ctx, x, y) {
    if (x + 60 > this.game.view.w) return;
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.fillStyle = '#C98B4F'; rr(ctx, -40, -30, 80, 40, 4); ctx.fill(); ctx.stroke();
    ctx.fillRect(-36, -100, 6, 70); ctx.strokeRect(-36, -100, 6, 70); ctx.fillRect(30, -100, 6, 70); ctx.strokeRect(30, -100, 6, 70);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#FF6B6B'; ctx.beginPath(); ctx.moveTo(-46 + i * 18.4, -100); ctx.lineTo(-46 + (i + 1) * 18.4, -100); ctx.lineTo(-46 + (i + 0.5) * 18.4, -84); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    const n = Math.min(6, this.g.basket.length);
    for (let i = 0; i < n; i++) { const f = this.g.basket[this.g.basket.length - 1 - i]; drawFruit(ctx, f.seed, -28 + i * 11, -38 - (i % 2) * 6, 8, f.muts, this.t); }
    text(ctx, '🧺 Sell', 0, -10, { size: 13, color: '#fff', width: 3 });
    ctx.restore();
  }

  drawPlot(ctx, i, pp, g, now, night) {
    const { x, y } = pp, t = this.t;
    ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    if (i >= g.open) {
      rr(ctx, x, y, PW, PH, 12); ctx.fillStyle = 'rgba(90,140,60,.5)'; ctx.fill();
      ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(59,42,30,.45)'; ctx.stroke(); ctx.setLineDash([]);
      if (i === g.open) { text(ctx, '🔒', x + PW / 2, y + PH / 2 - 8, { size: 20, stroke: null }); text(ctx, `🪙 ${G.plotCost(i)}`, x + PW / 2, y + PH / 2 + 16, { size: 14, color: '#FFE06B', width: 4 }); }
      return;
    }
    // soil bed with furrows
    rr(ctx, x, y, PW, PH, 12); ctx.fillStyle = '#9A6738'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,35,15,.35)'; ctx.lineWidth = 2;
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + 10, y + k * PH / 4); ctx.lineTo(x + PW - 10, y + k * PH / 4); ctx.stroke(); }
    const p = g.plots[i];
    if (!p) {
      if (this.tool?.startsWith('seed:')) { ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 4 + i); text(ctx, '＋', x + PW / 2, y + PH / 2, { size: 26, color: '#fff', stroke: null }); ctx.globalAlpha = 1; }
      return;
    }
    if (p.water > 0) { ctx.fillStyle = 'rgba(40,20,10,.25)'; rr(ctx, x + 4, y + 4, PW - 8, PH - 8, 10); ctx.fill(); }
    const s = G.seedById(p.seed), pr = G.progress(p, now, this.mode), ripe = pr >= 1;
    const cx = x + PW / 2, by = y + PH - 14;
    drawPlant(ctx, s, cx, by, pr, t + i, ripe ? this.fruitFor(p, now) : null, p.n);
    if (!ripe) {
      // a little growing bar and the time left
      rr(ctx, x + 14, y + PH - 9, PW - 28, 6, 3); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
      rr(ctx, x + 14, y + PH - 9, (PW - 28) * pr, 6, 3); ctx.fillStyle = '#7CE8A3'; ctx.fill();
      text(ctx, fmt(G.msLeft(p, now, this.mode)), x + PW - 22, y + 12, { size: 11, color: '#fff', width: 3 });
    } else {
      const b = Math.sin(t * 5 + i) * 3;
      text(ctx, '✋', x + PW - 14, y + 8 + b, { size: 16, stroke: null });
    }
  }
}

// ---------- plant & fruit art ----------
function drawPlant(ctx, s, x, by, pr, t, fruit, n) {
  ctx.save();
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  const sway = Math.sin(t * 2) * 0.05;
  if (pr < 0.12 && n === 0) {
    // seed mound with a tiny sprout
    ctx.fillStyle = '#7A4E2D'; ell(ctx, x, by, 14, 6); ctx.fill();
    ctx.fillStyle = s.leaf; ell(ctx, x - 3, by - 6, 3, 5, -0.5); ctx.fill(); ell(ctx, x + 3, by - 6, 3, 5, 0.5); ctx.fill();
    ctx.restore(); return;
  }
  const grow = n > 0 ? 1 : Math.min(1, pr);
  if (s.tree) {
    const hgt = 20 + 46 * grow;
    ctx.fillStyle = '#8A5A2B'; rr(ctx, x - 5, by - hgt, 10, hgt, 4); ctx.fill(); ctx.stroke();
    ctx.translate(x, by - hgt); ctx.rotate(sway);
    ctx.fillStyle = s.leaf;
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.62; ell(ctx, Math.cos(a) * 18 * grow, Math.sin(a) * 10 * grow, 20 * grow + 4, 7 * grow + 3, a); ctx.fill(); ctx.stroke(); }
    if (fruit) for (let k = 0; k < 3; k++) drawFruit(ctx, s.id, -14 + k * 14, 10 + (k % 2) * 4, 9 * fruitScale(fruit), fruit.muts, t + k);
    else if (pr > 0.5) for (let k = 0; k < 3; k++) { ctx.fillStyle = '#9BD36B'; ell(ctx, -14 + k * 14, 10, 4 * pr, 4 * pr); ctx.fill(); }
    ctx.restore(); return;
  }
  const hgt = 10 + 26 * grow;
  ctx.translate(x, by); ctx.rotate(sway);
  ctx.strokeStyle = s.leaf; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -hgt); ctx.stroke();
  ctx.fillStyle = s.leaf; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  for (let k = 0; k < 3; k++) { const yy = -hgt * (0.3 + k * 0.25), d = k % 2 ? 1 : -1; ell(ctx, d * 9 * grow, yy, 9 * grow + 2, 4 * grow + 1.5, d * 0.5); ctx.fill(); ctx.stroke(); }
  if (fruit) drawFruit(ctx, s.id, 0, -hgt - 6, 13 * fruitScale(fruit), fruit.muts, t);
  else if (pr > 0.55) { ctx.fillStyle = '#9BD36B'; ell(ctx, 0, -hgt - 3, 5 * pr, 5 * pr); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
const fruitScale = f => (f.muts.includes('big') ? 1.35 : 1);

// one fruit, with its surprises (golden, rainbow, frozen, wet, glowing)
export function drawFruit(ctx, id, x, y, r, muts = [], t = 0) {
  const s = G.seedById(id);
  let col = s.color;
  if (muts.includes('golden')) col = '#FFC83D';
  if (muts.includes('rainbow')) col = `hsl(${(t * 140) % 360},90%,62%)`;
  ctx.save(); ctx.translate(x, y);
  if (muts.includes('glowing')) { ctx.shadowColor = '#7FFFD4'; ctx.shadowBlur = 16; }
  ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.fillStyle = col;
  switch (id) {
    case 'carrot': ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.5); ctx.lineTo(r * 0.6, -r * 0.5); ctx.lineTo(0, r * 1.1); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = s.leaf; ell(ctx, 0, -r * 0.8, r * 0.3, r * 0.45); ctx.fill(); break;
    case 'strawberry': ctx.beginPath(); ctx.moveTo(0, r); ctx.bezierCurveTo(-r * 1.3, 0, -r * 0.7, -r, 0, -r * 0.6); ctx.bezierCurveTo(r * 0.7, -r, r * 1.3, 0, 0, r); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FFF3A6'; for (let k = 0; k < 4; k++) { ell(ctx, (k % 2 ? 1 : -1) * r * 0.3, -r * 0.1 + k * r * 0.2, 1.4, 1.4); ctx.fill(); } break;
    case 'sunflower': for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; ell(ctx, Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, r * 0.4, r * 0.2, a); ctx.fill(); } ctx.fillStyle = '#7A4E2D'; ell(ctx, 0, 0, r * 0.5, r * 0.5); ctx.fill(); ctx.stroke(); break;
    case 'chilli': ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.8); ctx.quadraticCurveTo(r * 0.8, -r * 0.3, r * 0.2, r); ctx.quadraticCurveTo(-r * 0.6, 0, -r * 0.3, -r * 0.8); ctx.fill(); ctx.stroke(); break;
    case 'pumpkin': ell(ctx, 0, 0, r * 1.15, r * 0.85); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -r * 0.85); ctx.lineTo(0, r * 0.85); ctx.moveTo(-r * 0.5, -r * 0.75); ctx.quadraticCurveTo(-r * 0.8, 0, -r * 0.5, r * 0.75); ctx.moveTo(r * 0.5, -r * 0.75); ctx.quadraticCurveTo(r * 0.8, 0, r * 0.5, r * 0.75); ctx.stroke(); ctx.fillStyle = s.leaf; rr(ctx, -2, -r * 1.15, 4, r * 0.4, 2); ctx.fill(); break;
    case 'grapes': for (const [gx, gy] of [[-0.45, -0.5], [0.45, -0.5], [0, -0.45], [-0.25, 0.1], [0.25, 0.1], [0, 0.65]]) { ell(ctx, gx * r, gy * r, r * 0.38, r * 0.38); ctx.fill(); ctx.stroke(); } break;
    case 'watermelon': ell(ctx, 0, 0, r * 1.2, r * 0.85); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(20,80,30,.6)'; ctx.lineWidth = 2; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * r * 0.5, -r * 0.8); ctx.quadraticCurveTo(k * r * 0.7, 0, k * r * 0.5, r * 0.8); ctx.stroke(); } break;
    case 'mushroom': ctx.fillStyle = '#FFF3E0'; rr(ctx, -r * 0.25, -r * 0.1, r * 0.5, r * 0.9, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ell(ctx, -r * 0.4, -r * 0.45, 2.5, 2.5); ctx.fill(); ell(ctx, r * 0.35, -r * 0.55, 2, 2); ctx.fill(); break;
    case 'banana': if (muts.includes('golden') || muts.includes('rainbow')) { ctx.shadowColor = col; ctx.shadowBlur = 18; } ctx.save(); ctx.scale(r / 14, r / 14); drawBanana(ctx, 0, 0, 0.9, -0.3); ctx.restore(); break;
    case 'rose': for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ell(ctx, Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.5, r * 0.5); ctx.fill(); ctx.stroke(); } ctx.fillStyle = muts.length ? col : '#FF9EC7'; ell(ctx, 0, 0, r * 0.4, r * 0.4); ctx.fill(); ctx.stroke(); break;
    case 'coconut': ell(ctx, 0, 0, r, r * 0.95); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5A3A1A'; for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [0, 0.1]]) { ell(ctx, a * r, b * r, 2.2, 2.2); ctx.fill(); } break;
    case 'starfruit': star(ctx, 0, 0, r * 1.1, col); break;
    default: ell(ctx, 0, 0, r, r); ctx.fill(); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  if (muts.includes('frozen')) { ctx.fillStyle = 'rgba(190,235,255,.55)'; ell(ctx, 0, 0, r * 1.15, r * 1.1); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); ctx.lineTo(-Math.cos(a) * r * 0.6, -Math.sin(a) * r * 0.6); ctx.stroke(); } }
  if (muts.includes('wet')) { ctx.fillStyle = '#5BC0FF'; for (let k = 0; k < 3; k++) { const yy = ((t * 0.8 + k / 3) % 1) * r * 1.6 - r * 0.6; ell(ctx, (k - 1) * r * 0.55, yy, 2, 3); ctx.fill(); } }
  if (muts.includes('golden') || muts.includes('rainbow')) { const k = (t * 1.3) % 1; ctx.globalAlpha = 1 - k; star(ctx, r * 0.9, -r * 0.9 - k * 6, 3.5, '#fff', null); ctx.globalAlpha = 1; }
  ctx.restore();
}
