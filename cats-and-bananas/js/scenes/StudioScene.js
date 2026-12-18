// 🎨 Character Studio: make anyone. Pick a kind (cat, chicken, dog, bunny, panda, fox, parrot or
// a person), colours, a look and a voice. A profile has a crew of up to 4: swap who you play.
import { Scene } from '../core/Scene.js';
import { Save, MAX_CREW } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Voice, VOICE_FLAVOURS, DEFAULT_VOICE } from '../core/Voice.js';
import { drawMenuBackground } from '../core/Renderer.js';
import { drawCharacter, heroIcon } from '../entities/Character.js';
import { KINDS, kindOf } from '../entities/rigs/index.js';
import { SKINS, HAIRS, HEADWEAR, OUTFITS } from '../entities/rigs/person.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { Nav } from '../hub/nav.js';
import { SHOP_LOCKS } from '../core/Open.js';
import { Economy } from '../systems/EconomySystem.js';
import { needCoins } from '../ui/AdOffers.js';

// 🪙 some kinds cost coins. Your very first character can be any kind, and kinds already in your
// crew stay yours.
export function kindOwned(type) {
  const k = kindOf(type), s = Save.data;
  return !SHOP_LOCKS || !k.price || !s?.hero || (s.kindsOwned || []).includes(type) || (s.crew || []).some(h => h.type === type);
}

const PALETTE = ['#F4A340', '#B5651D', '#2E2A33', '#FFFFFF', '#A7B3C2', '#FFE066', '#FF8A3D', '#C98B4F', '#7A4E2D', '#F4E9DD', '#FFB3C7', '#FF6B6B', '#FF8FB1', '#B79CFF', '#6B5BD6', '#5BC0FF', '#2B5FAF', '#3FBF6B', '#7FD17A', '#3B2F2F'];
const NAMES = ['Mango', 'Biscuit', 'Luna', 'Pickle', 'Mochi', 'Sunny', 'Nugget', 'Pip', 'Zara', 'Omar', 'Coco', 'Kiki', 'Bao', 'Rosie', 'Ali', 'Nova', 'Ziggy', 'Momo'];
const COLOR_LABELS = { person: ['Top', 'Hair', 'Trousers'], parrot: ['Body', 'Wings', 'Beak'], fox: ['Fur', 'Chest & tail tip', 'Paws'], panda: ['Fur', 'Patches', 'Extra'], chicken: ['Body', 'Extra', 'Extra'] };
const VOICE_ICON = { squeaky: '🐭', bubbly: '🫧', soft: '🌸', deep: '🐻' };

export function newHero(type) {
  const k = kindOf(type);
  return { type, pattern: 'plain', colors: { ...k.colors }, look: k.look ? { ...k.look } : undefined, voice: { ...DEFAULT_VOICE, pitch: type === 'person' ? 1.2 : 1 }, name: '' };
}

export class StudioScene extends Scene {
  async enter() {
    UI.hud(false);
    Audio.music('doodle');
    const s = Save.data;
    // edit an existing crew member, or make a new one
    this.slot = this.data.slot ?? (this.data.new ? s.crew.length : s.activeCrew);
    const base = s.crew[this.slot];
    this.hero = base ? structuredClone(base) : newHero(this.data.kind || 'dog');
    this.hero.voice ||= { ...DEFAULT_VOICE };
    this.render();
  }

  back() {
    Audio.sfx('boop');
    const f = this.data.from;
    if (f === 'interior') { this.game.go('interior', { room: 'home', x: 960 }); return; }
    if (f === 'select') { this.game.go('select'); return; }
    if (f === 'town') { this.game.go('town', { quiet: true, map: Nav.map || 'banana' }); return; }
    Nav.origin = 'hub'; this.game.go('hub');
  }

  render() {
    const s = Save.data, h = this.hero, k = kindOf(h.type), L = h.look || {};
    const labels = COLOR_LABELS[h.type] || ['Main', 'Second', 'Third'];
    const swatches = (key, i) => `<div class="st-row"><span class="st-lab">${labels[i]}</span><div class="st-sw">${PALETTE.map(c => `<button class="sw ${h.colors[key] === c ? 'on' : ''}" style="--c:${c}" data-col="${key}" data-v="${c}" aria-label="${labels[i]} colour ${c}"></button>`).join('')}</div></div>`;
    const chips = (key, list, cur, fmt = v => v) => `<div class="st-chips">${list.map(v => `<button class="chip ${cur === v ? 'on' : ''}" data-${key}="${v}">${fmt(v)}</button>`).join('')}</div>`;
    const crew = s.crew.map((c, i) => `<button class="crew-chip ${i === this.slot ? 'on' : ''} ${i === s.activeCrew ? 'me' : ''}" data-slot="${i}" aria-label="Crew member ${esc(c.name || 'no name')}">${heroIcon(c)}<span>${esc(c.name || '…')}</span></button>`).join('')
      + (s.crew.length < MAX_CREW && this.slot < s.crew.length ? '<button class="crew-chip add" data-slot="new" aria-label="Make a new crew member">＋<span>New</span></button>' : '')
      + (this.slot >= s.crew.length ? `<button class="crew-chip on add">${heroIcon(h)}<span>New</span></button>` : '');
    const node = el(`<div class="screen studio"><div class="panel st-panel">
      <div class="st-head"><button class="btn small ghost" data-a="back">⬅ Back</button><h2>🎨 Character Studio</h2></div>
      <div class="st-crew">${crew}</div>
      <h3>Who are you?</h3>
      <div class="st-kinds">${KINDS.map(o => `<button class="kind ${o.type === h.type ? 'on' : ''} ${kindOwned(o.type) ? '' : 'locked'}" data-kind="${o.type}"><span>${o.icon}</span>${o.name}${kindOwned(o.type) ? '' : `<em>🪙 ${o.price}</em>`}</button>`).join('')}</div>
      ${h.type === 'person' ? `
        <h3>Look</h3>
        <div class="st-row"><span class="st-lab">Skin</span><div class="st-sw">${SKINS.map(c => `<button class="sw ${L.skin === c ? 'on' : ''}" style="--c:${c}" data-skin="${c}" aria-label="Skin tone"></button>`).join('')}</div></div>
        <div class="st-row"><span class="st-lab">Hair</span>${chips('hair', HAIRS, L.hair)}</div>
        <div class="st-row"><span class="st-lab">Head</span>${chips('head', HEADWEAR, L.headwear || 'none', v => ({ none: 'none', hijab: '🧕 hijab', turban: '👳 turban', cap: '🧢 cap', topi: '🧢 topi' }[v]))}</div>
        ${L.headwear && L.headwear !== 'none' ? `<div class="st-row"><span class="st-lab">${L.headwear} colour</span><div class="st-sw">${PALETTE.map(c => `<button class="sw ${L.hijabColor === c ? 'on' : ''}" style="--c:${c}" data-hcol="${c}" aria-label="Headwear colour"></button>`).join('')}</div></div>` : ''}
        <div class="st-row"><span class="st-lab">Outfit</span>${chips('outfit', OUTFITS, L.outfit || 'tee', v => ({ tee: '👕 top', kameez: '👘 shalwar kameez' }[v]))}</div>
        <div class="st-row"><span class="st-lab">Scarf</span><div class="st-sw"><button class="sw ${!L.dupatta ? 'on' : ''}" style="--c:#fff" data-dup="" aria-label="No scarf">✕</button>${PALETTE.slice(9).map(c => `<button class="sw ${L.dupatta === c ? 'on' : ''}" style="--c:${c}" data-dup="${c}" aria-label="Dupatta scarf colour"></button>`).join('')}</div></div>
        <div class="st-row"><span class="st-lab">Size</span>${chips('size', ['kid', 'teen', 'grown'], L.size || 'kid')}</div>
        <div class="st-row"><span class="st-lab">Extras</span><div class="st-chips"><button class="chip ${L.glasses ? 'on' : ''}" data-tog="glasses">👓 glasses</button><button class="chip ${L.wheelchair ? 'on' : ''}" data-tog="wheelchair">🦽 wheelchair</button></div></div>`
        : h.type !== 'chicken' && h.type !== 'parrot' ? `<div class="st-row"><span class="st-lab">Pattern</span>${chips('pat', ['plain', 'tabby', 'calico'], h.pattern || 'plain')}</div>` : ''}
      <h3>Colours</h3>
      ${h.type === 'chicken' ? '<p class="st-note">The Chicken Banana is always banana yellow! 🍌</p>' : ['main', 'second', 'third'].map(swatches).join('')}
      <h3>Voice</h3>
      <div class="st-row"><span class="st-lab">Sound</span>${chips('flav', VOICE_FLAVOURS, h.voice.flavour, v => `${VOICE_ICON[v]} ${v}`)}</div>
      <div class="st-row"><span class="st-lab">High / low</span><input type="range" min="0.6" max="1.7" step="0.05" value="${h.voice.pitch}" data-vk="pitch" aria-label="Voice pitch"></div>
      <div class="st-row"><span class="st-lab">Slow / fast</span><input type="range" min="0.7" max="1.5" step="0.05" value="${h.voice.speed}" data-vk="speed" aria-label="Voice speed"></div>
      <button class="btn small" data-a="hear">▶ Hear me say hello</button>
      <h3>Name</h3>
      <div class="row"><input class="name-input" maxlength="14" value="${esc(h.name || '')}" placeholder="Type a name…" autocomplete="off"><button class="btn small ghost" data-a="rand">🎲</button></div>
      <div class="spacer"></div>
      <div class="row"><button class="btn big green" data-a="save">${kindOwned(this.hero.type) ? `✅ ${this.slot >= s.crew.length ? 'Add to my crew' : 'Save'}` : `🔓 Unlock for 🪙 ${kindOf(this.hero.type).price} & save`}</button>${this.slot < s.crew.length && this.slot !== s.activeCrew ? '<button class="btn" data-a="play">▶ Play as them</button>' : ''}</div>
    </div></div>`);
    const name = node.querySelector('.name-input');
    name.addEventListener('input', () => { this.hero.name = name.value.slice(0, 14); });
    node.addEventListener('input', e => { const vk = e.target.dataset?.vk; if (vk) this.hero.voice[vk] = +e.target.value; });
    node.addEventListener('change', e => { if (e.target.dataset?.vk) this.hear(); });
    node.addEventListener('click', e => this.click(e));
    UI.show(node);
    this.node = node;
  }

  hear() { Audio.unlock(); Voice.say(`Hello! I am ${this.hero.name || 'new here'}! Nice to meet you!`, this.hero.voice); }

  click(e) {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset, h = this.hero;
    let redraw = true;
    if (d.a === 'back') return this.back();
    if (d.a === 'hear') { this.hear(); return; }
    if (d.a === 'rand') { h.name = NAMES[Math.floor(Math.random() * NAMES.length)]; Audio.sfx('pop'); }
    else if (d.a === 'save') return this.save();
    else if (d.a === 'play') { Save.setCrew(this.slot); Audio.sfx('chime'); toast(`${heroIcon(Save.data.hero)} Now playing as ${Save.data.hero.name}!`, 'good'); }
    else if (d.slot != null) {
      if (d.slot === 'new') { this.slot = Save.data.crew.length; this.hero = newHero('dog'); }
      else { this.slot = +d.slot; this.hero = structuredClone(Save.data.crew[this.slot]); this.hero.voice ||= { ...DEFAULT_VOICE }; }
      Audio.sfx('boop');
    } else if (d.kind) {
      const keep = { name: h.name, voice: h.voice };
      this.hero = { ...newHero(d.kind), ...keep };
      Audio.sfx(kindOf(d.kind).sound || 'pop');
      if (!kindOwned(d.kind)) toast(`👀 Try on the ${kindOf(d.kind).name}! It costs 🪙 ${kindOf(d.kind).price} to save.`);
    } else if (d.col) { h.colors[d.col] = d.v; Audio.sfx('pop'); }
    else if (d.skin) { h.look.skin = d.skin; Audio.sfx('pop'); }
    else if (d.hcol) { h.look.hijabColor = d.hcol; Audio.sfx('pop'); }
    else if (d.hair) { h.look.hair = d.hair; Audio.sfx('pop'); }
    else if (d.head) { h.look.headwear = d.head; Audio.sfx('pop'); }
    else if (d.outfit) { h.look.outfit = d.outfit; Audio.sfx('pop'); }
    else if (d.dup != null) { h.look.dupatta = d.dup || null; Audio.sfx('pop'); }
    else if (d.size) { h.look.size = d.size; Audio.sfx('pop'); }
    else if (d.tog) { h.look[d.tog] = !h.look[d.tog]; Audio.sfx('pop'); }
    else if (d.pat) { h.pattern = d.pat; Audio.sfx('pop'); }
    else if (d.flav) { h.voice.flavour = d.flav; this.hear(); }
    else redraw = false;
    if (redraw) { const sc = this.node.querySelector('.st-panel').scrollTop; this.render(); this.node.querySelector('.st-panel').scrollTop = sc; }
  }

  save() {
    const s = Save.data, h = this.hero;
    // 🪙 a kind you haven't unlocked yet: buy it first (you can try it on for free)
    if (!kindOwned(h.type)) {
      const k = kindOf(h.type);
      if (!Economy.spend(k.price)) { Audio.sfx('oops'); if (!needCoins(k.price - s.coins, `the ${k.name}`)) toast(`🪙 The ${k.name} costs ${k.price} coins. Play any game to earn more!`); return; }
      (s.kindsOwned ||= []).push(h.type); Save.write();
      toast(`🎉 You unlocked the ${k.icon} ${k.name}!`, 'gold');
    }
    h.name = (h.name || '').trim().replace(/\s+/g, ' ').slice(0, 14) || NAMES[Math.floor(Math.random() * NAMES.length)];
    if (h.look === undefined) delete h.look;
    Audio.sfx('fanfare');
    const isNew = this.slot >= s.crew.length;
    if (isNew) {
      if (!s.hero) { s.crew = [h]; s.activeCrew = 0; s.hero = h; Save.write(); }
      else if (!Save.addCrew(h)) { toast('👫 Your crew is full (4). Edit someone instead!'); return; }
    } else {
      s.crew[this.slot] = h;
      if (this.slot === s.activeCrew) s.hero = h;
      Save.write();
    }
    toast(`${heroIcon(h)} ${h.name} ${isNew ? 'joined your crew!' : 'is saved!'}`, 'gold');
    // a brand-new player goes on to the welcome tour
    if (this.data.from === 'select') { this.game.go('town', { first: true }); return; }
    this.back();
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    drawMenuBackground(ctx, w, h, this.t, { sky: ['#FFE3F1', '#FFF6E5'] });
    const wide = w > h * 1.2, x = wide ? w * 0.2 : w * 0.5, y = wide ? h * 0.82 : h * 0.3;
    const sc = wide ? 2.4 : 1.4;
    drawCharacter(ctx, this.hero, { x, y, scale: sc, t: this.t, anim: Math.sin(this.t * 0.8) > 0.6 ? 'walk' : 'idle', cos: this.slot === Save.data.activeCrew ? Save.data.cosmetics.equipped : {} });
  }
}
