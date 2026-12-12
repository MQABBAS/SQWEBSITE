import { Save } from '../core/Save.js';
import { Powers } from '../systems/PowerSystem.js';

// Keeps the HTML HUD in sync with the game. Only touches the DOM when values change.
export class HUD {
  constructor() {
    this.root = document.getElementById('hud');
    this.task = document.getElementById('task-banner');
    this.taskText = this.task.querySelector('.text');
    this.hunger = this.root.querySelector('.bar.hunger');
    this.thirst = this.root.querySelector('.bar.thirst');
    this.coinsEl = document.querySelector('#coins span');
    this.inv = document.getElementById('inventory');
    this.eatBtn = document.getElementById('btn-eat');
    this.drinkBtn = document.getElementById('btn-drink');
    this.powerBtn = document.getElementById('btn-power');
    this.tip = document.getElementById('sprint-tip');
    this.exploreBtn = document.getElementById('btn-explore');
    this.uniBtn = document.getElementById('unicorn-tab');
    this.cache = {};
  }

  show(v) { this.root.classList.toggle('hidden', !v); }

  setTask(text, { pop = false } = {}) {
    if (this.cache.task === text && !pop) return;
    this.cache.task = text;
    this.taskText.textContent = text;
    this.task.classList.remove('done');
    if (pop) { this.task.classList.remove('pop'); void this.task.offsetWidth; this.task.classList.add('pop'); }
  }

  taskDone() {
    this.task.classList.add('done');
    this.taskText.textContent = '✅ ' + this.taskText.textContent;
    this.cache.task = null;
  }

  setNeeds(h, t) {
    const hk = Math.round(h), tk = Math.round(t);
    if (this.cache.h !== hk) {
      this.cache.h = hk;
      this.hunger.querySelector('.fill').style.width = hk + '%';
      this.hunger.classList.toggle('low', hk <= 25);
    }
    if (this.cache.t !== tk) {
      this.cache.t = tk;
      this.thirst.querySelector('.fill').style.width = tk + '%';
      this.thirst.classList.toggle('low', tk <= 25);
    }
  }

  setCoins(n) {
    if (this.cache.coins === n) return;
    const bump = this.cache.coins !== undefined;
    this.cache.coins = n;
    this.coinsEl.textContent = n;
    if (bump) { const p = this.coinsEl.parentElement; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
  }

  setInventory() {
    const inv = Save.data.inventory;
    const key = `${inv.banana}|${inv.onion}|${inv.water}`;
    if (this.cache.inv === key) return;
    this.cache.inv = key;
    const parts = [];
    if (inv.onion) parts.push(`<div class="inv">🧅 ${inv.onion}</div>`);
    if (inv.banana) parts.push(`<div class="inv">🍌 ${inv.banana}</div>`);
    if (inv.water) parts.push(`<div class="inv">🧃 ${inv.water}</div>`);
    this.inv.innerHTML = parts.join('');
  }

  setReady(canEat, canDrink) {
    if (this.cache.eat !== canEat) { this.cache.eat = canEat; this.eatBtn.classList.toggle('ready', canEat); }
    if (this.cache.drink !== canDrink) { this.cache.drink = canDrink; this.drinkBtn.classList.toggle('ready', canDrink); }
    const p = Powers.anyUnlocked();
    if (this.cache.power !== p) { this.cache.power = p; this.powerBtn.classList.toggle('hidden', !p); }
  }

  showExplore(v) { if (this.cache.explore !== v) { this.cache.explore = v; this.exploreBtn.classList.toggle('hidden', !v); } }

  // 🦄 shown once you have a unicorn friend; glows when one is waiting to meet you
  setUnicorn(show, glow) {
    if (this.cache.uni !== show) { this.cache.uni = show; this.uniBtn.classList.toggle('hidden', !show); }
    if (this.cache.uniGlow !== glow) { this.cache.uniGlow = glow; this.uniBtn.classList.toggle('glow', glow); }
  }

  showSprintTip(v) { this.tip.classList.toggle('hidden', !v); }
}
