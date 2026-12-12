import { Save } from '../core/Save.js';
import { Audio } from '../core/Audio.js';
import { UI, el, esc } from './UIManager.js';

// The Journal: a Friend Book, Dr. Peel's secret lab notes, and your Friendship Form.
const FRIENDS = [
  { id: 'peapod', icon: '🐰', name: 'Mrs. Peapod', where: 'The street · Level 1', desc: 'A kind grandma bunny who sells vegetables. Loves apples and hugs.' },
  { id: 'zippy', icon: '🏃', name: 'Zippy', where: 'The street · Level 1', desc: 'The fastest paws on the street, and a very good sport.' },
  { id: 'buddy', icon: '💛', name: 'Your best buddy', where: 'Whispering Forest · Level 2', desc: 'Your best friend in the whole world. Never skips a snack.' },
  { id: 'kit', icon: '🦊', name: 'Kit', where: 'Whispering Forest · Level 2', desc: 'A sleepy fox cub with a super sniffer.' },
  { id: 'shell', icon: '🐢', name: 'Grandma Shell', where: 'Sunny Shore · Level 3', desc: 'A wise old sea turtle with 100 grandbabies.' },
  { id: 'pinchy', icon: '🦀', name: 'Pinchy', where: 'Sunny Shore · Level 3', desc: 'Lived in a sandcastle. Loves digging for treasure.' },
  { id: 'gully', icon: '🐦', name: 'Gully', where: 'Sunny Shore · Level 3', desc: 'The gnarliest surfing gull on the shore.' },
  { id: 'hoot', icon: '🦉', name: 'Professor Hoot', where: 'Starlight Mountain · Level 4', desc: 'Knows every star by name.' },
  { id: 'hootie', icon: '🦉', name: 'Hootie', where: 'Starlight Mountain · Level 4', desc: "Professor Hoot's granddaughter. Glows in the dark!" },
  { id: 'peel', icon: '🧑‍🔬', name: 'Dr. Peel', where: 'Home Sweet Lab · Level 5', desc: 'A sleepy scientist with a big heart. Was only trying to help Pip.' },
  { id: 'pip', icon: '🐹', name: 'Pip', where: 'Home Sweet Lab · Level 5', desc: "Dr. Peel's hamster. Wide awake now, thanks to you!" },
  { id: 'bunny', icon: '🐰', name: 'Clover', where: 'Home Sweet Lab · Level 5', desc: 'A shy little bunny you freed from a capsule.' },
  { id: 'bean', icon: '🐶', name: 'Bean', where: 'Home Sweet Lab · Level 5', desc: 'A wiggly puppy who barks to warn you of danger.' },
  { id: 'zorgax', icon: '👽', name: 'ZORGAX', where: 'Out of nowhere · Level 2 or 3', desc: 'A scary space alien who kidnaps pets. You blasted him back to space with your Banana Blaster!', desc2: 'Not scary at all! The Gloom Crown was controlling him. Now he is your friend, and he gives the BEST hugs. 💚' },
  { id: 'blip', icon: '👾', name: 'Blip', where: "Zorgax's UFO", desc: 'A tiny baby alien who escaped the UFO. Says "bleep!" and loves coins.' },
  { id: 'sparkle', icon: '🦄', name: 'Sparkle', where: 'Whispering Forest · Level 2', desc: 'A rainbow unicorn from a secret glade. Her Horn Beam hits super hard!' },
  { id: 'coral', icon: '🦄', name: 'Coral', where: 'Sunny Shore · Level 3', desc: 'A sea-unicorn with a seashell horn. Her Rainbow Shield recharges super fast!' },
  { id: 'moonbeam', icon: '🦄', name: 'Moonbeam', where: 'Starlight Mountain · Level 4', desc: 'A starry unicorn who glows at night. Her Healing Glow is the strongest!' },
  { id: 'fish', icon: '🐠', name: 'Bubbles', where: 'Home Sweet Lab · Level 5', desc: 'A goldfish who says "blub" a lot.' },
  { id: 'glim', icon: '👽', name: 'Princess Glim', where: 'The Moon · Level 6', desc: 'A tiny pink princess from Planet Bloop. Brave, bouncy, and loves the word "sparkly".' },
  { id: 'nana', icon: '🐰', name: 'Nana Mochi', where: 'The Moon · Level 6', desc: 'The oldest Moon Bunny. Bakes moon-cheese cookies.' },
  { id: 'moonkid', icon: '🐇', name: 'Mochi', where: 'The Moon · Level 6', desc: 'A little Moon Bunny who does super-moon-jumps. Boing!' },
  { id: 'wibble', icon: '🟢', name: 'Chief Wibble', where: 'Planet Bloop · Level 7', desc: 'The chief of the jelly Wobblers. Says "bloop" when happy.' },
  { id: 'wobble', icon: '🟣', name: 'Wobble', where: 'Planet Bloop · Level 7', desc: 'A purple Wobbler you freed from a gloom cage. Can wobble for hours.' },
  { id: 'jiggle', icon: '🟠', name: 'Jiggle', where: 'Planet Bloop · Level 7', desc: 'An orange Wobbler who loves strawberry pond-water.' },
  { id: 'king', icon: '👑', name: 'King Bloop', where: 'Gloom Mothership · Level 8', desc: "Glim's dad, the jolly jelly king. Was locked in a cell until you freed him." },
  { id: 'twinkle', icon: '⭐', name: 'Twinkle', where: 'Gloom Mothership · Level 8', desc: 'A lonely little star the crown kept in a jar. Now she lights your way!' },
  { id: 'mortar', icon: '🦫', name: 'Master Mortar', where: 'Cubehaven Meadow · Level 9', desc: 'The chief builder of Cubehaven. Has a trowel for every occasion. Says "butter my bricks!"' },
  { id: 'pixel', icon: '🤖', name: 'Pixel', where: 'Cubehaven Meadow · Level 9', desc: 'Helper-Bot model 3000. You dug him out of the rubble. Happiness meter: always 100%.' },
  { id: 'ruby', icon: '🐹', name: 'Ruby', where: 'Glimmer Caves · Level 10', desc: 'The best miner in Cubehaven, and the proudest mole mum. Can dig in the dark.' },
  { id: 'gust', icon: '🐧', name: 'Captain Gust', where: 'Sky Islands · Level 11', desc: 'A puffin sky pilot. Says "ahoy" to everybody, even clouds.' },
  { id: 'sandy', icon: '🐫', name: 'Sandy', where: 'Sunstone Ruins · Level 12', desc: 'Guardian of the Sunstone Ruins. Very good at carrying things. And at being brave.' },
  { id: 'grumblock', icon: '🗿', name: 'Grumblock', where: "Grumblock's Fortress · Level 13", desc: 'A rock giant who only wanted to build. Now he is the gentlest builder in Cubehaven. Still drops a few blocks. 💖' },
];

const RALLY_WORLDS = [['meadow', '🍌', 'Banana Meadow'], ['desert', '🏜️', 'Dune Desert'], ['snow', '❄️', 'Frosty Peaks'], ['moon', '🌙', 'Moon Base'], ['jungle', '🌴', 'Jungle Vines'], ['volcano', '🌋', 'Volcano Valley']];

export const NOTES = {
  1: "Lab Note #1. Pip slept ALL day again. The vet says nothing is wrong, but my little friend is so, so tired. I will find a cure. — Dr. P.",
  2: "Lab Note #2. Nature has magic! The forest moss grows when I hum to it. If I put that magic into a capsule… maybe it can help Pip wake up.",
  3: "Lab Note #3. The capsules give animals POWERS: Earth, Wind, Water, Space. But the cure needs all four, mixed in the right order. Nobody can hold all four… yet.",
  4: "Lab Note #4. I'm sorry, little ones in the capsules. I was too sad to think straight, and I keep falling asleep at my desk. Pip, I miss our walks.",
  5: "Lab Note #5. Note to self: if anyone ever has all four powers, ASK FOR HELP. Don't keep friends in capsules. Friends work better than bolts. 💛",
  6: "Glim's Diary #1. I flew all the way to Earth in a tiny pod to find help. The banana hero said YES straight away! I think I have a new best friend. 💗",
  7: "Glim's Diary #2. When I was little, Twinkle the star sang me to sleep every night. Then the crown took her away. I hope she is okay up there…",
  9: "Builder's Note #1. Every great house starts with one block. Then another. Then another. That's the whole secret! — Master M.",
  10: "Builder's Note #2. Dark places are only scary until somebody brings a lamp. Be the one who brings the lamp. 🏮",
  11: "Builder's Note #3. A bridge is just a promise made of planks: 'I will meet you on the other side.' 🌉",
  12: "Builder's Note #4. If your plan gets stuck, pull the lever and start again. Starting again is not losing. It's learning!",
  13: "Builder's Note #5. Grumblock once dropped 11 blocks in a row. On the 12th try, it stayed. Mistakes can be fixed. We rebuild together. 🧱💖",
  8: "Glim's Diary #3. Daddy says the Gloom Crown was once just a lonely space rock that nobody played with. Maybe being grumpy is just being lonely? 🤔",
};

export function openJournal(onClose) {
  const node = el(`<div class="screen overlay"><div class="panel has-close journal"><button class="close-x" aria-label="Close">✕</button><h2>📖 Journal</h2>
    <div class="seg tabs"><button data-tab="friends" class="sel">👫 Friends</button><button data-tab="notes">📜 Lab notes</button><button data-tab="form">📝 My form</button></div>
    <div class="jbody"></div></div></div>`);
  const body = node.querySelector('.jbody');
  const s = Save.data;
  const met = id => s.friends.includes(id) || ((id === 'peapod' || id === 'zippy') && s.levelsDone.includes(1));
  const buddyName = s.hero?.type === 'chicken' ? 'Quimi' : 'Qaimi';

  const tabs = {
    friends: () => {
      const A = s.alien || {};
      const trophy = A.beaten ? `<div class="note-card" style="background:#E8FFE0"><b>🏆 Alien Defender</b><p style="font-style:normal">You beat ZORGAX ${A.wins} time${A.wins > 1 ? 's' : ''}! ${A.best === 0 ? 'Without getting knocked over once! 🌟' : ''}</p></div>` : '';
      const n = FRIENDS.filter(f => met(f.id)).length;
      const R = s.rally || {};
      const rally = R.runs ? `<div class="note-card" style="background:#FFF4D6"><b>🏁 Rally records</b><p style="font-style:normal">${RALLY_WORLDS.map(([id, ico, nm]) => (R.worlds || []).includes(id) ? `${ico} ${nm}: <b>${Math.round(R.best?.[id] || 0)} m</b>` : `🔒 ${nm}`).join('<br>')}<br>🛣️ Total: ${(R.totalM / 1000 || 0).toFixed(1)} km · 🤸 Flips: ${R.flips || 0} · 🚗 Runs: ${R.runs}</p></div>` : '';
      return trophy + rally +`<p class="center muted">You have met ${n} of ${FRIENDS.length} friends!</p><div class="fgrid">` + FRIENDS.map(f => met(f.id)
        ? `<div class="fcard"><span class="ico">${f.icon}</span><b>${esc(f.id === 'buddy' ? buddyName : f.name)}</b><small>${esc(f.where)}</small><p>${esc(f.desc2 && s.chapter2Done ? f.desc2 : f.desc)}</p></div>`
        : `<div class="fcard locked"><span class="ico">❔</span><b>???</b><small>${esc(f.where)}</small></div>`).join('') + '</div>';
    },
    notes: () => {
      const total = s.levelUnlocked >= 9 ? 13 : s.levelUnlocked >= 6 ? 8 : 5;
      const shards = (s.shards || []).length;
      const heart = s.levelUnlocked >= 9 ? `<div class="note-card" style="background:#FFE8F4"><b>💖 Builder's Heart shards: ${shards} / 4</b><p style="font-style:normal">${'💖'.repeat(shards)}${'🤍'.repeat(Math.max(0, 4 - shards))}</p></div>` : '';
      return heart + `<p class="center muted">One secret note is hidden in every level. Found: ${s.notes.length} / ${total}</p>` + Array.from({ length: total }, (_, i) => i + 1).map(n => s.notes.includes(n)
        ? `<div class="note-card"><b>${n > 8 ? '📐' : n > 5 ? '💗' : '📜'} Level ${n}</b><p>${esc(NOTES[n])}</p></div>`
        : `<div class="note-card locked"><b>🔒 Level ${n}</b><p>Still hidden somewhere in Level ${n}… look up high, or even underwater!</p></div>`).join('');
    },
    form: () => {
      const f = s.form || {};
      if (!f.food) return `<p class="center" style="margin-top:24px">Meet your new best friend in the 🌲 Whispering Forest to fill in your Friendship Form!</p>`;
      const row = (k, v) => `<div class="stat"><span>${k}</span><span>${esc(v)}</span></div>`;
      return `<div class="form-card">${row('😺 Name', s.hero?.name || '')}${row('🎂 Age', f.age)}${row('🍽️ Favourite food', f.food)}${row('🥤 Favourite drink', f.drink)}${row('🎨 Favourite colour', f.color)}${row('💬 Catchphrase', f.catchphrase)}</div><p class="center muted">${esc(buddyName)} keeps this form forever! 💛</p>`;
    },
  };
  const show = tab => {
    node.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('sel', b.dataset.tab === tab));
    body.innerHTML = tabs[tab]();
  };
  node.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('close-x')) { Audio.sfx('boop'); UI.close(node); onClose?.(); return; }
    if (b.dataset.tab) { Audio.sfx('pop'); show(b.dataset.tab); }
  });
  show('friends');
  UI.overlay(node);
}
