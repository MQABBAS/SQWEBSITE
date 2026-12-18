// 🏛️ The Mayor's job never runs out. Two kinds of work:
//  1. Story missions: a season in office. Every one has a real difficulty: a tiny budget, a power
//     cut, a flood, a builder who wants the park, an upset market, a rumour on TV, a minister who
//     says no… You listen, choose wisely and fix it. Big meetings (press: true) bring Banana News
//     with a reporter and a camera operator, and your guards keep them at a polite distance.
//  2. The 📋 City Desk: three small problems a day (a pothole, a lost puppy, a broken swing…),
//     repeatable, so the Mayor always has something to do.
// Pure data and rules: Careers.js merges these, and Node can test them.

const M = (o) => ({ career: 'mayor', city: 'lahore', rank: 1, fame: 30, love: 15, coins: 120, ...o });

export const MAYOR_MISSIONS = {
  m_keys: M({ title: 'The keys to Jasmine Hills', icon: '🗝️', fame: 20, love: 10, coins: 80,
    steps: [{ kind: 'talk', npc: 'sultan', at: 'jgate', text: 'Go to the new Jasmine Hills gate and meet Guard Sultan 🌴', say: 'Salute, Mayor! 🫡 Welcome to Jasmine Hills. Your new home, the Mayor’s Residence, is just inside on the left. And the City Assembly is where all the big meetings happen!' },
      { kind: 'goto', place: 'mayorhouse', text: 'Walk to the Mayor’s Residence 🏡' },
      { kind: 'talk', npc: 'rubina', at: 'assembly', text: 'Meet Councillor Rubina at the City Assembly Hall 🏛️', say: 'Welcome, Mayor! I look after the city’s money. Be warned: the budget is tiny, Councillor Mango is grumpy, and Banana News is EVERYWHERE. Good luck!' }] }),
  m_assembly: M({ title: 'Your first Assembly meeting', icon: '🏛️', after: 'm_keys',
    steps: [{ kind: 'goto', place: 'assembly', text: 'The councillors are waiting at the Assembly Hall', press: true },
      { kind: 'interview', data: { case: 'council' }, text: 'Lead the meeting: everybody wants something different!', where: 'assembly', press: true },
      { kind: 'talk', npc: 'mango', at: 'assembly', text: 'Councillor Mango wants a word…', say: 'Hmph! Beginner’s luck, Mayor. But… that was a fair plan. I’ll be watching you!' }] }),
  m_budget: M({ title: 'The tiny budget', icon: '💸', after: 'm_assembly',
    steps: [{ kind: 'talk', npc: 'rubina', at: 'assembly', text: 'Councillor Rubina has bad news about the budget', say: 'Mayor, the city money box has only enough for ONE big project this year. Everyone wants theirs first. You must choose wisely!' },
      { kind: 'interview', data: { case: 'budget' }, text: 'Choose what the city needs most', where: 'assembly' },
      { kind: 'game', scene: 'votes', data: {}, text: 'The Assembly votes on your plan: count the votes!', where: 'assembly', press: true }] }),
  m_park: M({ title: 'Save Jasmine Park', icon: '🌳', after: 'm_keys',
    steps: [{ kind: 'talk', npc: 'jamal', at: 'jmall', text: 'Seth Jamal the builder wants to see you at Jasmine Mall', say: 'Mayor! I want to build a GIANT shiny tower… right on top of Jasmine Park! Think of the money! What do you say?' },
      { kind: 'interview', data: { case: 'tycoon' }, text: 'Seth Jamal and the park: a tricky meeting', where: 'jmall', press: true },
      { kind: 'game', scene: 'plant', data: {}, text: 'Plant new trees in the park so everyone can enjoy it', where: 'convention' },
      { kind: 'talk', npc: 'zoya', at: 'clubhouse', text: 'Tell Zoya at the Jasmine Club the park is safe', say: 'The park stays green, and it’s open for every child in Lahore? Mayor, you’re a hero! 🌸' }] }),
  m_powercut: M({ title: 'Lights out!', icon: '💡', after: 'm_keys',
    steps: [{ kind: 'talk', npc: 'imran', at: 'jgate', text: 'A power cut! Find Engineer Imran at the main gate', say: 'Mayor! A storm knocked out the cooling pipes at the power station, and half the city is dark. I need a steady hand!' },
      { kind: 'game', scene: 'pipes', data: {}, text: 'Fix the cooling pipes so the power comes back', where: 'jgate' },
      { kind: 'interview', data: { case: 'powercut' }, text: 'Banana News wants answers about the power cut', where: 'assembly', press: true }] }),
  m_protest: M({ title: 'The market is upset', icon: '📢', after: 'm_budget',
    steps: [{ kind: 'goto', place: 'bangles', text: 'Shopkeepers are marching in Anarkali! Go and listen' },
      { kind: 'interview', data: { case: 'protest' }, text: 'Listen to the shopkeepers and find a fair answer', where: 'bangles', press: true },
      { kind: 'game', scene: 'market', data: {}, text: 'Plan a better market layout together', where: 'food' },
      { kind: 'talk', npc: 'rukhsana', at: 'bangles', text: 'Tell Auntie Rukhsana the new plan', say: 'A mayor who LISTENS! Shukriya, beta. Come back for free bangles any time!' }] }),
  m_flood: M({ title: 'Monsoon flood', icon: '🌧️', fame: 40, love: 20, coins: 150, after: 'm_powercut',
    steps: [{ kind: 'goto', place: 'canal', text: 'The canal is overflowing in the monsoon rain! Hurry to Canal Road' },
      { kind: 'game', scene: 'traffic', data: {}, text: 'Send the traffic away from the flooded road', where: 'canal' },
      { kind: 'search', data: { set: 'flood' }, text: 'Find the sandbags, pumps and boots in the store', where: 'canal' },
      { kind: 'interview', data: { case: 'flood' }, text: 'Tell the city what to do (Banana News is live!)', where: 'townhall', press: true }] }),
  m_rumour: M({ title: 'The rumour on TV', icon: '📺', after: 'm_assembly',
    steps: [{ kind: 'goto', place: 'studio', text: 'Councillor Mango said on TV that you “stole the city’s mangoes”! Go to the TV studio', press: true },
      { kind: 'interview', data: { case: 'rumour' }, text: 'Stay calm and tell the truth on live TV', where: 'studio', press: true },
      { kind: 'talk', npc: 'mango', at: 'assembly', text: 'Have a quiet word with Councillor Mango', say: 'The mangoes were… in MY fridge. Oops. I’m sorry, Mayor. That was silly of me. Friends?' }] }),
  m_school: M({ title: 'A school for everyone', icon: '🏫', after: 'm_budget',
    steps: [{ kind: 'talk', npc: 'bushra', at: 'jmall', text: 'Principal Bushra is waiting near Jasmine Mall', say: 'Mayor, the old school roof leaks and the classrooms are packed. The children deserve a bright new school!' },
      { kind: 'interview', data: { case: 'schoolplan' }, text: 'Plan the new school with Principal Bushra', where: 'jmall' },
      { kind: 'game', scene: 'sign', data: {}, text: 'Sign the building papers (and some autographs for the kids)', where: 'assembly', press: true }] }),
  m_heat: M({ title: 'The heatwave', icon: '🥵', after: 'm_powercut',
    steps: [{ kind: 'talk', npc: 'nadia', at: 'convention', text: 'Dr Nadia is worried about the heatwave', say: 'Mayor, it’s 45 degrees! People need shade, cold water and somewhere cool to rest. Quickly!' },
      { kind: 'game', scene: 'plant', data: {}, text: 'Plant shady trees along Canal Road', where: 'canal' },
      { kind: 'interview', data: { case: 'heat' }, text: 'Make a heatwave plan for the whole city', where: 'convention', press: true }] }),
  m_traffic: M({ title: 'The great rickshaw jam', icon: '🛺', after: 'm_keys',
    steps: [{ kind: 'goto', place: 'stand', text: 'Mall Road is stuck in a giant jam! Go to the rickshaw stand' },
      { kind: 'game', scene: 'traffic', data: {}, text: 'Untangle the traffic with your whistle', where: 'stand' },
      { kind: 'interview', data: { case: 'buslanes' }, text: 'How do we stop jams for good?', where: 'stand', press: true }] }),
  m_lake: M({ title: 'Clean Jasmine Lake', icon: '🦆', after: 'm_park',
    steps: [{ kind: 'goto', place: 'jboats', text: 'Rubbish is floating on Jasmine Lake. Go to the boat club' },
      { kind: 'search', data: { set: 'lake' }, text: 'Find the rubbish and the poor tangled duck', where: 'jboats' },
      { kind: 'game', scene: 'boats', data: {}, text: 'Celebrate the clean lake with a boat race!', where: 'jboats' },
      { kind: 'talk', npc: 'zoya', at: 'clubhouse', text: 'Ask Zoya to start a “Keep it clean” club', say: 'A lake club for everyone, every Saturday? Count me in! 🦆' }] }),
  m_lights: M({ title: 'Lights fail at the final', icon: '🏟️', after: 'm_powercut',
    steps: [{ kind: 'goto', place: 'stadium', text: 'The stadium lights went out before the big final! Go to the stadium', press: true },
      { kind: 'search', data: { set: 'fuse' }, text: 'Find the fuse box, the torch and the spare bulbs', where: 'stadium' },
      { kind: 'game', scene: 'cricket', data: { level: 3 }, text: 'Lights on! Play in the friendly opening match', where: 'stadium' }] }),
  m_gates: M({ title: 'Open gates day', icon: '🚧', after: 'm_park',
    steps: [{ kind: 'talk', npc: 'sultan', at: 'jgate', text: 'Some residents want to keep everyone else out. Talk to Guard Sultan', say: 'Mayor, a few residents want the gates CLOSED to visitors. But the parks and the lake belong to the whole city… What shall we do?' },
      { kind: 'interview', data: { case: 'gates' }, text: 'Decide what is fair for everyone', where: 'assembly', press: true },
      { kind: 'talk', npc: 'zoya', at: 'clubhouse', text: 'Ask Zoya to help with a welcome picnic', say: 'An Open Gates picnic! Everyone from the Walled City to Jasmine Hills, together. I’ll bring the samosas!' }] }),
  m_funds: M({ title: 'The Minister says no', icon: '🎩', fame: 40, love: 15, coins: 160, after: 'm_school',
    steps: [{ kind: 'talk', npc: 'qadir', at: 'assembly', text: 'Minister Qadir has news about the school money', say: 'Mayor, I’m sorry. There is no money for your school this year. Unless… you can show me the whole city wants it.' },
      { kind: 'interview', data: { case: 'funds' }, text: 'How can you raise the money honestly?', where: 'assembly', press: true },
      { kind: 'game', scene: 'talent', data: {}, text: 'Host a charity talent night for the school', where: 'talent' },
      { kind: 'talk', npc: 'qadir', at: 'convention', text: 'Show Minister Qadir what the city raised', say: 'The whole city came together for one school! How can I say no? The rest of the money is yours, Mayor.' }] }),
  m_zoo: M({ title: 'A sick giraffe', icon: '🦒', after: 'm_heat',
    steps: [{ kind: 'talk', npc: 'nadia', at: 'convention', text: 'Dr Nadia heard the zoo’s giraffe is poorly', say: 'I’m a people doctor, but I know a great animal vet. Let’s go to the zoo together, Mayor!' },
      { kind: 'game', scene: 'zoo', data: {}, text: 'Help the zookeeper check on all the animals', where: 'zoo' },
      { kind: 'interview', data: { case: 'zoovet' }, text: 'Plan a new animal hospital', where: 'zoo' }] }),
  m_summit: M({ title: 'The Twin Cities Summit', icon: '🤝', fame: 50, love: 20, coins: 200, after: 'm_funds',
    steps: [{ kind: 'talk', npc: 'qadir', at: 'convention', text: 'Mayors from other cities are visiting! Meet Minister Qadir at the Convention Centre', say: 'Today mayors from far-away cities come to Lahore. The whole world is watching, Mayor. No pressure!', press: true },
      { kind: 'interview', data: { case: 'summit' }, text: 'Lead the summit: friendship, trade and kites', where: 'convention', press: true },
      { kind: 'game', scene: 'sign', data: {}, text: 'Sign the friendship pact with every visiting mayor', where: 'convention', press: true }] }),
  m_year: M({ title: 'Mayor of the Year', icon: '🏆', fame: 80, love: 30, coins: 300, after: 'm_summit',
    steps: [{ kind: 'goto', place: 'convention', text: 'Banana News invited you to the big awards night', press: true },
      { kind: 'interview', data: { case: 'year' }, text: 'Answer Penny Peel’s questions on stage', where: 'convention', press: true },
      { kind: 'talk', npc: 'mango', at: 'assembly', text: 'Councillor Mango has something to say', say: 'I voted for you, Mayor. Don’t tell anyone. …Okay, tell everyone. You earned it! 🥭🏆' }] }),
};

// 📋 the City Desk: small problems, three a day, done as often as you like
const D = (id, o) => [id, { career: 'mayor', city: 'lahore', rank: 1, fame: 6, love: 5, coins: 40, desk: true, repeat: true, ...o }];
export const DESK = Object.fromEntries([
  D('desk_pothole', { title: 'A huge pothole on Mall Road', icon: '🕳️', steps: [{ kind: 'goto', place: 'hotel', text: 'A rickshaw fell into a pothole near the hotel! Go and see' }, { kind: 'game', scene: 'traffic', data: {}, text: 'Direct the traffic while the crew fixes the road', where: 'hotel' }] }),
  D('desk_puppy', { title: 'Lost puppy at the mall', icon: '🐶', steps: [{ kind: 'goto', place: 'jmall', text: 'A puppy is lost in Jasmine Mall!' }, { kind: 'search', data: { set: 'puppy' }, text: 'Find the puppy and its little red lead', where: 'jmall' }] }),
  D('desk_swing', { title: 'The broken swing', icon: '🛝', steps: [{ kind: 'goto', place: 'funpark', text: 'Kids say a swing broke at the fun park' }, { kind: 'search', data: { set: 'tools' }, text: 'Find the tools to fix it safely', where: 'funpark' }] }),
  D('desk_rubbish', { title: 'Rubbish after the cricket', icon: '🗑️', steps: [{ kind: 'goto', place: 'cricket', text: 'The park cricket ground is messy after a big match' }, { kind: 'search', data: { set: 'litter' }, text: 'Pick up the litter and the lost cricket ball', where: 'cricket' }] }),
  D('desk_leak', { title: 'Fountain leak at Shalimar', icon: '⛲', steps: [{ kind: 'goto', place: 'shalimar', text: 'A fountain at Shalimar is spraying everybody!' }, { kind: 'game', scene: 'pipes', data: {}, text: 'Fix the leaky pipes', where: 'shalimar' }] }),
  D('desk_noise', { title: 'Too much noise at night', icon: '🥁', steps: [{ kind: 'goto', place: 'food', text: 'Neighbours near Food Street can’t sleep' }, { kind: 'interview', data: { case: 'noise' }, text: 'Find a kind answer for everyone', where: 'food' }] }),
  D('desk_cats', { title: 'Cats need a shelter', icon: '🐱', steps: [{ kind: 'goto', place: 'bangles', text: 'Stray kittens are hiding under the bazaar stalls' }, { kind: 'interview', data: { case: 'cats' }, text: 'Plan a cosy cat shelter', where: 'bangles' }] }),
  D('desk_shade', { title: 'No shade at the bus stop', icon: '⛱️', steps: [{ kind: 'goto', place: 'm_minar', text: 'People are baking in the sun at Minar Station' }, { kind: 'game', scene: 'plant', data: {}, text: 'Plant trees for shade', where: 'm_minar' }] }),
  D('desk_kite', { title: 'A kite on the wires', icon: '🪁', steps: [{ kind: 'goto', place: 'kites', text: 'A kite is stuck on the electric wires!' }, { kind: 'interview', data: { case: 'kitewire' }, text: 'Keep everyone safe and get it down', where: 'kites' }] }),
  D('desk_books', { title: 'The library needs books', icon: '📚', steps: [{ kind: 'goto', place: 'books', text: 'The old book bazaar wants to give books to schools' }, { kind: 'game', scene: 'sign', data: {}, text: 'Sign the thank-you cards for every donor', where: 'books' }] }),
  D('desk_market', { title: 'Market stalls in a muddle', icon: '🏮', steps: [{ kind: 'goto', place: 'food', text: 'Food Street stalls are blocking the path' }, { kind: 'game', scene: 'market', data: {}, text: 'Lay the stalls out neatly', where: 'food' }] }),
  D('desk_press', { title: 'Weekly press conference', icon: '🎤', steps: [{ kind: 'goto', place: 'assembly', text: 'Banana News wants the weekly update', press: true }, { kind: 'interview', data: { case: 'weekly' }, text: 'Answer the reporters’ questions', where: 'assembly', press: true }] }),
].map(([id, m]) => [id, m]));

// three desk jobs for a given day, the same all day (day = days since 2026-01-01)
export function deskToday(day) {
  const ids = Object.keys(DESK), out = [];
  let s = (day * 2654435761) >>> 0;
  while (out.length < 3) { s = (s * 1103515245 + 12345) >>> 0; const id = ids[s % ids.length]; if (!out.includes(id)) out.push(id); }
  return out;
}
export const dayNumber = (now = Date.now()) => Math.floor((now - Date.UTC(2026, 0, 1)) / 86400000);
