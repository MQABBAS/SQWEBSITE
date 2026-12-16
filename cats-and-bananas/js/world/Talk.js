// 💬 Talking to people, shared by the streets and the rooms: picks the right chat (a quest chat
// if a quest waits on them), teaches phrases you hear, hands out help quests, and can start a
// minigame ("Let's play cricket!"). Talk data can use two extra keys on a line or a choice:
//   learn: 'shukriya'  → the phrase goes into your phrasebook
//   game: 'cricket', level: 0  → the chat ends and that game starts
import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { Voice } from '../core/Voice.js';
import { toast } from '../ui/Toast.js';
import { Dialogue } from '../systems/DialogueSystem.js';
import { Platform } from '../platform/Platform.js';
import { Quests } from './QuestLayer.js';
import { MAPS, ALL_QUESTS } from './maps.js';
import { learn, phraseById, LANG } from './Phrases.js';
import { postcardEvent } from './PostcardUI.js';

// turn learn/game keys into flags the dialogue system already understands
function prep(script) {
  const s = structuredClone(script);
  const fix = o => {
    if (o.learn) o.set = { ...(o.set || {}), ['learn_' + o.learn]: true };
    if (o.game) { o.set = { ...(o.set || {}), play: `${o.game}:${o.level ?? -1}` }; o.end = true; delete o.next; }
  };
  for (const n of Object.values(s.nodes)) { fix(n); for (const c of n.choices || []) fix(c); }
  return s;
}

// 📗 a new phrase! show it, and say it with the device's voice when it has one
export function learnPhrase(lang, id, { quiet = false } = {}) {
  const ph = phraseById(lang, id); if (!ph) return false;
  const first = learn(Save.data.mine.phrases, lang, id);
  Save.write(); postcardEvent({ type: 'phrase', id });
  if (first && !quiet) {
    Audio.sfx('chime');
    toast(`📗 New ${LANG[lang]?.name || ''} phrase: ${ph.roman} = ${ph.en}`, 'gold');
    sayPhrase(lang, id);
  }
  return first;
}
export function sayPhrase(lang, id) {
  const ph = phraseById(lang, id); if (!ph) return;
  const tts = LANG[lang]?.tts;
  if (tts && Voice.hasLang(tts)) Voice.read(ph.urdu || ph.roman, { lang: tts, rate: 0.85 });
  else Voice.say(ph.roman, { pitch: 1.1, speed: 0.9, flavour: 'soft' });
}

// talk to someone. host = the sim host (or null in a room). Returns { play } if a game should start.
export async function talkTo(npcId, mapId, { host = null, onEvent } = {}) {
  const M = MAPS[mapId] || MAPS.banana;
  const def = M.people.find(p => p.id === npcId); if (!def) return {};
  const raw = Quests.talkFor(npcId) || M.talks[npcId];
  if (!raw) return {};
  Platform.haptic('light');
  let play = null;
  await Dialogue.talk(prep(raw), {
    who: npcId, speakers: { [npcId]: { name: def.name, face: def.face, voice: def.voice } }, vars: { name: Save.data.hero?.name || 'friend' },
    onSet: (k, v) => {
      if (k.startsWith('learn_')) return learnPhrase(M.lang || 'ur', k.slice(6));
      if (k === 'play') { play = v; return; }
      host?.send({ type: 'flag', player: 'me', k, v });
    },
    onStart: id => Quests.start(id),
  });
  host?.send({ type: 'talkDone', player: 'me', npc: npcId });
  const res = Quests.event({ type: 'talk', npc: npcId });
  onEvent?.(res);
  // 🙋 people who need help ask after a chat (once)
  const q = M.givers?.[npcId];
  if (q && !play && !Quests.active(q) && !Quests.done(q)) {
    await Dialogue.say([{ who: npcId, text: ALL_QUESTS[q].ask || 'Can you help me?' }], { [npcId]: { name: def.name, face: def.face, voice: def.voice } });
    Quests.start(q);
  }
  if (!play) return { res };
  const [game, level] = play.split(':');
  return { res, play: { game, level: +level } };
}
