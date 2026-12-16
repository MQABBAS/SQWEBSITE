// 🌦️ Drawing the weather (view only): rain streaks and splashes, puddles that shine and ripple
// (and stay wet for a while after the rain), drifting fog banks, and summer heat haze. The
// strength fades in and out so the sky never snaps from one kind to another.
import { weatherAt } from './Weather.js';

const rnd = (a, b) => a + Math.random() * (b - a);
function cellHash(x, y) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

export class WeatherFx {
  constructor(mapId, city) {
    this.mapId = mapId; this.city = city;
    this.kind = 'clear'; this.amt = { rain: 0, fog: 0, heat: 0 }; this.wet = 0;
    this.drops = []; this.splash = []; this.fogs = []; this.force = null; this.checkT = 0;
  }
  // force a kind (tests, photo mode previews); null = follow the clock
  set(kind) { this.force = kind; this.checkT = 0; }
  get rain() { return this.amt.rain; }
  get fog() { return this.amt.fog; }
  get heat() { return this.amt.heat; }

  update(dt, w, h, level) {
    if ((this.checkT -= dt) <= 0) { this.checkT = 5; this.kind = this.force || weatherAt(this.mapId, Date.now(), { city: this.city }).kind; }
    for (const k of ['rain', 'fog', 'heat']) {
      const want = this.kind === k ? 1 : 0;
      this.amt[k] += Math.sign(want - this.amt[k]) * Math.min(Math.abs(want - this.amt[k]), dt / 4);
    }
    this.wet = Math.max(this.amt.rain, this.wet - dt / 90);          // puddles dry slowly
    if (level === 'low') { this.drops.length = 0; this.splash.length = 0; return; }
    // rain: streaks in screen space
    const n = Math.round(this.amt.rain * (level === 'max' ? 320 : 170));
    while (this.drops.length < n) this.drops.push({ x: rnd(-60, w + 60), y: rnd(-h, h), l: rnd(14, 26), v: rnd(700, 980) });
    if (this.drops.length > n) this.drops.length = n;
    for (const d of this.drops) {
      d.y += d.v * dt; d.x -= d.v * 0.18 * dt;
      if (d.y > h + 20 || Math.random() < 0.012) {
        if (d.y > 40 && this.splash.length < 70) this.splash.push({ x: d.x, y: Math.min(d.y, h - 4), t: 0 });
        d.y = rnd(-80, -10); d.x = rnd(-20, w + 120);
      }
    }
    for (let i = this.splash.length - 1; i >= 0; i--) if ((this.splash[i].t += dt) > 0.32) this.splash.splice(i, 1);
    // fog banks: big soft blobs drifting slowly
    if (this.amt.fog > 0.01 && this.fogs.length < 10) for (let i = 0; i < 10; i++) this.fogs.push({ x: rnd(0, w), y: rnd(0, h), r: rnd(160, 280), v: rnd(8, 22) });
    for (const f of this.fogs) { f.x += f.v * dt; if (f.x - f.r > w) { f.x = -f.r; f.y = rnd(0, h); } }
  }

  // on the ground (world space, inside the camera transform), under everything that stands up
  drawGround(ctx, vx0, vy0, w, h, t, level) {
    if (this.wet < 0.05 || level === 'low') return;
    const S = 230, a = Math.min(1, this.wet * 1.4);
    for (let cy = Math.floor(vy0 / S); cy <= Math.floor((vy0 + h) / S); cy++) for (let cx = Math.floor(vx0 / S); cx <= Math.floor((vx0 + w) / S); cx++) {
      const r = cellHash(cx, cy); if (r > 0.3) continue;
      const x = cx * S + cellHash(cx + 7, cy) * S, y = cy * S + cellHash(cx, cy + 9) * S, rw = 26 + r * 90, rh = rw * 0.32;
      ctx.fillStyle = `rgba(110,140,185,${0.38 * a})`; ctx.beginPath(); ctx.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(235,245,255,${0.45 * a})`; ctx.lineWidth = 2;               // the sky shining in it
      ctx.beginPath(); ctx.ellipse(x - rw * 0.2, y - rh * 0.25, rw * 0.45, rh * 0.3, 0, Math.PI * 1.1, Math.PI * 1.8); ctx.stroke();
      if (this.amt.rain > 0.2) {                                                          // raindrop ripples
        const k = (t * 1.3 + r * 9) % 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - k) * this.amt.rain})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(x + (r - 0.15) * rw, y, 4 + k * rw * 0.4, (4 + k * rw * 0.4) * 0.35, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  // over the whole screen (after the world, before the light pass)
  drawScreen(ctx, w, h, t, level) {
    const { rain, fog, heat } = this.amt;
    if (rain > 0.01) {
      ctx.fillStyle = `rgba(40,60,95,${0.2 * rain})`; ctx.fillRect(0, 0, w, h);
      if (level !== 'low') {
        ctx.strokeStyle = `rgba(210,225,255,${0.55 * rain})`; ctx.lineWidth = 1.4; ctx.beginPath();
        for (const d of this.drops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.l * 0.18, d.y - d.l); }
        ctx.stroke();
        ctx.strokeStyle = `rgba(230,240,255,${0.6 * rain})`; ctx.lineWidth = 1;
        for (const s of this.splash) { const k = s.t / 0.32; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(s.x, s.y, 3 + k * 9, 1 + k * 3, 0, 0, Math.PI * 2); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
    }
    if (fog > 0.01) {
      ctx.fillStyle = `rgba(228,234,240,${0.3 * fog})`; ctx.fillRect(0, 0, w, h);
      if (level !== 'low') for (const f of this.fogs) {               // wide, flat drifting banks
        ctx.save(); ctx.translate(f.x, f.y); ctx.scale(2.2, 0.6);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, f.r);
        g.addColorStop(0, `rgba(240,244,248,${0.2 * fog})`); g.addColorStop(0.6, `rgba(240,244,248,${0.09 * fog})`); g.addColorStop(1, 'rgba(240,244,248,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, f.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    if (heat > 0.01) {
      const g = ctx.createRadialGradient(w * 0.85, -h * 0.1, 0, w * 0.85, -h * 0.1, h * 1.1);
      g.addColorStop(0, `rgba(255,236,170,${0.45 * heat})`); g.addColorStop(1, `rgba(255,190,100,${0.14 * heat})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      if (level !== 'low') {                                                               // heat haze over the roads
        ctx.strokeStyle = `rgba(255,250,235,${0.18 * heat})`; ctx.lineWidth = 2.5;
        for (let i = 0; i < 7; i++) {
          const y = h * (0.45 + i * 0.075), ph = t * 2.2 + i;
          ctx.beginPath(); for (let x = 0; x <= w; x += 24) { const yy = y + Math.sin(x * 0.03 + ph) * 3; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke();
        }
      }
    }
  }
}

// a little umbrella over someone's head when it rains (x, y = their feet)
export function drawUmbrella(ctx, x, y, color = '#E84A5F', top = 82) {
  ctx.save(); ctx.translate(x + 6, y - top);
  ctx.strokeStyle = '#4A3B2A'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 36); ctx.stroke();
  ctx.fillStyle = color; ctx.strokeStyle = '#4A3B2A'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-30, 4);
  ctx.quadraticCurveTo(-28, -22, 0, -24); ctx.quadraticCurveTo(28, -22, 30, 4);
  for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(30 - 12 * i - 6, -3, 30 - 12 * (i + 1), 4);   // scalloped edge
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-10, -12, 8, 4, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
