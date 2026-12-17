// 💼 Careers: 👮 police, 🕵️ detective, 🌟 celebrity and 🏛️ mayor. Each career has ranks and a list
// of missions; a mission is a short list of steps that reuse the city (talk to someone, go to a
// place, play a minigame, chase, interview, search). Fame comes from helping and missions and
// opens the celebrity career; City Love opens the mayor's office. Pure: tested in Node.
// state = { fame, love: { <city>: n }, careers: { <id>: { rank, done: [missionId], active: { id, step } } } }

export const CAREERS = {
  police: { icon: '👮', name: 'Police', ranks: ['Cadet', 'Constable', 'Sergeant', 'Inspector', 'Chief'], open: () => true, hq: 'police', blurb: 'Help people, find lost things and catch the silly Velvet Paw Gang. No weapons ever: a whistle, a net and bubble-cuffs.' },
  detective: { icon: '🕵️', name: 'Detective', ranks: ['Junior Sleuth', 'Detective', 'Senior Detective', 'Master Detective', 'Smartest Detective'], open: s => policeRank(s) >= 1 || (s.solved || 0) >= 3, hq: 'detective', blurb: 'Clues, interviews and puzzles. Who did it, and why?' },
  celebrity: { icon: '🌟', name: 'Celebrity', ranks: ['New Face', 'Rising Star', 'Star', 'Superstar', 'Legend'], open: s => (s.fame || 0) >= FAME_STAR, hq: 'studio', blurb: 'Films, TV, music and red carpets, with a friendly human safety team.' },
  citizen: { icon: '🚗', name: 'Community Driver', ranks: ['Learner', 'Careful Driver', 'Road-Safety Helper'], open: () => true, hq: 'townhall', blurb: 'Explore the city by car, follow signs, yield at crossings and practise safe stops. Calm driving earns trust.' },
  journalist: { icon: '🗞️', name: 'Banana Journalist', ranks: ['Cub Reporter', 'Field Reporter', 'News Presenter', 'Senior Journalist', 'Editor'], open: s => (s.fame || 0) >= 80, hq: 'pressroom', blurb: 'Ask fair questions, check public facts, and tell the whole story kindly.' },
  mayor: { icon: '🏛️', name: 'Mayor', ranks: ['Candidate', 'Mayor'], open: (s, city) => (s.love?.[city] || 0) >= LOVE_MAYOR, hq: 'townhall', blurb: 'Win a friendly election, plan city improvements with your secretary, and choose how your safety team travels.' },
};
export const FAME_STAR = 120;        // fame that opens the celebrity career
export const LOVE_MAYOR = 60;        // city love that lets you stand for mayor
const policeRank = s => s.careers?.police?.rank || 0;

// ── the Lahore missions ─────────────────────────────────────────────────────────────────────────
// step kinds: talk {npc, at: a place where they can be found too, say} · goto {place} · game {scene, data} · chase {data} · interview {data} · search {data}
// each step has text (shown in the tracker) and optional say (a line when it starts)
export const MISSIONS = {
  // 👮 police
  p_community: { career: 'police', city: 'lahore', title: 'A neighbourhood needs help', icon: '🤝', rank: 1, fame: 25, love: 12, coins: 80,
    steps: [{ kind: 'talk', npc: 'hina', at: 'police', text: 'Officer Hina asks you to help a stretched neighbourhood team', say: 'We have too many calls and not enough time. Help us listen to residents, check what is urgent, and make a fair plan with the Mayor.' },
      { kind: 'interview', data: { case: 'debate' }, text: 'Listen to residents and agree priorities with the Mayor', where: 'townhall' },
      { kind: 'game', scene: 'votes', data: {}, text: 'Let the community choose the first helpful service', where: 'townhall' }] },
  p_first: { career: 'police', city: 'lahore', title: 'First day at the station', icon: '👮', rank: 0, fame: 10, love: 5, coins: 40,
    steps: [{ kind: 'talk', npc: 'hina', at: 'police', text: 'Report to Officer Hina at the police station 👮', say: 'Welcome to the station, Cadet! Here is your cap and your whistle. No weapons here, ever: we help people. First job: the lost-and-found box is overflowing!' },
      { kind: 'game', scene: 'search', data: { set: 'lostfound' }, text: 'Sort the lost-and-found box', where: 'police' },
      { kind: 'goto', place: 'kitefield', text: 'Walk your first patrol to the Kite Field 🚶' }] },
  p_bangle: { career: 'police', city: 'lahore', title: 'The bazaar bangle theft', icon: '💍', rank: 0, fame: 20, love: 8, coins: 60,
    steps: [{ kind: 'talk', npc: 'rukhsana', at: 'bangles', text: 'Auntie Rukhsana’s bangle box is gone! Ask her at the bangle stall', say: 'Officer! My best box of glass bangles vanished while I was making chai! I only saw a swishy velvet tail…' },
      { kind: 'interview', data: { case: 'bangle' }, text: 'Ask the stallholders who saw something', where: 'bangles' },
      { kind: 'chase', data: { by: 'rickshaw', who: 'Mr Whiskers of the Velvet Paw Gang' }, text: 'Chase the thief by rickshaw through Anarkali! 🛺', where: 'bangles' },
      { kind: 'talk', npc: 'rukhsana', at: 'bangles', text: 'Bring the bangles back to Auntie Rukhsana', say: 'My bangles! Every one! Shukriya, Officer! You are the pride of Anarkali!' }] },
  p_lost: { career: 'police', city: 'lahore', title: 'Lost at Anarkali', icon: '🧒', rank: 1, fame: 20, love: 10, coins: 60,
    steps: [{ kind: 'talk', npc: 'shazia', at: 'bangles', text: 'Auntie Shazia has lost her little boy, Bilu! Find her near the bangle stalls', say: 'Please help! Bilu is five. He has a yellow cap, a red shirt and a green balloon. He loves looking at kites!' },
      { kind: 'search', data: { set: 'crowd' }, text: 'Find Bilu in the busy bazaar crowd', where: 'bangles' },
      { kind: 'talk', npc: 'shazia', at: 'bangles', text: 'Bring Bilu back to his mum', say: 'Bilu! Never wander off again, jaan! Officer, Allah bless you. Shukriya!' }] },
  p_kites: { career: 'police', city: 'lahore', title: 'Kite string chaos', icon: '🪁', rank: 1, fame: 20, love: 10, coins: 60,
    steps: [{ kind: 'goto', place: 'minar', text: 'Kites are tangled over Mall Road! Go to the Minar' },
      { kind: 'game', scene: 'traffic', data: {}, text: 'Blow your whistle and direct the traffic while the kites come down', where: 'minar' },
      { kind: 'talk', npc: 'bilal', at: 'kites', text: 'Tell Bilal at the kite shop: cotton string, open park, never over roads', say: 'You’re right, Officer. Kites belong in the open park, with cotton string. I’ll put a sign in my shop!' }] },
  p_stadium: { career: 'police', city: 'lahore', title: 'Stadium security', icon: '🏟️', rank: 2, fame: 30, love: 12, coins: 80,
    steps: [{ kind: 'goto', place: 'stadium', text: 'Keep the cricket final safe: go to the stadium' },
      { kind: 'search', data: { set: 'stadium' }, text: 'The trophy is missing! Search the stands', where: 'stadium' },
      { kind: 'chase', data: { by: 'foot', who: 'Lady Pawline of the Velvet Paw Gang' }, text: 'Catch the trophy thief on foot!', where: 'stadium' },
      { kind: 'talk', npc: 'tariq', at: 'stadium', text: 'Give the trophy back to Coach Tariq at the stadium', say: 'The trophy! Now the final can have a happy ending. Shabash, Officer!' }] },
  p_fakes: { career: 'police', city: 'lahore', title: 'Food Street fakes', icon: '💵', rank: 2, fame: 30, love: 12, coins: 80,
    steps: [{ kind: 'goto', place: 'food', text: 'Someone is paying with funny pretend money on Food Street' },
      { kind: 'interview', data: { case: 'fakes' }, text: 'Ask the cooks who paid with the funny notes', where: 'food' },
      { kind: 'search', data: { set: 'printer' }, text: 'Find the toy printing press in the old storeroom', where: 'food' },
      { kind: 'talk', npc: 'hina', at: 'police', text: 'Report to Officer Hina at the station: case closed!', say: 'Toy money from a toy press! The Velvet Paw Gang are so silly. Great police work!' }] },
  // 🕵️ detective
  d_councilledger: { career: 'detective', city: 'lahore', title: 'The puzzling festival ledger', icon: '🧾', rank: 0, fame: 25, love: 12, coins: 80,
    steps: [{ kind: 'talk', npc: 'rehan', at: 'dha_forum', text: 'Auditor Rehan has spotted a mismatch in a public festival ledger', say: 'A total does not match the receipts. No one should be blamed from a guess. Can you compare the public records and help request an independent review?' },
      { kind: 'interview', data: { case: 'debate' }, text: 'Compare the records and ask fair questions', where: 'dha_forum' },
      { kind: 'talk', npc: 'rehan', at: 'dha_forum', text: 'Share the verified result with Auditor Rehan', say: 'Great work. The review found a bookkeeping mix-up, and the organisers have corrected the public report. Careful questions helped everyone.' }] },
  d_agentzuzu: { career: 'detective', city: 'lahore', title: 'The public puzzle signal', icon: '🕵️', rank: 0, fame: 20, love: 10, coins: 70,
    steps: [{ kind: 'talk', npc: 'agentzuzu', at: 'books', text: 'Agent Zuzu left a public puzzle clue at the book bazaar', say: 'A pretend spy puzzle has appeared! Decode the clue from the noticeboard. Remember, good detectives solve puzzles without following or tracking people.' },
      { kind: 'interview', data: { case: 'debate' }, text: 'Compare the clue with public information', where: 'books' },
      { kind: 'talk', npc: 'agentzuzu', at: 'books', text: 'Tell Agent Zuzu how you solved the puzzle', say: 'Brilliant detective work. You used clues that everyone could see and kept people’s private details safe.' }] },
  d_fountains: { career: 'detective', city: 'lahore', title: 'The Shalimar fountains run dry', icon: '⛲', rank: 0, fame: 25, love: 10, coins: 70,
    steps: [{ kind: 'goto', place: 'shalimar', text: 'The fountains have stopped! Go to Shalimar' },
      { kind: 'game', scene: 'pipes', data: {}, text: 'Follow the old pipes and fix the leak', where: 'shalimar' },
      { kind: 'interview', data: { case: 'fountains' }, text: 'Who closed the valve? Ask the gardeners', where: 'shalimar' }] },
  d_truckart: { career: 'detective', city: 'lahore', title: 'The copied truck art', icon: '🎨', rank: 0, fame: 25, love: 10, coins: 70,
    steps: [{ kind: 'talk', npc: 'sana', at: 'truckart', text: 'Sana says someone copied her best design. Visit her workshop', say: 'My peacock design is on another painter’s rickshaw… but with little changes! Can a detective find out which one is the copy?' },
      { kind: 'search', data: { set: 'truckart' }, text: 'Spot the differences between the two paintings', where: 'truckart' },
      { kind: 'interview', data: { case: 'truckart' }, text: 'Which painter is telling the truth?', where: 'truckart' }] },
  d_biryani: { career: 'detective', city: 'lahore', title: 'The secret biryani recipe', icon: '🍛', rank: 1, fame: 30, love: 12, coins: 80,
    steps: [{ kind: 'goto', place: 'food', text: 'The famous biryani recipe card is missing! Go to Food Street' },
      { kind: 'interview', data: { case: 'biryani' }, text: 'Interview the four cooks', where: 'food' },
      { kind: 'talk', npc: 'akram', at: 'dhaba', text: 'Ask Chacha Akram at the chai dhaba what he smelled', say: 'Cardamom and rose water, beta! Only one cook uses rose water… and the recipe card was just borrowed to copy for her grandson. Mystery solved!' }] },
  d_mirrors: { career: 'detective', city: 'lahore', title: 'The Sheesh Mahal light riddle', icon: '✨', rank: 1, fame: 30, love: 12, coins: 80,
    steps: [{ kind: 'goto', place: 'sheesh', text: 'A riddle note was left in the mirror palace' },
      { kind: 'game', scene: 'mirrors', data: {}, text: 'Bounce the light to read the hidden message', where: 'sheesh' },
      { kind: 'talk', npc: 'dada', at: 'books', text: 'Ask Dada Ji at the book bazaar what “Professor Puzzlepaws” means', say: 'Puzzlepaws! A riddle-maker who leaves puzzles in every great city. You will meet those clues again, young detective…' }] },
  // 🗞️ Banana Journalist
  j_first: { career: 'journalist', city: 'lahore', title: 'First day at Banana News', icon: '🗞️', rank: 0, fame: 20, love: 5, coins: 60,
    steps: [{ kind: 'talk', npc: 'penny', at: 'pressroom', text: 'Meet Penny Peel in the Banana News pressroom', say: 'Welcome to the newsroom! A good reporter checks the facts, asks kindly, and lets people answer. Ready to try your first story?' },
      { kind: 'interview', data: { case: 'press' }, text: 'Interview a guest and check the details', where: 'pressroom' },
      { kind: 'game', scene: 'sign', data: {}, text: 'Write a clear, kind headline', where: 'pressroom' }] },
  j_correction: { career: 'journalist', city: 'lahore', title: 'The helpful correction', icon: '✅', rank: 0, fame: 25, love: 8, coins: 70,
    steps: [{ kind: 'talk', npc: 'beep3', at: 'studio', text: 'BEEP-3 spotted a mistake in yesterday’s story', say: 'One number in my report was wrong. Let’s check the public notice, ask the council host, then publish a clear correction.' },
      { kind: 'interview', data: { case: 'debate' }, text: 'Check the public facts with the council host', where: 'dha_forum' },
      { kind: 'talk', npc: 'penny', at: 'pressroom', text: 'Give Penny the verified correction', say: 'That is careful reporting. A quick, clear correction helps everyone trust the news.' }] },
  // 🌟 celebrity
  c_criticreply: { career: 'celebrity', city: 'lahore', title: 'The critic and the camera', icon: '🤖', rank: 0, fame: 25, love: 8, coins: 80,
    steps: [{ kind: 'talk', npc: 'beep3', at: 'studio', text: 'BEEP-3 has criticised your charity film on Banana News', say: 'Your film was too sugary, says my review! I might be wrong about one fact. How will you reply: kindly, with evidence, and without insulting anyone?' },
      { kind: 'interview', data: { case: 'press' }, text: 'Give a calm, thoughtful reply on air', where: 'studio' },
      { kind: 'game', scene: 'sign', data: {}, text: 'Make a positive message for the next broadcast', where: 'studio' }] },
  c_news: { career: 'celebrity', city: 'lahore', title: 'Overnight star', icon: '🗞️', rank: 0, fame: 20, love: 5, coins: 60,
    steps: [{ kind: 'goto', place: 'studio', text: 'Banana News wants to interview you! Go to the TV studio' },
      { kind: 'interview', data: { case: 'press' }, text: 'Answer Penny Peel’s questions (be kind, funny or mysterious)', where: 'studio' }] },
  c_dance: { career: 'celebrity', city: 'lahore', title: 'Film City dance number', icon: '💃', rank: 0, fame: 30, love: 8, coins: 80,
    steps: [{ kind: 'goto', place: 'studio', text: 'Shoot the big dance scene at the studio' },
      { kind: 'game', scene: 'dance', data: {}, text: 'Dance to the dhol beat!', where: 'studio' }] },
  c_cooking: { career: 'celebrity', city: 'lahore', title: 'TV cooking show', icon: '📺', rank: 1, fame: 30, love: 10, coins: 80,
    steps: [{ kind: 'goto', place: 'studio', text: 'You’re a guest on the cooking show!' },
      { kind: 'game', scene: 'cook', data: { dish: 'chaat' }, text: 'Make chaat live on TV', where: 'studio' }] },
  c_cricket: { career: 'celebrity', city: 'lahore', title: 'Celebrity cricket for charity', icon: '🏏', rank: 1, fame: 40, love: 12, coins: 100,
    steps: [{ kind: 'goto', place: 'stadium', text: 'Play in the charity match at the stadium' },
      { kind: 'game', scene: 'cricket', data: { level: 4 }, text: 'Play the charity match', where: 'stadium' },
      { kind: 'game', scene: 'sign', data: {}, text: 'Sign autographs for the fans', where: 'stadium' }] },
  // 🏛️ mayor
  m_election: { career: 'mayor', city: 'lahore', title: 'Election day', icon: '🗳️', rank: 0, fame: 30, love: 10, coins: 100,
    steps: [{ kind: 'goto', place: 'townhall', text: 'Go to the town hall to stand for mayor' },
      { kind: 'interview', data: { case: 'debate' }, text: 'The friendly city quiz debate', where: 'townhall' },
      { kind: 'game', scene: 'votes', data: {}, text: 'Count the votes!', where: 'townhall' }] },
  m_green: { career: 'mayor', city: 'lahore', title: 'Green Lahore', icon: '🌳', rank: 1, fame: 30, love: 15, coins: 100,
    steps: [{ kind: 'goto', place: 'canal', text: 'Summer is hot! Go to Canal Road' },
      { kind: 'game', scene: 'plant', data: {}, text: 'Plant shady trees along the canal', where: 'canal' }] },
  m_market: { career: 'mayor', city: 'lahore', title: 'The night food market', icon: '🏮', rank: 1, fame: 30, love: 15, coins: 100,
    steps: [{ kind: 'goto', place: 'food', text: 'Plan a night market on Food Street' },
      { kind: 'game', scene: 'market', data: {}, text: 'Place the stalls, lights and bins', where: 'food' }] },
  m_parliament: { career: 'mayor', city: 'lahore', title: 'A call from Parliament', icon: '🏛️', rank: 1, fame: 40, love: 20, coins: 160,
    steps: [{ kind: 'talk', npc: 'samira', at: 'townhall', text: 'Your secretary has news from the Prime Minister', say: 'Mayor, the Prime Minister’s office has invited you to a friendly Parliament round-table about Lahore. How would you like to travel?', choices: [
        { text: 'Take the official black car with the city safety team', escort: 'official' },
        { text: 'Walk with neighbours and the safety team', escort: 'walking' },
      ] },
      { kind: 'interview', data: { case: 'debate' }, text: 'Share your ideas with the Prime Minister’s team', where: 'townhall' },
      { kind: 'game', scene: 'votes', data: {}, text: 'Let Lahore choose its first improvement', where: 'townhall' }] },
  m_citybudget: { career: 'mayor', city: 'lahore', title: 'A fair plan for Lahore', icon: '📊', rank: 1, fame: 35, love: 20, coins: 150,
    steps: [{ kind: 'talk', npc: 'samira', at: 'townhall', text: 'Your secretary has arranged a council meeting', say: 'The police and community teams are stretched. At the Council Forum, listen to residents, review the public ledger, and decide which services need support first.' },
      { kind: 'goto', place: 'dha_forum', text: 'Travel to the Garden Heights Council Forum and meet Dr. Amina' },
      { kind: 'interview', data: { case: 'debate' }, text: 'Hear different views and explain your funding priorities', where: 'dha_forum' },
      { kind: 'game', scene: 'votes', data: {}, text: 'Let the community vote on the first improvement', where: 'dha_forum' }] },
  m_publicrecords: { career: 'mayor', city: 'lahore', title: 'The missing festival funds', icon: '🧾', rank: 1, fame: 30, love: 18, coins: 130,
    steps: [{ kind: 'goto', place: 'dha_offices', text: 'Visit the council records office with an auditor' },
      { kind: 'interview', data: { case: 'debate' }, text: 'Compare the public ledger and ask for an independent review', where: 'dha_forum' },
      { kind: 'talk', npc: 'crinkle', at: 'dha_forum', text: 'Ask fictional Councillor Crinkle about the verified mismatch', say: 'I hid the receipt to look important. That was wrong. The independent review caught it, I’m returning the money, and I’ll help publish the full record.' },
      { kind: 'talk', npc: 'samira', at: 'townhall', text: 'Report the verified findings to Samira', say: 'Thank you for checking the records carefully. We will publish the findings and let an independent team decide what happened. Everyone deserves a fair hearing.' }] },
  m_keepyourword: { career: 'mayor', city: 'lahore', title: 'Say it, do it', icon: '🎭', rank: 1, fame: 20, love: 12, coins: 90,
    steps: [{ kind: 'talk', npc: 'felix', at: 'chowk', text: 'Felix says his actions did not match his promise to keep the square clean', say: 'I asked everyone to keep the Chowk tidy, but I dropped a wrapper myself. I’m sorry. Help me make a friendly reminder and organise a community tidy-up?' },
      { kind: 'game', scene: 'sign', data: {}, text: 'Create a kind reminder everyone can follow', where: 'townhall' }] },
  m_schoolroads: { career: 'mayor', city: 'lahore', title: 'Safer school journeys', icon: '🚸', rank: 1, fame: 25, love: 15, coins: 120,
    steps: [{ kind: 'talk', npc: 'samira', at: 'townhall', text: 'Hear a request from families', say: 'Families asked for safer crossings near school. Let’s listen, plan together and make a route everyone can use.' },
      { kind: 'game', scene: 'traffic', data: {}, text: 'Plan a calmer crossing for families', where: 'townhall' }] },
  c_safejourney: { career: 'citizen', city: 'lahore', title: 'A safer trip across town', icon: '🚗', rank: 0, fame: 15, love: 8, coins: 60,
    steps: [{ kind: 'talk', npc: 'mangobot', at: 'townhall', text: 'Get your community-driver route from Mayor Mango Bot', say: 'Welcome, Community Driver! Choose a route, watch the signs and give people space at crossings. I’ll keep routine council work moving while you practise.' },
      { kind: 'game', scene: 'traffic', data: { lesson: 'safe-crossing' }, text: 'Practise letting one road go at a time', where: 'townhall' },
      { kind: 'talk', npc: 'mangobot', at: 'townhall', text: 'Report back to Mayor Mango Bot and review the safe route', say: 'Great careful driving! Remember: slow down near people, obey signs and pull over somewhere safe when an officer signals. A safe stop is always the right choice.' }] },
  c_rooftoprescue: { career: 'citizen', city: 'lahore', title: 'Rooftop rescue team', icon: '🚁', rank: 0, fame: 20, love: 10, coins: 75,
    steps: [{ kind: 'talk', npc: 'mangobot', at: 'townhall', text: 'Brief Mayor Mango Bot before the rescue flight', say: 'The community rescue helicopter is ready for a friendly rooftop pickup. Follow the marked route, collect everyone calmly and return to the helipad.' },
      { kind: 'game', scene: 'helicopter', data: {}, text: 'Fly the calm rooftop rescue route', where: 'rescuepad' },
      { kind: 'talk', npc: 'mangobot', at: 'townhall', text: 'Report all neighbours safely back to the community desk', say: 'Everyone is safe! The rescue crew thanks you for a careful flight and a gentle landing.' }] },
  m_kindmessages: { career: 'mayor', city: 'lahore', title: 'Kind messages, safer phones', icon: '📱', rank: 1, fame: 25, love: 15, coins: 120,
    steps: [{ kind: 'talk', npc: 'samira', at: 'townhall', text: 'A phone call asks for a public information campaign', say: 'Officer Hina has reported confusing messages going around. We will remind everyone to pause, keep private details private, and ask a trusted grown-up for help.' },
      { kind: 'game', scene: 'sign', data: {}, text: 'Make a friendly public safety sign', where: 'townhall' }] },
};
export const missionsFor = (career, city) => Object.entries(MISSIONS).filter(([, m]) => m.career === career && m.city === city).map(([id, m]) => ({ id, ...m })).sort((a, b) => a.rank - b.rank);

export function careerState(s) { s.careers ||= {}; for (const id of Object.keys(CAREERS)) s.careers[id] ||= { rank: 0, done: [], active: null }; s.fame ||= 0; s.love ||= {}; return s; }
export const isOpen = (s, id, city) => CAREERS[id].open(careerState(s), city);
// a mission can start if its career is open, its rank is reached, it isn't done, and nothing else is running
export function canStart(s, mid) {
  const m = MISSIONS[mid]; if (!m) return false; careerState(s);
  const c = s.careers[m.career];
  return isOpen(s, m.career, m.city) && c.rank >= m.rank && !c.done.includes(mid) && !activeMission(s);
}
export const activeMission = s => { careerState(s); for (const [id, c] of Object.entries(s.careers)) if (c.active) return { career: id, ...c.active }; return null; };
export function start(s, mid) { if (!canStart(s, mid)) return false; const role = MISSIONS[mid].career; s.previousRole = s.activeRole || null; s.activeRole = role; s.careers[role].active = { id: mid, step: 0 }; return true; }
export function quit(s) { const a = activeMission(s); if (a) s.careers[a.career].active = null; return !!a; }
export const currentStep = s => { const a = activeMission(s); return a ? MISSIONS[a.id].steps[a.step] : null; };

// something happened in the world: { type: 'talk', npc } | { type: 'enter', door } | { type: 'mission', kind, id? }
// returns null, or { advanced, done, mission, rankUp } when the active mission moved on
export function onEvent(s, ev) {
  const a = activeMission(s); if (!a) return null;
  const m = MISSIONS[a.id], st = m.steps[a.step];
  const hit = (st.kind === 'talk' && ev.type === 'talk' && ev.npc === st.npc)
    || (st.kind === 'talk' && st.at && ev.type === 'enter' && ev.door === st.at)
    || (st.kind === 'goto' && ev.type === 'enter' && ev.door === st.place)
    || (st.kind === 'goto' && ev.type === 'near' && ev.place === st.place)
    || (['game', 'chase', 'interview', 'search'].includes(st.kind) && ev.type === 'mission' && ev.kind === st.kind && (!ev.scene || !st.scene || ev.scene === st.scene));
  if (!hit) return null;
  const c = s.careers[a.career];
  if (a.step + 1 < m.steps.length) { c.active.step++; return { advanced: true, done: false, mission: a.id, next: m.steps[a.step + 1] }; }
  // finished: rewards and maybe a promotion
  c.active = null; c.done.push(a.id);
  s.fame += m.fame || 0; s.love[m.city] = (s.love[m.city] || 0) + (m.love || 0);
  if (a.career === 'detective') s.solved = (s.solved || 0) + 1;
  const before = c.rank, ranks = CAREERS[a.career].ranks.length;
  c.rank = Math.min(ranks - 1, Math.max(c.rank, rankFor(a.career, c.done.length)));
  return { advanced: true, done: true, mission: a.id, rankUp: c.rank > before ? CAREERS[a.career].ranks[c.rank] : null, coins: m.coins || 0, fame: m.fame || 0 };
}
// promotions: police and detective every 2 missions, celebrity every 2, mayor straight after the election
export function rankFor(career, done) { return career === 'mayor' ? (done >= 1 ? 1 : 0) : Math.floor(done / 2); }
export const addFame = (s, n) => { careerState(s); s.fame += n; return s.fame; };
export const addLove = (s, city, n) => { careerState(s); s.love[city] = (s.love[city] || 0) + n; return s.love[city]; };
