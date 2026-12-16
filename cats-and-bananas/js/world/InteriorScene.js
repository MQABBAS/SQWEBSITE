// 🏠 Side-view rooms: My Home (pet corner, bedroom, games room, art studio, garden door),
// the Banana Café and the Town Hall. Walk left and right, walk up to things and use them.
import { Scene } from '../core/Scene.js';
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Input } from '../core/Input.js';
import { OUTLINE as OUT, ell, rr, shade, heart, banana } from '../core/Renderer.js';
import { drawCharacter } from '../entities/Character.js';
import { drawPet } from '../entities/Critters.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { openWardrobe } from '../ui/Wardrobe.js';
import { openPetDen } from '../ui/PetDen.js';
import { Dialogue } from '../systems/DialogueSystem.js';
import { Pets } from '../systems/PetSystem.js';
import { Economy } from '../systems/EconomySystem.js';
import { Platform } from '../platform/Platform.js';
import { gameById } from '../hub/GameRegistry.js';
import { World as WorldApp } from '../hub/World.js';
import { openPhone } from '../hub/Phone.js';
import { Nav } from '../hub/nav.js';
import { ROOMS } from './data/rooms.js';
import { QUESTS } from './data/banana.js';
import { Quests } from './QuestLayer.js';
import { makeJoystick } from './Joystick.js';

const SPEED = 230, NEAR = 70;

export class InteriorScene extends Scene {
  async enter() {
    const s = Save.data;
    if (!s.hero) { this.game.go('select'); return; }
    this.room = ROOMS[this.data.room] || ROOMS.home;
    this.roomId = ROOMS[this.data.room] ? this.data.room : 'home';
    Nav.origin = 'town';
    Nav.returnTo = { scene: 'interior', data: { room: this.roomId, x: 0 } };
    UI.hud(false);
    Audio.music(this.room.music || 'home');
    const start = this.data.x ?? (this.data.wake ? 640 : this.room.spots.find(p => p.id === 'exit').x + 60);
    this.p = { x: start, facing: 1, moving: false, target: null, use: null };
    this.cam = start; this.joy = 0; this.trail = []; this.love = 0;
    this.render();
    this.unq = Quests.on(() => this.renderTracker());
    this.renderTracker();
    if (this.data.wake) setTimeout(() => !this.exited && this.wakeUp(), 400);
  }
  exit() { this.unq?.(); Dialogue.cancel(); super.exit(); }

  async wakeUp() {
    const name = Save.data.hero.name || 'friend';
    if (!Save.data.pets.active) Pets.give('puppy', { quiet: true });
    await Dialogue.say([
      { who: 'narrator', text: `☀️ Good morning, ${name}! Welcome to your new home on Banana Island.` },
      { who: 'narrator', text: 'Your pet is hungry! Walk to the 🥣 bowl and feed them.' },
    ], { narrator: { name: 'Banana World', face: '🍌', voice: { pitch: 1.1, speed: 1, flavour: 'soft' } } });
  }

  render() {
    const node = el(`<div class="screen town-hud room-hud" style="padding:0">
      <div class="map-top">
        <button class="btn small" data-a="out" aria-label="Go outside">🚪 Outside</button>
        <span class="pill">${this.room.icon} ${esc(this.room.name)}</span><span class="pill room-zone"></span>
        <span class="grow"></span><span class="pill town-coins">🪙 ${Save.data.coins}</span>
        <button class="btn small phone-btn" data-a="phone" aria-label="Open your phone">📱 Phone</button>
      </div>
      <div class="town-quest hidden"></div>
      <div class="joy" aria-label="Walk stick"><div class="joy-knob"></div></div>
      <button class="act-btn hidden" data-a="use"></button>
    </div>`);
    this.hud = node;
    makeJoystick(node.querySelector('.joy'), dx => { this.joy = dx; });
    node.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'out') this.leave();
      else if (a === 'phone') openPhone(this.game, { isle: 1 });
      else if (a === 'use') this.use();
      else if (a === 'skip') { Quests.skipWelcome(); Save.data.myWorld.passport = true; toast('🛂 You got the Banana Passport!', 'gold'); }
    });
    UI.show(node);
  }
  renderTracker() {
    const box = this.hud?.querySelector('.town-quest'); if (!box) return;
    const tr = Quests.tracked();
    box.classList.toggle('hidden', !tr?.step);
    if (tr?.step) box.innerHTML = `<span class="tq-ico">${tr.quest.icon}</span><span class="tq-text"><b>${esc(tr.quest.title)}</b>${esc(tr.step.text)}</span>${tr.quest.onboarding ? '<button class="btn small ghost" data-a="skip">⏭ Skip</button>' : ''}`;
  }

  leave() { Audio.sfx('open'); Nav.returnTo = null; this.game.go('town', { at: this.roomId, quiet: true }); }
  nearSpot() { let best = null; for (const sp of this.room.spots) { const d = Math.abs(sp.x - this.p.x); if (d < NEAR && (!best || d < Math.abs(best.x - this.p.x))) best = sp; } return best; }
  use(sp = this.nearSpot()) {
    if (!sp || this.blocked) return;
    Platform.haptic('light');
    const go = (scene, data) => { Nav.returnTo = { scene: 'interior', data: { room: this.roomId, x: sp.x } }; this.game.go(scene, data); };
    switch (sp.do) {
      case 'exit': return this.leave();
      case 'feed':
        if (!Save.data.pets.active) Pets.give('puppy');
        Audio.sfx('nom'); this.love = 2;
        toast('🥣 Yum yum! Your pet is happy and full.', 'good');
        Quests.event({ type: 'interact', id: 'petbowl' });
        return;
      case 'pets': Audio.sfx('boop'); return openPetDen(() => {});
      case 'wardrobe': Audio.sfx('boop'); return openWardrobe(() => {});
      case 'studio': Audio.sfx('chime'); return go('studio', { from: 'interior' });
      case 'decorate': Audio.sfx('chime'); return go('house', { from: 'hub' });
      case 'nap': Audio.sfx('yawn'); Save.data.myWorld.town.clock = 8 * 60; Save.write(); return toast('💤 Zzz… Good morning! It’s 8 o’clock.', 'good');
      case 'game': {
        const g = gameById(sp.game); if (!g?.scene) return;
        Audio.sfx('chime'); WorldApp.played(g.id);
        return go(g.scene, { from: 'hub' });
      }
      case 'snack':
        if (!Economy.spend(5)) { Audio.sfx('oops'); return toast('🪙 You need 5 coins. Play a game to earn some!'); }
        Audio.sfx('nom'); Save.data.hearts = (Save.data.hearts || 0) + 1; Save.write(); this.refreshCoins();
        return toast('🍌 Delicious banana bread! ❤️ +1', 'good');
      case 'news': Audio.sfx('boop'); return openPhone(this.game, { app: 'news' });
      case 'sit': Audio.sfx('boop'); return toast('☕ Ahh. A cosy moment in the café.');
      case 'look': return toast('🖼️ Mayor Mango, the friendliest mayor on Banana Island.');
      case 'passport':
        if (Save.data.myWorld.passport) { Audio.sfx('chime'); return openPhone(this.game, { app: 'passport' }); }
        return toast('🛂 Finish the welcome tour to get your Banana Passport!');
      case 'board': return this.openBoard();
    }
  }
  refreshCoins() { const c = this.hud?.querySelector('.town-coins'); if (c) c.textContent = `🪙 ${Save.data.coins}`; }

  openBoard() {
    const st = Quests.state;
    const rows = Object.entries(QUESTS).map(([id, q]) => {
      const state = st.done.includes(id) ? '✅ Done' : id in st.active ? `▶ ${esc(q.steps[st.active[id]].text)}` : id === 'wrench' ? '💬 Ask Rusty at Hill Road Garage' : '';
      return `<li><b>${q.icon} ${esc(q.title)}</b><br><small>${state}</small></li>`;
    }).join('');
    const node = el(`<div class="screen overlay"><div class="panel has-close" style="max-width:460px"><button class="close-x" aria-label="Close">✕</button><h2>📋 Help board</h2><ul class="board-list">${rows}</ul><p><small>More people in town need help soon!</small></p></div></div>`);
    node.querySelector('.close-x').onclick = () => UI.close(node);
    UI.overlay(node);
  }

  update(dt) {
    super.update(dt);
    if (!this.p) return;
    this.blocked = !!document.querySelector('#screens .overlay:not(.closing)') || Dialogue.active;
    const d = Input.dir, p = this.p;
    let dir = this.blocked ? 0 : (d.right ? 1 : 0) - (d.left ? 1 : 0) + this.joy;
    if (!this.blocked) {
      if (Input.consume('jump') || Input.consume('eat')) this.use();
      for (const tp of Input.taps) {
        const x = this.cam - this.game.view.w / 2 + tp.x;
        const sp = this.room.spots.find(o => Math.abs(o.x - x) < 60);
        p.target = sp ? sp.x : x; p.use = sp || null;
      }
    }
    if (dir) { p.target = null; p.use = null; }
    else if (p.target != null) {
      const dx = p.target - p.x;
      if (Math.abs(dx) < 6) { p.target = null; if (p.use) { const u = p.use; p.use = null; this.use(u); } }
      else dir = Math.sign(dx);
    }
    dir = Math.max(-1, Math.min(1, dir));
    p.x = Math.max(40, Math.min(this.room.width - 40, p.x + dir * SPEED * dt));
    p.moving = Math.abs(dir) > 0.1; if (p.moving) p.facing = dir > 0 ? 1 : -1;
    this.love = Math.max(0, this.love - dt);
    // HUD
    const sp = this.blocked ? null : this.nearSpot(), btn = this.hud.querySelector('.act-btn'), txt = sp ? `${sp.icon} ${sp.label}` : '';
    if (btn.dataset.txt !== txt) { btn.dataset.txt = txt; btn.textContent = txt; btn.classList.toggle('hidden', !txt); }
    const z = this.room.zones.find(o => p.x >= o.x && p.x < o.x + o.w);
    const zn = this.hud.querySelector('.room-zone'); if (z && zn.textContent !== z.name) zn.textContent = z.name;
  }

  draw(ctx) {
    if (!this.p) return;
    const { w, h } = this.game.view, t = this.t, R = this.room, floorY = h * 0.8;
    this.cam += (this.p.x - this.cam) * 0.12;
    this.cam = Math.max(w / 2, Math.min(R.width - w / 2, this.cam));
    if (R.width < w) this.cam = R.width / 2;
    ctx.fillStyle = '#4A3B2A'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(Math.round(w / 2 - this.cam), 0);
    // walls per zone, with windows and a picture rail
    for (const z of R.zones) {
      ctx.fillStyle = z.wall; ctx.fillRect(z.x, 0, z.w, floorY);
      ctx.fillStyle = 'rgba(0,0,0,.04)'; for (let x = z.x + 20; x < z.x + z.w; x += 40) ctx.fillRect(x, 0, 14, floorY);
      ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(z.x, 0); ctx.lineTo(z.x, floorY); ctx.stroke();
      const wx = z.x + z.w / 2 - 60;
      ctx.fillStyle = '#9ED8FF'; rr(ctx, wx, floorY * 0.16, 120, 90, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(ctx, wx + 40 + Math.sin(t * 0.3) * 20, floorY * 0.16 + 30, 18, 8); ctx.fill();
      ctx.beginPath(); ctx.moveTo(wx + 60, floorY * 0.16); ctx.lineTo(wx + 60, floorY * 0.16 + 90); ctx.moveTo(wx, floorY * 0.16 + 45); ctx.lineTo(wx + 120, floorY * 0.16 + 45); ctx.stroke();
    }
    ctx.fillStyle = R.trim; ctx.fillRect(0, floorY - 14, R.width, 14);
    // floor
    ctx.fillStyle = R.floor; ctx.fillRect(0, floorY, R.width, h - floorY);
    ctx.strokeStyle = shade(R.floor, -0.2); ctx.lineWidth = 2;
    for (let y = floorY + 18; y < h; y += 18) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(R.width, y); ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(R.width, floorY); ctx.stroke();
    // things
    const near = this.nearSpot();
    const want = Quests.at('welcome:0') ? 'petbowl' : null;
    for (const sp of R.spots) {
      drawSpot(ctx, sp, floorY, t);
      if (sp === near) { ctx.globalAlpha = 0.45 + Math.sin(t * 6) * 0.25; ctx.fillStyle = '#FFE680'; ell(ctx, sp.x, floorY + 10, 46, 10); ctx.fill(); ctx.globalAlpha = 1; }
      if (sp.id === want) { ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⬇️', sp.x, floorY - 90 + Math.sin(t * 5) * 6); }
      ctx.font = '700 13px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = OUT;
      if (Math.abs(sp.x - this.p.x) < 220) ctx.fillText(sp.label, sp.x, floorY + 34);
    }
    // you and your pet
    const s = Save.data, p = this.p;
    this.trail.push(p.x); if (this.trail.length > 24) this.trail.shift();
    if (s.pets.active) {
      const px = this.trail[0] - 30 * p.facing;
      drawPet(ctx, s.pets.active, px, floorY + 26, t, { facing: p.x >= px ? 1 : -1, scale: 0.8, anim: p.moving ? 'walk' : 'idle' });
      if (this.love > 0) heart(ctx, px + Math.sin(t * 5) * 6, floorY - 20 - (2 - this.love) * 30, 8, '#FF6B8B');
    }
    drawCharacter(ctx, s.hero, { x: p.x, y: floorY + 30, scale: 1.05, t, anim: p.moving ? 'walk' : 'idle', facing: p.facing, cos: s.cosmetics.equipped });
    ctx.restore();
  }
}

// ---------- room furniture ----------
function drawSpot(ctx, sp, fy, t) {
  ctx.save(); ctx.translate(sp.x, fy); ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  const box = (x, y, w, h, c, r = 6) => { ctx.fillStyle = c; rr(ctx, x, y, w, h, r); ctx.fill(); ctx.stroke(); };
  switch (sp.art) {
    case 'door': box(-40, -150, 80, 150, '#9A6334', [30, 30, 0, 0]); ctx.fillStyle = '#FFD84D'; ell(ctx, 22, -72, 5, 5); ctx.fill(); ctx.stroke(); box(-24, -130, 48, 40, '#BFE9FF', 16); break;
    case 'bowl': ctx.fillStyle = '#FF6B6B'; ctx.beginPath(); ctx.ellipse(0, -4, 34, 16, 0, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#C98B4F'; ell(ctx, 0, -6, 28, 6); ctx.fill(); break;
    case 'petbed': ell(ctx, 0, -12, 52, 18); ctx.fillStyle = '#B79CFF'; ctx.fill(); ctx.stroke(); ell(ctx, 0, -16, 38, 10); ctx.fillStyle = '#E3D4FF'; ctx.fill(); break;
    case 'bed': box(-80, -60, 160, 50, '#5BC0FF', 10); box(-86, -96, 20, 96, '#9A6334', 4); box(-62, -78, 50, 22, '#fff', 10); box(-20, -64, 100, 30, '#FF8FB1', 10); break;
    case 'wardrobe': box(-55, -190, 110, 190, '#C98B4F', 6); ctx.beginPath(); ctx.moveTo(0, -186); ctx.lineTo(0, -4); ctx.stroke(); ctx.fillStyle = '#FFD84D'; ell(ctx, -8, -100, 4, 4); ctx.fill(); ell(ctx, 8, -100, 4, 4); ctx.fill(); break;
    case 'mirror': box(-36, -170, 72, 120, '#FFD84D', 36); ctx.fillStyle = '#DFF4FF'; rr(ctx, -28, -162, 56, 104, 28); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(-14, -150, 6, 60); box(-6, -50, 12, 50, '#C98B4F', 3); ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✨', 0, -108 + Math.sin(t * 3) * 3); break;
    case 'sofa': box(-90, -70, 180, 40, '#7FD17A', 14); box(-96, -50, 26, 50, '#5DBB63', 10); box(70, -50, 26, 50, '#5DBB63', 10); box(-76, -40, 152, 30, '#9BE36B', 8); break;
    case 'cabinet': box(-34, -170, 68, 170, sp.color, 8); box(-24, -150, 48, 44, '#1D2A44', 4); ctx.fillStyle = '#7FFFD4'; ctx.fillRect(-18 + (Math.floor(t * 4) % 5) * 7, -134, 7, 7); ctx.fillStyle = '#E25C5C'; ell(ctx, -10, -84, 6, 6); ctx.fill(); ctx.fillStyle = '#FFE06B'; ell(ctx, 10, -84, 6, 6); ctx.fill(); ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(sp.icon, 0, -40); break;
    case 'table': box(-70, -70, 140, 14, '#C98B4F', 5); box(-60, -56, 10, 56, '#9A6334', 3); box(50, -56, 10, 56, '#9A6334', 3); ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(sp.icon, 0, -78); break;
    case 'easel': ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-6, -170); ctx.moveTo(36, 0); ctx.lineTo(6, -170); ctx.stroke(); ctx.lineWidth = 3; box(-50, -160, 100, 80, '#fff', 4); ctx.font = '36px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(sp.icon, 0, -106); break;
    case 'gardendoor': box(-50, -160, 100, 160, '#7FD17A', [40, 40, 0, 0]); ctx.fillStyle = '#BFF2A6'; rr(ctx, -36, -146, 72, 70, 30); ctx.fill(); ctx.stroke(); ctx.font = '28px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🌻', 0, -100); break;
    case 'counter': box(-130, -90, 260, 90, '#FFD84D', 8); box(-140, -100, 280, 16, '#C98B4F', 4); for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(-70 + i * 70, -118); banana(ctx, 0, 0, 0.6, -0.3); ctx.restore(); } break;
    case 'tv': box(-80, -230, 160, 100, '#2B3A55', 10); ctx.fillStyle = '#5BC0FF'; rr(ctx, -70, -220, 140, 80, 6); ctx.fill(); ctx.fillStyle = '#FFE06B'; ctx.fillRect(-70, -158, 140, 18); ctx.fillStyle = OUT; ctx.font = '700 11px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🍌 BANANA NEWS', 0, -145); ctx.font = '30px sans-serif'; ctx.fillText('🎤', Math.sin(t) * 20, -176); break;
    case 'desk': box(-110, -80, 220, 80, '#9A6334', 6); box(-50, -110, 100, 30, '#fff', 4); ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🛂', 0, -116); break;
    case 'board': box(-90, -220, 180, 130, '#C98B4F', 6); for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#FFF6A6', '#FFD1E3', '#D6F0FF', '#E3FFD6'][i]; ctx.save(); ctx.translate(-50 + (i % 2) * 90, -190 + Math.floor(i / 2) * 56); ctx.rotate((i - 1.5) * 0.06); rr(ctx, -30, -18, 60, 44, 3); ctx.fill(); ctx.stroke(); ctx.restore(); } box(-6, -90, 12, 90, '#9A6334', 3); break;
    case 'portrait': box(-60, -250, 120, 140, '#FFD84D', 6); ctx.fillStyle = '#DFF4FF'; rr(ctx, -48, -238, 96, 116, 4); ctx.fill(); ctx.font = '56px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🎩', 0, -160); break;
  }
  ctx.restore();
}
