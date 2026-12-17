// 📋 Connects the pure quest engine (js/sim/Quests.js) to the save, rewards and messages.
// Both the town and the rooms send it events ("fed the pet", "talked to Nana"…).
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { toast } from '../ui/Toast.js';
import { Economy } from '../systems/EconomySystem.js';
import { ALL_QUESTS as QUESTS, ALL_QUEST_TALKS as QUEST_TALKS, questMap } from './maps.js';
import { startQuest, handleEvent, currentStep, atStep } from '../sim/Quests.js';
import { postcardEvent } from './PostcardUI.js';
import { careerBoost } from './CareerUI.js';

const listeners = new Set();

export const Quests = {
  get state() { return Save.data.myWorld.quests; },
  defs: QUESTS,
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  start(id) {
    if (!startQuest(this.state, id, QUESTS)) return false;
    Save.write();
    const q = QUESTS[id];
    if (!q.onboarding) { Audio.sfx('chime'); toast(`${q.icon} New quest: ${q.title}`, 'gold'); }
    for (const fn of listeners) fn({ type: 'started', quest: id });
    return true;
  },
  active(id) { return id in this.state.active; },
  done(id) { return this.state.done.includes(id); },
  step(id) { return currentStep(this.state, id, QUESTS); },
  tracked(map) {
    let id = this.state.track;
    // on a map, show a quest from that map if there is one
    if (map && id && questMap(id) !== map) id = Object.keys(this.state.active).find(q => questMap(q) === map) || null;
    if (map && !id) return null;
    return id ? { id, quest: QUESTS[id], step: this.step(id), n: this.state.active[id] } : null;
  },
  at(key) { return atStep(this.state, key); },
  // the special chat a person has while a quest waits on them (or null)
  talkFor(npc) {
    for (const [key, talk] of Object.entries(QUEST_TALKS)) if (talk.npc === npc && this.at(key)) return { start: 'a', nodes: talk.nodes };
    return null;
  },
  event(ev) {
    postcardEvent(ev);
    const res = handleEvent(this.state, QUESTS, ev);
    if (!res.length) return res;
    for (const r of res) {
      const q = QUESTS[r.quest];
      if (r.completed) this.reward(r.quest);
      else if (!q.onboarding) { Audio.sfx('pop'); toast(`${q.icon} ${QUESTS[r.quest].steps[r.step + 1].text}`); }
      else Audio.sfx('pop');
    }
    Save.write();
    for (const fn of listeners) for (const r of res) fn({ type: r.completed ? 'completed' : 'step', ...r });
    return res;
  },
  reward(id) {
    const q = QUESTS[id], r = q.reward || {};
    if (r.coins) Economy.add(r.coins);
    if (r.passport) Save.data.myWorld.passport = true;
    if (q.onboarding) Save.data.myWorld.onboard.done = true;
    careerBoost(questMap(id) === 'lahore' ? 'lahore' : null);   // ⭐ helping makes you a bit famous (and loved)
    Audio.sfx('fanfare');
    toast(`${q.icon} ${q.title}: done!${r.coins ? ` 🪙 +${r.coins}` : ''}`, 'gold');
  },
  // ⏭ skip the welcome tour (keeps the rewards so nobody misses out)
  skipWelcome() {
    const st = this.state;
    if (!this.active('welcome')) return;
    delete st.active.welcome; st.done.push('welcome');
    if (st.track === 'welcome') st.track = Object.keys(st.active)[0] || null;
    this.reward('welcome');
    Save.write();
    for (const fn of listeners) fn({ type: 'completed', quest: 'welcome' });
  },
};
