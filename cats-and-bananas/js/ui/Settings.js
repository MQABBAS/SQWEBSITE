import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { UI, el, confirmPanel } from './UIManager.js';
import { gfx, setGfx, LABEL as GFX } from '../world/Gfx.js';
import { Ads } from '../core/Ads.js';
import { Platform } from '../platform/Platform.js';

const OPTIONS = [
  ['music', '🎵 Music'],
  ['sfx', '🔊 Sound effects'],
  ['vibration', '📳 Vibration'],
  ['bigButtons', '🔘 Big buttons'],
  ['calmMode', '🌙 Calm mode (slower hunger & thirst, gentler alien)'],
  ['aliens', '👽 Alien invasions (Levels 2–3)'],
  ['readAloud', '🗣️ Read words aloud (for little readers)'],
  ['reduceMotion', '🐢 Less flashing and shaking'],
];

export function applySettings() {
  document.body.classList.toggle('big-buttons', !!Save.data.settings.bigButtons);
  document.body.classList.toggle('reduce-motion', !!Save.data.settings.reduceMotion);
  Audio.apply();
}

export function openSettings({ onReset } = {}) {
  const node = el(`<div class="screen overlay"><div class="panel settings has-close"><button class="close-x" aria-label="Close">✕</button><h2>⚙️ Settings</h2><div class="list"></div><div class="spacer"></div><div class="row wrap"><button class="btn small" data-backup>💾 Backup code</button><button class="btn small ghost" data-restore>📥 Restore</button><button class="btn small pink" data-reset>Reset game</button>${Ads.available ? '<button class="btn small ghost" data-adprivacy>📺 Ad privacy choices</button>' : ''}</div></div></div>`);
  const list = node.querySelector('.list');
  const render = () => {
    const mode = Save.data.settings.gfxMode || 'auto';
    list.innerHTML = OPTIONS.map(([k, label]) => `<div class="toggle-row"><span>${label}</span><button class="switch ${Save.data.settings[k] ? 'on' : ''}" data-k="${k}" aria-label="${label}"></button></div>`).join('') +
      `<div class="toggle-row gfx-row"><span>🎨 Graphics${mode === 'auto' ? ` <small>(now ${GFX[gfx()]})</small>` : ''}</span><div class="seg">${['auto', 'low', 'high', 'max'].map(m => `<button class="seg-b ${mode === m ? 'on' : ''}" data-gfx="${m}">${m === 'auto' ? '🤖 Auto' : GFX[m]}</button>`).join('')}</div></div>`;
  };
  node.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('close-x')) { UI.close(node); return; }
    if (b.dataset.gfx) { setGfx(b.dataset.gfx); Audio.sfx('boop'); render(); return; }
    if (b.dataset.k) {
      Save.data.settings[b.dataset.k] = !Save.data.settings[b.dataset.k];
      Save.write(); applySettings(); Audio.sfx('boop'); render();
    }
    if (b.hasAttribute('data-backup')) { openBackup(); return; }
    if (b.hasAttribute('data-adprivacy')) { Ads.privacyChoices(); return; }
    if (b.hasAttribute('data-restore')) { openRestore(() => { UI.close(node); onReset?.(); }); return; }
    if (b.hasAttribute('data-reset')) {
      confirmPanel('This erases your hero, coins and cosmetics.', () => { Save.reset(); UI.close(node); onReset?.(); }, { yes: 'Erase', no: 'Keep' });
    }
  });
  render();
  UI.overlay(node);
}

// 💾 your whole save as a code: copy it, keep it safe, paste it back on any device
function openBackup() {
  const code = Save.exportCode();
  const node = el(`<div class="screen overlay"><div class="panel has-close backup-panel"><button class="close-x" aria-label="Close">✕</button><h2>💾 Backup code</h2>
    <p class="muted">This code holds every player on this device. Copy it and keep it somewhere safe (a note, an email to a grown-up). Paste it into 📥 Restore to get everything back.</p>
    <textarea readonly rows="5"></textarea><div class="row"><button class="btn green" data-copy>📋 Copy</button>${Platform.native ? '' : '<button class="btn ghost" data-file>⬇️ Save as file</button>'}</div></div></div>`);
  const ta = node.querySelector('textarea'); ta.value = code;
  node.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('close-x')) { UI.close(node); return; }
    if (b.hasAttribute('data-copy')) { ta.select(); try { await navigator.clipboard.writeText(code); } catch { document.execCommand?.('copy'); } b.textContent = '✅ Copied!'; Audio.sfx('chime'); }
    if (b.hasAttribute('data-file')) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' })); a.download = `banana-world-backup-${new Date().toISOString().slice(0, 10)}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  });
  UI.overlay(node);
}
function openRestore(done) {
  const node = el(`<div class="screen overlay"><div class="panel has-close backup-panel"><button class="close-x" aria-label="Close">✕</button><h2>📥 Restore</h2>
    <p class="muted">Paste a backup code. It replaces the players on this device (we keep one copy of the old save, just in case).</p>
    <textarea rows="5" placeholder="CB1:…"></textarea><p class="err muted"></p><div class="row"><button class="btn green" data-go>📥 Restore</button></div></div></div>`);
  node.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('close-x')) { UI.close(node); return; }
    if (b.hasAttribute('data-go')) {
      const code = node.querySelector('textarea').value;
      confirmPanel('Replace the players on this device with the backup?', () => {
        if (Save.importCode(code)) { applySettings(); Audio.sfx('fanfare'); UI.close(node); done?.(); }
        else { Audio.sfx('oops'); node.querySelector('.err').textContent = 'That code didn’t work. Check you copied all of it.'; }
      }, { yes: 'Restore', no: 'Cancel' });
    }
  });
  UI.overlay(node);
}
