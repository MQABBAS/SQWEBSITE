// 🗣️ The phrasebook. You learn a phrase by hearing it in a real moment (someone says it, or you
// choose it in a chat). Later people ask you to PICK the right one: spaced practice (1, 3, then
// 7 days) makes words stick. Mastery grows 🌱 → 🌿 → 🌳. Pure: tested in Node.
// state = { <lang>: { <id>: { level: 0..3, due: ms, seen: n } } }  (Save.data.mine.phrases)

export const PHRASES = {
  ur: [
    { id: 'salaam', roman: 'Assalam-o-Alaikum', urdu: 'السلام علیکم', en: 'Peace be with you (hello)' },
    { id: 'walaikum', roman: 'Wa-Alaikum-Assalam', urdu: 'وعلیکم السلام', en: 'And peace be with you (the reply)' },
    { id: 'shukriya', roman: 'Shukriya', urdu: 'شکریہ', en: 'Thank you' },
    { id: 'theek', roman: 'Theek hoon', urdu: 'ٹھیک ہوں', en: 'I am fine' },
    { id: 'kyahaal', roman: 'Kya haal hai?', urdu: 'کیا حال ہے؟', en: 'How are you?' },
    { id: 'jee', roman: 'Jee', urdu: 'جی', en: 'Yes (politely)' },
    { id: 'chalo', roman: 'Chalo!', urdu: 'چلو!', en: "Let's go!" },
    { id: 'bohatacha', roman: 'Bohat acha', urdu: 'بہت اچھا', en: 'Very good' },
    { id: 'kitnay', roman: 'Kitnay ka hai?', urdu: 'کتنے کا ہے؟', en: 'How much is it?' },
    { id: 'mazaydar', roman: 'Mazaydar!', urdu: 'مزیدار!', en: 'Delicious!' },
    { id: 'ekchai', roman: 'Ek chai, please', urdu: 'ایک چائے', en: 'One tea, please' },
    { id: 'khushamdeed', roman: 'Khush aamdeed', urdu: 'خوش آمدید', en: 'Welcome' },
    { id: 'shabash', roman: 'Shabash!', urdu: 'شاباش!', en: 'Well done!' },
    { id: 'chakka', roman: 'Chakka!', urdu: 'چھکا!', en: 'A six! (cricket)' },
    { id: 'mubarak', roman: 'Mubarak ho!', urdu: 'مبارک ہو!', en: 'Congratulations!' },
    { id: 'khudahafiz', roman: 'Khuda Hafiz', urdu: 'خدا حافظ', en: 'Goodbye (God keep you)' },
    { id: 'kiddan', roman: 'Kiddan?', urdu: 'کِداں؟', en: 'How are you? (Punjabi)' },
    { id: 'kahan', roman: 'Kahan hai?', urdu: 'کہاں ہے؟', en: 'Where is it?' },
    { id: 'mehenga', roman: 'Bohat mehenga!', urdu: 'بہت مہنگا!', en: 'Too expensive!' },
    { id: 'theekhai', roman: 'Theek hai', urdu: 'ٹھیک ہے', en: 'OK / Fine' },
    { id: 'wah', roman: 'Wah!', urdu: 'واہ!', en: 'Wow! (amazing)' },
    { id: 'agla', roman: 'Agla station', urdu: 'اگلا اسٹیشن', en: 'Next station' },
  ],
};
export const LANG = { ur: { name: 'Urdu', tts: 'ur-PK', flag: '🇵🇰' } };
export const DAY = 24 * 3600 * 1000;
export const GAPS = [1, 3, 7];                    // days until the next practice, by level
export const MASTERY = ['🌱', '🌿', '🌳', '🌳'];

export const phraseById = (lang, id) => PHRASES[lang]?.find(p => p.id === id) || null;
const bucket = (state, lang) => (state[lang] ||= {});

// heard or used for real: returns true the first time
export function learn(state, lang, id, now = Date.now()) {
  if (!phraseById(lang, id)) return false;
  const b = bucket(state, lang);
  if (b[id]) { b[id].seen = (b[id].seen || 0) + 1; return false; }
  b[id] = { level: 0, due: now + GAPS[0] * DAY, seen: 1 };
  return true;
}
export const known = (state, lang) => Object.keys(state[lang] || {}).filter(id => phraseById(lang, id));
export const due = (state, lang, now = Date.now()) => known(state, lang).filter(id => state[lang][id].due <= now);

// a little quiz: which phrase means this? (3 choices, the right one somewhere in them)
export function makeQuiz(state, lang, rnd = Math.random, now = Date.now()) {
  const ids = known(state, lang); if (!ids.length) return null;
  const d = due(state, lang, now), pool = d.length ? d : ids;
  const id = pool[Math.floor(rnd() * pool.length)], p = phraseById(lang, id);
  const others = PHRASES[lang].filter(o => o.id !== id).sort(() => rnd() - 0.5).slice(0, 2);
  const choices = [p, ...others].sort(() => rnd() - 0.5);
  return { id, ask: p.en, choices: choices.map(c => ({ id: c.id, roman: c.roman, urdu: c.urdu })), answer: choices.findIndex(c => c.id === id) };
}
// right: the phrase grows and comes back later; wrong: it comes back tomorrow
export function answer(state, lang, id, right, now = Date.now()) {
  const e = bucket(state, lang)[id]; if (!e) return null;
  if (right) { e.level = Math.min(3, e.level + 1); e.due = now + GAPS[Math.min(2, e.level)] * DAY; }
  else { e.level = Math.max(0, e.level - 1); e.due = now + DAY; }
  return e;
}
