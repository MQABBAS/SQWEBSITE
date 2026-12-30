// 🎮 Every game in Cats & Bananas: Party World. The hub, the unlock and Game Center all read
// from this list, so adding a game means adding one entry here (plus its scene in main.js).
//
// scene:     the scene name registered in main.js (null = coming soon)
// players:   [min, max] players on one device
// free:      true = fully free; 'part' = some free, rest in the Banana Island Pass
// board:     Game Center leaderboard id for the Pro best score (null = none)
// place:     where it lives in Banana World (the 📱 phone's Games app and map show it)
// isle:      which island the building is on (1 = Banana Island, 2 = Sunny Isle, 3 = Sky Port)
export const GAMES = [
  { id: 'story', place: "🌳 The Story Tree", name: 'Story Adventure', icon: '📖', scene: 'map', players: [1, 1], free: 'part', color: '#FFD84D',
    blurb: 'Escape the lab, save the colours of Planet Bloop and rebuild Cubehaven.', freeText: 'Chapter 1 free', board: null },
  { id: 'rally', place: "🏁 Hill Road", name: 'Hill Rally', icon: '🏁', scene: 'rally', players: [1, 1], free: 'part', color: '#8EC9FF',
    blurb: 'Drive over endless hills, do flips, upgrade your car.', freeText: '2 worlds & 2 cars free', board: 'cab.rally.best' },
  { id: 'build', place: "🧱 Builder's Yard", name: 'Build World', icon: '🧱', scene: 'build', players: [1, 1], free: 'part', color: '#9BE36B',
    blurb: 'Endless blocks. Build anything you can imagine.', freeText: 'Free to build', board: null },
  { id: 'dash', place: "🏃 Dash Track", name: 'Banana Dash', icon: '🏃', scene: 'dash', players: [1, 1], free: true, color: '#FFB35A',
    blurb: 'Run through Banana Meadow, Lahore Bazaar, the Moon and Cubehaven. Switch lanes, jump, grab coins. How far can you go?', board: 'cab.dash.best' },
  { id: 'blockpop', place: "🏠 My Home · games room", name: 'Block Pop', icon: '🧩', scene: 'blockpop', players: [1, 1], free: true, color: '#C9A7FF',
    blurb: 'Drag blocks onto the board and pop full lines. Pop 🍌 banana blocks for coins. A new puzzle every day.', board: 'cab.blockpop.best' },
  { id: 'party', place: "🏠 My Home · games room", name: 'Party Pack', icon: '🎉', scene: 'party', players: [1, 4], free: 'part', color: '#FF8FB1',
    blurb: 'Up to 4 friends on one device. Sumo, surfing, star catching and more.', freeText: '2 games free', board: null },
  { id: 'arcade', place: "🏠 My Home · arcade corner", name: 'Minigame Arcade', icon: '🕹️', scene: 'arcade', players: [1, 1], free: true, color: '#7FE3D3',
    blurb: 'Replay the story minigames and beat your best scores. New cabinets open as you play the story.', board: null },
  { id: 'doodle', place: "🏠 My Home · art studio", name: 'Doodle Lab', icon: '🎨', scene: 'doodle', players: [1, 1], free: 'part', color: '#FFE08A',
    blurb: 'Draw a car and drive it. Draw a hat and wear it.', freeText: 'Draw for free', board: null },
  { id: 'squishy', place: "🧸 Banana Island · Squishy Studio", name: 'Squishy Studio', icon: '🧸', scene: 'squishy', players: [1, 1], free: true, color: '#FFB3D1',
    blurb: 'Design or draw your own squishy, paint on it and dress it up with accessories, then press, poke and stretch it. Slow-rise, jelly and mega mush! Play dates, a photo booth, daily quests, share codes and a free mystery bag every day.', freeText: 'Free', board: null },
  // 🌴 Sunny Isle (across the bridge)
  { id: 'garden', place: "🏠 My Home · garden", name: 'Banana Garden', icon: '🌱', scene: 'garden', players: [1, 1], free: true, color: '#9BE36B', isle: 2,
    blurb: 'Plant magic seeds and watch them grow, even while you are away. Rain, snow and rainbows make Wet, Frozen, Golden and Rainbow fruit!', board: 'cab.garden.sale' },
  { id: 'bridge', place: "🌴 Sunny Isle · the gaps", name: 'Doodle Bridge', icon: '✏️', scene: 'bridge', players: [1, 1], free: 'part', color: '#8EC9FF', isle: 2,
    blurb: 'Draw bridges, ramps and bouncy lines, press GO, and your hero walks on whatever you drew. 24 levels from the Meadow to the Moon!', freeText: 'First world free', board: 'cab.bridge.stars' },
  { id: 'guess', place: "🏠 My Home · games room", name: 'Draw & Guess', icon: '🖍️', scene: 'guess', players: [2, 8], free: true, color: '#FF8FB1', isle: 2,
    blurb: 'A party for 2–8 on one device: the artist draws a secret word, everyone else shouts out guesses. Over 340 kid-friendly words!', freeText: 'Free', board: null },
  { id: 'obby', place: "🌴 Sunny Isle · Obby Park", name: 'Obby Maker', icon: '🏃', scene: 'obby', players: [1, 1], free: true, color: '#FFB35A', isle: 2,
    blurb: 'Build your own obstacle course with bouncy blocks, ice, lava and lifts. Beat it, then swap it with friends using a code. Or race 6 starter courses!', freeText: 'Free', board: 'cab.obby.best' },
  // 🐴 Pony Meadows (across the bridge from Sky Port)
  { id: 'stables', place: "🐴 Pony Meadows · Stables", name: 'Horse Stables', icon: '🐴', scene: 'stables', players: [1, 1], free: true, color: '#C98B4F', isle: 4,
    blurb: 'Look after your own pony: brush off the mud, wash it with bubbles, feed it apples and pick out its hooves. Dress it up with saddles, bows and braids, then go on trail rides, jump at the horse show and race your friends!', freeText: 'Free', board: null },
  { id: 'vet', place: "🐴 Pony Meadows · Pet Clinic", name: 'Pet Vet', icon: '🐾', scene: 'vet', players: [1, 1], free: true, color: '#7FD4C1', isle: 4,
    blurb: 'Be the vet! Kittens, puppies, bunnies and more wait with their owners. Pull out thorns, listen with the stethoscope, cure the sniffles, bath muddy pups, catch fleas, then groom them with bows and hats and send them home happy.', freeText: 'Free', board: null },
  { id: 'bakery', place: "🐴 Pony Meadows · Banana Bakery", name: 'Bakery & Café', icon: '🧁', scene: 'bakery', players: [1, 1], free: true, color: '#FF9EC4', isle: 4,
    blurb: 'Run your own bakery! Read each customer\'s order card, bake cupcakes, cookies, doughnuts, cake and pancakes until they are golden, spread the icing, add sprinkles and cherries, pour drinks to the line, and ring the bell to serve.', freeText: 'Free', board: null },
  { id: 'salon', place: "🐴 Pony Meadows · Banana Salon", name: 'Salon & Dress-up', icon: '💇', scene: 'salon', players: [1, 1], free: true, color: '#B98AF0', isle: 4,
    blurb: 'Run the Banana Salon! Each client brings a wish card. Shampoo and rinse, pick the hairstyle and colour (fun pink and blue too), choose a top and a crown, glasses or face paint, then reveal the look in the mirror. Free Style mode hangs your looks on the wall.', freeText: 'Free', board: null },
  { id: 'dino', place: "🐴 Pony Meadows · Dino Museum", name: 'Dinosaur Dig', icon: '🦕', scene: 'dino', players: [1, 1], free: true, color: '#C9A27E', isle: 4,
    blurb: 'Dig up dinosaur fossils! The pick is fast but can crack a bone, the brush is slow and safe. Find every bone, then build the skeleton on its museum stand and watch it come to life. Six dinosaurs to discover.', freeText: 'Free', board: null },
  { id: 'rescue', place: "🎢 Fun Park · Banana Rescue", name: 'Rescue Heroes', icon: '🚒', scene: 'rescue', players: [1, 1], free: true, color: '#E8584F', isle: 5,
    blurb: 'Join Banana Rescue! Answer the radio, pick the fire engine, the ladder truck or the helicopter, and race to help: spray out fires and help pets down, raise the ladder to kittens up trees, and lift animals off flooded roofs. Go from Cadet to Chief.', freeText: 'Free', board: null },
  { id: 'karts', place: "🎢 Fun Park · Kart Track", name: 'Go-Karts', icon: '🏎️', scene: 'karts', players: [1, 1], free: true, color: '#5BC0FF', isle: 5,
    blurb: 'Pick a kart colour and race Ziggy, Pip and Bongo round four tracks: the Fun Park Loop, a sandy wiggle, a pretzel-shaped figure eight and a mountain zigzag. Gas is automatic, so you just steer. Hit the boost pads, grab coins and finish in the top three to open the next track.', freeText: 'Free', board: null },
  { id: 'fishing', place: "🎢 Fun Park · Fishing Dock", name: 'Fishing & Aquarium', icon: '🎣', scene: 'fishing', players: [1, 1], free: true, color: '#4FA3E3', isle: 5,
    blurb: 'Cast your line at the Lily Pond, the Rushy River and the Sparkle Sea. Tap at the big dip, then reel gently so the line never snaps. Keep your catch in your own aquarium, feed them and decorate the tank, or let them swim free. 15 fish to find for the fish book.', freeText: 'Free', board: null },
  { id: 'artstudio', place: "🌴 Sunny Isle · Paint Studio", name: 'Paint Studio', icon: '🖌️', scene: 'artstudio', players: [1, 1], free: true, color: '#FF8FB1', isle: 2,
    blurb: 'Draw anything you like! 14 brushes (pencil, crayon, paintbrush, watercolour, spray, glitter, rainbow, neon and more), any colour you want, a paint bucket, stamps, stickers, shapes and words. 16 papers in 4 sizes, colouring pages and mirror drawing. Then save it, share it, bring it to life or turn it into a jigsaw.', freeText: 'Free', board: null },
];

// ✈️ Sky Port (the airport island)
GAMES.push(
  { id: 'airport', place: "✈️ Sky Port", name: 'Sky Port Terminal', icon: '🛄', scene: 'airport', players: [1, 1], free: true, color: '#5BC0FF', isle: 3,
    blurb: 'A whole airport to explore! Check in, scan bags at security, work in the café, shop, take a passport photo, find your bag, then board a real flight to another island.', freeText: 'Free', board: null },
  { id: 'hangar', place: "✈️ Sky Port", name: 'Plane Hangar', icon: '🛠️', scene: 'hangar', players: [1, 1], free: true, color: '#FFB35A', isle: 3,
    blurb: 'Build your own plane from parts, paint it, add stickers and draw a picture for the tail. Then fly it from the Terminal!', freeText: 'Free', board: null },
  { id: 'fly', place: "✈️ Sky Port", name: 'Fly!', icon: '🛫', scene: 'fly', players: [1, 1], free: true, color: '#8EE3FF', isle: 3,
    blurb: 'Fly the plane you built to 6 places: through rings, past kites and over mountains, all the way to the Moon. Then land it gently!', freeText: 'Free', board: 'cab.fly.best' },
  { id: 'tower', place: "✈️ Sky Port", name: 'Control Tower', icon: '🗼', scene: 'tower', players: [1, 1], free: true, color: '#B79CFF', isle: 3,
    blurb: 'Be the controller! Land planes, send them to gates, load bags and fuel, then clear them for take-off. 8 shifts, from a calm first day to The Big Day.', freeText: 'Free', board: 'cab.tower.best' },
);

export const gameById = id => GAMES.find(g => g.id === id);
export const playable = g => !!g.scene;
export const isleOf = g => g.isle || 1;
