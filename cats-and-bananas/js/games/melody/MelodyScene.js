// 🎵 Meow Melody Mixer: make a tiny song with a cat, chicken, puppy and unicorn.
// Eight beats, four playful sounds. The song stays on this device; there is no chat or sharing.
import { Save } from '../../core/Save.js';
import { Audio } from '../../core/Audio.js';
import { drawMenuBackground, text, banana } from '../../core/Renderer.js';
import { UI, el, esc } from '../../ui/UIManager.js';

const STEPS = 8;
const TRACKS = [
  { name: 'Mimi the Cat', icon: '🐱', sound: 'meow', color: '#FF8FB1' },
  { name: 'Benny Banana', icon: '🍌', sound: 'bawk', color: '#FFD84D' },
  { name: 'Pip the Puppy', icon: '🐶', sound: 'bark', color: '#8EC9FF' },
  { name: 'Uni the Unicorn', icon: '🦄', sound: 'magic', color: '#B79CFF' },
];

function melodySave() {
  const games = (Save.data.games ||= {});
  return (games.meowmix ||= { song: null });
}

function blankSong() { return TRACKS.map(() => Array(STEPS).fill(false)); }

export class MelodyScene {
  constructor(game, data = {}) {
    this.game = game; this.data = data; this.t = 0;
    this.playing = false; this.step = -1; this.acc = 0;
    const saved = melodySave().song;
    this.song = Array.isArray(saved) && saved.length === TRACKS.length
      ? saved.map(row => Array.from({ length: STEPS }, (_, i) => !!row?.[i]))
      : blankSong();
  }

  enter() {
    UI.hud(false); UI.clear(); Audio.music('doodle');
    this.onKey = e => {
      if (e.target?.matches?.('input, textarea, [contenteditable="true"]')) return;
      if (e.key === 'Escape') this.back();
      if (e.code === 'Space' && !e.repeat) { e.preventDefault(); this.togglePlay(); }
    };
    addEventListener('keydown', this.onKey);
    this.render();
  }

  exit() {
    this.exited = true; this.playing = false;
    removeEventListener('keydown', this.onKey);
    this.node?.remove(); UI.clear();
  }

  back() {
    Audio.sfx('boop');
    const target = ['title', 'hub'].includes(this.data.from) ? this.data.from : 'hub';
    this.game.go(target, { isle: 1 });
  }

  render() {
    const rows = TRACKS.map((track, r) => `
      <div style="display:grid;grid-template-columns:minmax(112px,1.3fr) repeat(8,minmax(30px,1fr));gap:5px;align-items:center;margin:8px 0">
        <b style="text-align:left;color:#4A3B2A;font-size:clamp(12px,2vw,17px)">${track.icon} ${esc(track.name)}</b>
        ${this.song[r].map((on, c) => `<button type="button" data-cell="${r},${c}" data-step="${c}" aria-label="${esc(track.name)}, beat ${c + 1}, ${on ? 'on' : 'off'}" aria-pressed="${on}" style="height:clamp(34px,7vh,52px);border:3px solid #4A3B2A;border-radius:12px;background:${on ? track.color : '#FFF9EA'};box-shadow:0 3px 0 #D6C9AA;font-size:20px;cursor:pointer">${on ? track.icon : '·'}</button>`).join('')}
      </div>`).join('');

    this.node = el(`<div class="screen overlay"><section class="panel center" style="width:min(760px,96vw);max-height:92vh;overflow:auto;padding:clamp(14px,3vw,28px)">
      <button class="close-x" data-a="back" aria-label="Back">✕</button>
      <h2>🎵 Meow Melody Mixer</h2>
      <p class="muted">Make a song with your animal band! Tap squares to add a sound. Empty beats are rests.</p>
      <div style="min-width:320px;margin:16px auto;text-align:left">
        <div style="display:grid;grid-template-columns:minmax(112px,1.3fr) repeat(8,minmax(30px,1fr));gap:5px;text-align:center;color:#75664D;font-weight:800">
          <span>BEAT</span>${Array.from({ length: STEPS }, (_, i) => `<span>${i + 1}</span>`).join('')}
        </div>
        ${rows}
      </div>
      <p class="muted" aria-live="polite">${this.step >= 0 ? `Now playing beat ${this.step + 1} of 8` : 'Your song is yours to change whenever you like.'}</p>
      <div class="row" style="flex-wrap:wrap;justify-content:center">
        <button class="btn big green" data-a="play">${this.playing ? '⏹ Stop' : '▶ Listen'}</button>
        <button class="btn" data-a="save">💾 Save my song</button>
        <button class="btn ghost" data-a="clear">🧹 New song</button>
      </div>
      <small class="muted">Tip: press Space to listen or stop. Your saved song stays on this device.</small>
    </section></div>`);
    this.node.addEventListener('click', e => {
      const cell = e.target.closest('[data-cell]');
      if (cell) {
        const [r, c] = cell.dataset.cell.split(',').map(Number);
        this.song[r][c] = !this.song[r][c];
        Audio.sfx(this.song[r][c] ? TRACKS[r].sound : 'boop');
        this.render(); return;
      }
      const action = e.target.closest('[data-a]')?.dataset.a;
      if (action === 'back') this.back();
      if (action === 'play') this.togglePlay();
      if (action === 'save') {
        melodySave().song = this.song.map(row => [...row]);
        Save.write(); Audio.sfx('fanfare'); this.render();
        this.node.querySelector('[aria-live]').textContent = 'Saved! Your animal band will remember this song.';
      }
      if (action === 'clear') {
        this.stop(); this.song = blankSong(); Audio.sfx('whoosh'); this.render();
      }
    });
    UI.show(this.node);
    this.syncPlayhead();
  }

  syncPlayhead() {
    if (!this.node) return;
    for (const button of this.node.querySelectorAll("[data-step]")) {
      const active = this.playing && Number(button.dataset.step) === this.step;
      button.style.outline = active ? "4px solid #4A3B2A" : "none";
      button.style.transform = active ? "translateY(-3px) scale(1.04)" : "";
    }
    const live = this.node.querySelector("[aria-live]");
    if (live) live.textContent = this.playing ? `Now playing beat ${this.step + 1} of 8` : "Your song is yours to change whenever you like.";
    const play = this.node.querySelector("[data-a=play]");
    if (play) play.textContent = this.playing ? "⏹ Stop" : "▶ Listen";
  }

  togglePlay() {
    if (this.playing) { this.stop(); this.render(); return; }
    this.playing = true; this.step = 0; this.acc = 0;
    this.playBeat(); this.render();
  }

  stop() { this.playing = false; this.step = -1; this.acc = 0; }

  playBeat() {
    for (let r = 0; r < TRACKS.length; r++) if (this.song[r][this.step]) Audio.sfx(TRACKS[r].sound);
    this.syncPlayhead();
  }

  update(dt) {
    this.t += dt;
    if (!this.playing) return;
    this.acc += dt;
    while (this.acc >= 0.42 && this.playing) {
      this.acc -= 0.42;
      this.step = (this.step + 1) % STEPS;
      this.playBeat();
    }
  }

  draw(ctx) {
    const { w, h } = this.game.view;
    drawMenuBackground(ctx, w, h, this.t, { sky: ['#C8F2FF', '#FFF1C6'], hills: ['#D7F3AE', '#9BE36B', '#70C65D'] });
    banana(ctx, w * 0.15, h * 0.23, 1.4, Math.sin(this.t * 1.5) * 0.15);
    text(ctx, 'Make some happy noise!', w * 0.5, h * 0.16, { size: 30, color: '#FFFFFF', width: 6 });
  }
}
