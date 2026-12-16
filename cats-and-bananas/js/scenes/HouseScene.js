import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Input } from '../core/Input.js';
import { OUTLINE as OUT, ell } from '../core/Renderer.js';
import { furniture } from '../core/Assets.js';
import { drawCharacter } from '../entities/Character.js';
import { drawPet } from '../entities/Critters.js';
import { Pets } from '../systems/PetSystem.js';
import { BUDDY } from '../games/story/LevelScene.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { openShop } from '../ui/Shop.js';

// Your own little house in Banana Haven. Tap a sparkly spot to place furniture you bought.
// Slots as fractions of the room: x, y (floor line or wall), size.
const SLOTS = [
  { x: 0.16, y: 0.36, s: 64, wall: true }, { x: 0.5, y: 0.3, s: 64, wall: true }, { x: 0.84, y: 0.36, s: 64, wall: true },
  { x: 0.12, y: 0.8, s: 92 }, { x: 0.38, y: 0.84, s: 92 }, { x: 0.88, y: 0.8, s: 92 },
];

export class HouseScene extends Scene {
  async enter() {
    UI.hud(false);
    Audio.music('haven');
    const s = Save.data;
    if (!s.hero) { this.game.go('title'); return; }
    this.pets = s.pets.owned.map((id, i) => ({ id, x: 0.2 + i * 0.12, dir: i % 2 ? 1 : -1, love: 0, wait: Math.random() * 2 }));
    this.pick = null;
    const node = el(`<div class="screen house-ui" style="padding:0;pointer-events:none">
      <div class="map-top" style="pointer-events:auto"><button class="btn small" data-a="map">${this.data?.from === 'hub' ? '⬅ Island' : '⬅ Map'}</button><span class="pill">🏠 ${esc(s.hero.name)}'s house</span><span class="grow"></span><button class="btn small" data-a="shop">🛒 Shop</button></div>
      <div class="map-hint">Tap a ✨ spot to decorate · tap a pet to pat it</div></div>`);
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      Audio.sfx('boop');
      if (a === 'map') this.game.go(this.data?.from === 'hub' ? 'hub' : 'map');
      if (a === 'shop') openShop(() => this.game.go('house', this.data));
    });
    UI.show(node);
  }

  room() {
    const { w, h } = this.game.view;
    const rw = Math.min(w - 40, 900), rx = (w - rw) / 2, ry = 70, rh = h - ry - 20;
    return { rx, ry, rw, rh, floor: ry + rh * 0.62 };
  }
  slotPos(i) {
    const R = this.room(), S = SLOTS[i];
    return { x: R.rx + S.x * R.rw, y: R.ry + S.y * R.rh, s: S.s };
  }

  choose(i) {
    const s = Save.data;
    const owned = [...new Set(s.house.owned)];
    const used = s.house.slots;
    Audio.sfx('pop');
    const opts = owned.filter(id => !used.includes(id) || used[i] === id);
    const node = el(`<div class="screen overlay"><div class="panel has-close center" style="width:min(560px,94vw)"><button class="close-x" aria-label="Close">✕</button><h2>✨ Decorate</h2>
      ${owned.length ? '' : '<p>You have no furniture yet! Buy some in the 🛒 Shop.</p>'}
      <div class="fur-grid">${opts.map(id => { const f = furniture(id); return f ? `<button class="petcard ${used[i] === id ? 'on' : ''}" data-f="${id}"><span class="ico">${f.icon}</span><b>${esc(f.name)}</b></button>` : ''; }).join('')}
      ${used[i] ? '<button class="petcard" data-f=""><span class="ico">🧹</span><b>Clear spot</b></button>' : ''}</div></div></div>`);
    node.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.f !== undefined) { s.house.slots[i] = b.dataset.f || null; Save.write(); Audio.sfx(b.dataset.f ? 'chime' : 'boop'); }
      UI.close(node);
    });
    UI.overlay(node);
  }

  update(dt) {
    super.update(dt);
    const R = this.room();
    for (const tap of Input.taps.splice(0)) {
      const pet = this.pets.find(p => Math.abs(R.rx + p.x * R.rw - tap.x) < 40 && Math.abs(R.floor + (R.rh * 0.3) - 30 - tap.y) < 60);
      if (pet) { Pets.pat(pet.id); pet.love = 1; continue; }
      for (let i = 0; i < SLOTS.length; i++) {
        const p = this.slotPos(i);
        if (Math.abs(tap.x - p.x) < p.s * 0.7 && Math.abs(tap.y - (p.y - p.s * 0.4)) < p.s * 0.7) { this.choose(i); break; }
      }
    }
    for (const p of this.pets) {
      p.love = Math.max(0, p.love - dt);
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.x += p.dir * dt * 0.06;
      if (p.x < 0.06 || p.x > 0.94 || Math.random() < dt * 0.2) { p.dir *= -1; p.x = Math.min(0.94, Math.max(0.06, p.x)); p.wait = 1 + Math.random() * 2; }
    }
  }

  draw(ctx) {
    const { w, h } = this.game.view, t = this.t, s = Save.data;
    ctx.fillStyle = '#FFE3A3'; ctx.fillRect(0, 0, w, h);
    const R = this.room();
    // wall + stripes
    ctx.fillStyle = '#FFF1D6'; ctx.fillRect(R.rx, R.ry, R.rw, R.floor - R.ry);
    ctx.fillStyle = 'rgba(255,179,199,.35)';
    for (let x = R.rx; x < R.rx + R.rw; x += 48) ctx.fillRect(x, R.ry, 22, R.floor - R.ry);
    // window
    const wx = R.rx + R.rw * 0.68, wy = R.ry + 28;
    ctx.fillStyle = '#9ED8FF'; ctx.strokeStyle = OUT; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(wx, wy, 110, 80, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF3A6'; ell(ctx, wx + 80, wy + 24, 12, 12); ctx.fill();
    ctx.beginPath(); ctx.moveTo(wx + 55, wy); ctx.lineTo(wx + 55, wy + 80); ctx.moveTo(wx, wy + 40); ctx.lineTo(wx + 110, wy + 40); ctx.stroke();
    // floor
    ctx.fillStyle = '#D9A06B'; ctx.fillRect(R.rx, R.floor, R.rw, R.ry + R.rh - R.floor);
    ctx.strokeStyle = 'rgba(90,70,54,.25)'; ctx.lineWidth = 2;
    for (let y = R.floor + 24; y < R.ry + R.rh; y += 24) { ctx.beginPath(); ctx.moveTo(R.rx, y); ctx.lineTo(R.rx + R.rw, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,107,139,.35)'; ell(ctx, R.rx + R.rw / 2, R.floor + (R.ry + R.rh - R.floor) / 2, R.rw * 0.22, 26); ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.strokeRect(R.rx, R.ry, R.rw, R.rh);

    // furniture slots
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    SLOTS.forEach((S, i) => {
      const p = this.slotPos(i), id = s.house.slots[i], f = id && furniture(id);
      if (f) {
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ell(ctx, p.x, p.y + 4, p.s * 0.45, 8); if (!S.wall) ctx.fill();
        ctx.font = `${p.s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        ctx.fillText(f.icon, p.x, p.y + Math.sin(t * 2 + i) * (id === 'balloons' ? 4 : 0));
      } else {
        ctx.globalAlpha = 0.5 + Math.sin(t * 3 + i) * 0.3;
        ctx.strokeStyle = '#FFB3C7'; ctx.setLineDash([6, 6]); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(p.x - p.s * 0.45, p.y - p.s * 0.85, p.s * 0.9, p.s * 0.9, 14); ctx.stroke(); ctx.setLineDash([]);
        ctx.font = '28px sans-serif'; ctx.fillText('✨', p.x, p.y - p.s * 0.3);
        ctx.globalAlpha = 1;
      }
    });

    // hero, buddy and pets
    const fy = R.floor + (R.ry + R.rh - R.floor) * 0.55;
    const sc = Math.min(0.9, R.rh / 520);
    drawCharacter(ctx, s.hero, { x: R.rx + R.rw * 0.58, y: fy, scale: sc, t, anim: 'idle', facing: -1, cos: s.cosmetics.equipped });
    if (s.levelsDone.includes(2)) {
      const b = BUDDY[s.hero.type] || BUDDY.cat;
      drawCharacter(ctx, b.hero, { x: R.rx + R.rw * 0.68, y: fy, scale: sc * 0.95, t: t + 1, anim: 'idle', facing: -1, cos: b.cos });
    }
    for (const p of this.pets) {
      const fly = ['bug', 'owl', 'butterfly'].includes(p.id);
      const x = R.rx + p.x * R.rw, y = R.floor + R.rh * 0.3 - (fly ? 60 + Math.sin(t * 2 + p.x * 9) * 10 : 0);
      drawPet(ctx, p.id, x, Math.min(y, R.ry + R.rh - 6), t, { facing: p.dir, anim: p.wait > 0 ? 'idle' : 'walk', flying: fly, love: p.love, happy: p.love > 0 });
    }
  }
}
