// 📗 The phrasebook: every phrase you've heard, with its Urdu script and how well you know it,
// and a little practice quiz ("Which one means Thank you?"). Right answers grow 🌱 → 🌳.
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { UI, el, esc } from '../ui/UIManager.js';
import { toast } from '../ui/Toast.js';
import { Economy } from '../systems/EconomySystem.js';
import { PHRASES, LANG, MASTERY, known, due, makeQuiz, answer, phraseById } from './Phrases.js';
import { sayPhrase } from './Talk.js';

export function phrasebookHtml(lang = 'ur') {
  const st = Save.data.mine.phrases, ids = known(st, lang), all = PHRASES[lang].length;
  if (!ids.length) return `<p class="ph-note">No ${LANG[lang].name} phrases yet. People in ${lang === 'ur' ? 'Lahore' : 'the city'} will teach you some when you chat!</p>`;
  return `<p class="ph-note">${LANG[lang].flag} ${LANG[lang].name}: ${ids.length} of ${all} phrases · ${due(st, lang).length} ready to practise</p>
    <div class="pb-list">${ids.map(id => { const p = phraseById(lang, id), e = st[lang][id]; return `<button class="pb-row" data-say="${id}"><span class="pb-m">${MASTERY[e.level]}</span><b>${esc(p.roman)}</b><i class="urdu" lang="ur" dir="rtl">${esc(p.urdu)}</i><small>${esc(p.en)}</small><span>🔊</span></button>`; }).join('')}</div>`;
}

export function openPhrasebook(lang = 'ur', onDone = () => {}) {
  const node = el(`<div class="screen overlay"><div class="panel has-close pb-panel"><button class="close-x" aria-label="Close">✕</button>
    <h2>📗 My phrasebook</h2><div class="pb-body"></div>
    <div class="row"><button class="btn green" data-quiz>🎯 Practise</button></div></div></div>`);
  const body = node.querySelector('.pb-body');
  const list = () => { body.innerHTML = phrasebookHtml(lang); node.querySelector('[data-quiz]').hidden = !known(Save.data.mine.phrases, lang).length; };
  const quiz = () => {
    const q = makeQuiz(Save.data.mine.phrases, lang); if (!q) return list();
    body.innerHTML = `<p class="pb-ask">Which one means <b>“${esc(q.ask)}”</b>?</p><div class="pb-choices">${q.choices.map((c, i) => `<button class="btn pb-choice" data-c="${i}"><b>${esc(c.roman)}</b><i class="urdu" lang="ur" dir="rtl">${esc(c.urdu)}</i></button>`).join('')}</div>`;
    body.onclick = e => {
      const b = e.target.closest('[data-c]'); if (!b || body.dataset.locked) return;
      const right = +b.dataset.c === q.answer;
      body.dataset.locked = '1';
      const ent = answer(Save.data.mine.phrases, lang, q.id, right); Save.write();
      b.classList.add(right ? 'right' : 'wrong');
      body.querySelectorAll('[data-c]')[q.answer].classList.add('right');
      sayPhrase(lang, q.id);
      if (right) { Audio.sfx('chime'); Economy.add(2); toast(`✅ Shabash! ${MASTERY[ent.level]} 🪙 +2`, 'good'); }
      else { Audio.sfx('oops'); toast(`It was “${phraseById(lang, q.id).roman}”. It will come back tomorrow!`); }
      setTimeout(() => { delete body.dataset.locked; body.onclick = null; list(); }, 1400);
    };
  };
  node.addEventListener('click', e => {
    if (e.target.closest('.close-x')) { UI.close(node); onDone(); return; }
    const s = e.target.closest('[data-say]')?.dataset.say; if (s) { sayPhrase(lang, s); return; }
    if (e.target.closest('[data-quiz]')) quiz();
  });
  list();
  UI.overlay(node);
}
