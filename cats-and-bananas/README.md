# 🐱🍌 Cats and Bananas

A cosy, peaceful 2D adventure for phones, tablets and computers, built with plain **HTML + CSS + JavaScript**. You don't need a game engine or a build step.

**Playable now:** the whole adventure. Make your hero, play all **5 levels**, collect **pets** that follow you, and reach the happy ending in **Banana Haven**, where you get your own house to decorate. Then blast off into **🚀 Chapter 2: The Gloom Crown**, a space story with 3 more levels, storybook cutscenes and a final boss.

## Run it

ES modules can't load from `file://`, so start a tiny local web server in this folder:

```bash
python3 -m http.server 8000
# or: npx serve .
```

Then open <http://localhost:8000>. On a phone on the same Wi-Fi, open `http://<your-computer-ip>:8000`.

Add `?fast` to the address (`http://localhost:8000/?fast`) to make the timers short while you test.

## Controls

| Action | Touch (bottom corners) | Keyboard |
|---|---|---|
| Move | ◀ ▶ arrow pad | ← → or A D |
| Jump (super bouncy in Level 1!) | ▲ | ↑, W or Space |
| Drop down from a platform | ▼ | ↓ or S |
| Sprint (on/off) | 🏃 SPRINT | hold Shift |
| Eat / Drink | 🍌 EAT / 💧 DRINK | E / Q |
| Powers | ✨ POWER | F |
| Blast the alien | tap / click on it | F |
| Unicorn friends | tap the unicorn or 🦄 | U |
| Pause | ⏸ | Esc |
| 🧱 Build mode on/off (Chapter 3) | 🧱 BUILD | B |
| Pick a block / the pickaxe | tap a slot in the hotbar | 1–9 / X |
| Place a block | tap an empty spot | left click |
| Break a block (hold) | tap a block (⛏️ selected, or out of build mode) | right click |

## The five levels

Each level adds a new way to play.

| Level | New idea | What you do |
|---|---|---|
| 1 · 🧪 The Green Capsule | Stealth bolts and a super bouncy street | Unscrew 20 bolts while Dr. Peel naps, help Mrs. Peapod, race Zippy, and get 🌱 **Earth** power |
| 2 · 🌲 Whispering Forest | Bouncy mushrooms and best friends | Meet **Qaimi** (cat) or **Quimi** (Chicken Banana) and fill in the **Friendship Form**. Then pick berries, grow a bridge, run with a kite to get 🌪️ **Wind**, and blow away a leaf pile to find 🦊 Kit |
| 3 · 🏖️ Sunny Shore | Swimming and a rising, falling tide | Lead 5 baby turtles to the sea (shoo the seagulls!) and get 🌊 **Water**. Water the flower beds, find 🦀 Pinchy in a sandcastle, then have a surf contest with Gully |
| 4 · 🌌 Starlight Mountain | Night lighting, climbing and gliding | Light the lanterns, catch falling stars for 🌌 **Space** power, lift a boulder, and join the dots of the constellations. Professor Hoot gives you 🦉 Hootie |
| 5 · 🏡 Home Sweet Lab | Stealth walking | Hide behind cover while Dr. Peel looks around, rescue 3 friends from capsules (🐶 Bean becomes your pet), brew the cure with all 4 powers in order, wake up Pip, and party! |

**📖 Story overhaul:**
- **Chapter 1 now opens with its own storybook, "The Green Capsule":** a stormy night, a lightning CRACK in Dr. Peel's lab, and you waking up in a glowing capsule. It plays before Level 1, and you can see it again with the 📖 Story button on the map.
- **Every level now opens with a chapter card:** for example "Chapter 1 · Part 2 of 5", the level name, and a one-line "story so far". It fades away by itself.
- **Kinder Level 1:** a 🥕 super carrot replaces the onion, and a dripping garden tap with a water bowl replaces the drain.
- **Tested:** bots play all 13 levels to the end. One bot walks with the arrow keys, like a real player, to find places that can't be reached.

## 🚀 Chapter 2: The Gloom Crown

After the Banana Haven party, a shooting star crashes in the garden. It's **Princess Glim**, a tiny pink alien from **Planet Bloop**. A grumpy **Gloom Crown** fell from space, sat on Zorgax's head (that's why he was so mean!), and is stealing every colour, song and giggle from her planet. Dr. Peel builds the **Banana Rocket**… and off you go!

Chapter 2 unlocks when you finish Level 5 (there's a **🚀 Chapter 2** button on the ending screen and a chapter tab on the map). Between levels, a **📖 storybook** tells the story with pictures. Tap to turn the page, or Skip.

| Level | New idea | What you do |
|---|---|---|
| 6 · 🌙 The Moon | **Low gravity**: super floaty jumps | Meet Glim, find 5 bottles of ⛽ Star Fuel (some up high on bouncy moon pads), pop the gloom bats in Nana Mochi's cave to rescue 🐰 **Mochi** (your new pet, who makes you jump even higher), blow away a moon-dust storm with 🌪️ Wind, then **fly the Banana Rocket** through an asteroid field (▲▼ to steer, grab stars) |
| 7 · 🪐 Planet Bloop | **The whole planet is grey**, and colour comes back as you help | Bloom 3 jelly-trees with 🌱 Earth, free 2 jelly Wobblers from gloom cages with 🌪️ Wind, pop the gloom blobs, refill the Rainbow Pond with 🌊 Water… then a surprise: **Zorgax** is sorry, and needs YOUR help |
| 8 · 👑 The Gloom Mothership | Sneaking and the final boss | Sneak past the 🔦 searchlights, collect 6 stolen Colour Orbs, power the **Rainbow Cannon** with all 4 powers to free King Bloop, then face the **Gloom Crown** in 3 stages |

**The final boss**
1. The crown is controlling Zorgax. Don't blast Zorgax: tap the **👑 crown** on his head!
2. The crown flies off and becomes the **Gloom King**, a huge storm cloud with rain, bats and zaps. Blast it (its eyes are weak spots). Now Zorgax is on your side!
3. It's sad and weak: **tap tap tap** to power the **🌈 Friendship Rainbow** with all your friends.

Inside the crown was **Twinkle**, a lonely little star who only wanted friends. She becomes your pet ⭐. Then there's a jelly party, and a new ending with its own credits.

Your 🦄 unicorn still helps (shield and horn beam), you can never lose (you always get back up), and **Calm Mode** makes it gentler. Glim hid a page of her diary in every level, so look for them in the 📖 Journal.

## ⭐ Bonus level: 🏮 Za Nin

On the Chapter 1 map, above the path, open any time (it doesn't change the story order). Za Nin is a hidden green valley getting ready for the **Lantern Picnic**: meet **Clover** the bunny and find her 10 glow-berries, help **Bean** the puppy rescue his lantern kite from the old oak, run with it to light up the sky, then join the picnic. Reward: 🐶 Bean the Puppy as a pet (or coins if you have him). The level is `data/levels/level14.json`; bonus levels have `bonus: true` there and in `LEVELS` (`js/games/story/WorldMapScene.js`).

## 🧱 Chapter 3: The Builder's Heart

Twinkle finds a new land on her star-map: **Cubehaven**, where *everything* is made of chunky blocks. Its magic **Builder's Heart** crystal shattered into four shards, and the pieces formed **Grumblock**, a huge grumpy rock giant. Little dust-blob **Crumblers** are knocking the town down. Join the **Order of the Trowel** (Master Mortar the beaver, Pixel the robot, Ruby the mole, Captain Gust the puffin and Sandy the camel) and build your way to the four shards.

It unlocks after Chapter 2 (there's a **🧱 Chapter 3** button on the Chapter 2 ending and a tab on the map). It's an original block-building adventure: you **chop, mine, craft and build**.

**How building works**
- Tap a tree trunk or a rock to **break** it (hold!). The blocks go into your hotbar.
- Press **🧱 BUILD**, pick a block, and tap an empty spot to **place** it. You can reach about 5 blocks.
- Stand by a **🔨 Workbench** and press **Craft**: logs → planks, planks → door, ladder and fence, and wood + stone → **pickaxes**. Sand makes glass and Sunstone, crystal + planks make **glow-lamps**, wool + planks make a bed.
- A **wooden pickaxe** breaks stone. A **stone pickaxe** digs faster and breaks crystal rock.
- **Glowing blueprints** show what to build. The blueprint helper picks the right block for you, and if you run out, a friend always shares some. You can never get stuck.
- 1-block steps are walked up automatically. Taller cliffs need **stairs**, and anyone can climb a **🪜 ladder**.

| Level | New idea | What you do |
|---|---|---|
| 9 · 🌳 Cubehaven Meadow | Chopping, crafting, building, **day and night** | Meet Master Mortar, chop 6 logs, craft planks, build **your first house** (with a door, a window and a bed!), shoo the Crumblers at night (they can't get through walls or doors), sleep till morning, dig **Pixel** out of the rubble, and build stairs up to the lookout |
| 10 · 💎 Glimmer Caves | Mining in the **dark** | Craft a wooden then a stone pickaxe, mine through the tunnels, dig up crystals, craft glow-lamps to light 3 dark tunnels, dig out 3 trapped baby moles, then ride the **🛤️ Mine-Cart Dash** (jump gaps, duck beams, grab gems). **Shard 1**, and 🪨 **Pebble** the rock-pup (digs faster) |
| 11 · ☁️ Sky Islands | Bridges over the clouds | Build bridges between floating islands (fall off and a cloud catches you), shear colourful 🐑 **Puffsheep** for wool, build your own bridge any way you like, a rainbow bridge, then a **hot-air balloon** from wool, and fly it to the Cloud Temple. **Shard 2**, and 🐑 **Puff** (extra wool) |
| 12 · 🏜️ Sunstone Ruins | Push-stone puzzles | Dig sand, craft Sunstone, **push the heavy stones onto 3 pressure plates** (jump over a stone to push it the other way; the 🔄 lever puts them back), rebuild the Sun Statue, meet **Sandy**, then RUN from the giant rolling sand-ball! **Shard 3** |
| 13 · 🗿 Grumblock's Fortress | The final boss and a giant team build | Build steps up the fortress wall for **Shard 4**, then face **Grumblock** (below). Then the whole team rebuilds Cubehaven's town square together, and Grumblock gives you 🗿 **Grum Jr.** (some blocks are free!) |

**Grumblock (the boss)**
1. He throws boulders. **Build a wall**: every block stops one boulder (then put it back!).
2. He sits down, puffed out. **Build a tower** up his back and tap the 4 purple **Grumble Crystals**.
3. He's sad, not bad: he only wanted to build, but everything he touched crumbled. **Build the Friendship Bridge** up to his rock and go and say hello.

The moral: **Mistakes can be fixed. We rebuild together.** 💖 Master Mortar hid a Builder's Note in every level (📖 Journal), and the Journal also shows your 💖 shards. New outfits: a miner's lamp hat, a sky pilot cap, the Builder's Heart necklace, and a hard hat (in the shop).

**🧱 My Build World** (on the main menu's 🎮 More games row, or the Chapter 3 map after Level 9): a **huge** world (320 blocks wide) with **endless blocks** of every kind. Build anything; it saves by itself. Pause → 🧹 to start fresh.
- **Explore:** 🏡 the Meadow (your home base, with a 📐 Starter House plan you can tap to build), 🌲 Whispery Woods, ⛏️ Pebble Hills and the mine (ore in the walls), 🏖️ Sunny Lake, and the 🍌 Old Banana Temple. Signposts show the way.
- **🎯 Adventure goals** (top-left card): find 3 🎁 treasure chests, rescue the 4 lost pets, build a 🏠 house with a door and a bed, and survive 3 nights. Each one pays coins.
- **🌞 Day and night:** about 4½ minutes of day, then 2½ minutes of night. A 🌇 toast warns you at dusk. The little clock shows the sun or the moon. Lamps 🏮 glow in the dark.
- **🍌🧟 Banana zombies** shuffle out at night ("Braaains… I mean BANAAANAS!"). They are silly, not scary. They can't break blocks, open doors or climb walls 2 blocks high, and they back away from lamp light. At sunrise they turn back into happy bananas. To stay safe:
  - build walls and a house (a closed room with a roof, a 🚪 door and a 🛏️ bed is a **safe house**; zombies never appear inside it, or in lamp light);
  - place 🍌 **banana peel traps**, which make zombies slip and slide away;
  - use the 🧃 **SQUIRT** button (or J) for a gentle push of sticky juice;
  - **🍌 Banana Strike:** craft a **Banana Bat** at the 🔨 workbench (2 planks + 1 banana rock; the 🌟 **Golden Banana Bat** reaches further: 3 banana rock + 1 crystal). Pick it in the blocks drawer, then tap a zombie, press F, or tap 🍌 STRIKE. BONK! A few bonks (one in 🐣 Little mode) turn it into a happy banana that hops away and leaves a coin or a banana.
- **❤️ Hearts:** a zombie boop takes a heart. At zero you faint ("💫 Oops! The banana zombies got you!") and wake up in your bed (if you placed or slept in one) or back in the meadow, with full hearts. You may drop a few coins; nothing else is lost. Hearts come back in the sunshine, or when you eat a 🍌. Sleep in a bed inside a safe house to skip the night.
- **🐾 Pets:** lost kittens, puppies, a bunny and a hamster are waiting around the world. Tap one (or walk right up to it) and it follows you. Lead it into a house, or tap it to make it wait by a lamp or inside a fenced pen. If a zombie catches a pet, it runs off scared (never hurt) and waits somewhere new to be found again. Your own pet can get scared too!
- **Settings:** 😴 **Peaceful nights** (goals card or ⏸ pause) turns zombies off. 🐣 Little mode has fewer, slower zombies and more hearts. Old, smaller build worlds load into the new big world with all their blocks.

## 🏠 Main menu
The menu sits in the middle of the screen: just two big buttons, **▶ Play** (to Banana Island) and **🎮 All games**, a small **Playing as …** chip to switch player, and ⚙️ Settings in the corner. **All games** shows every game, with your **⭐ favourites** first (tap ☆ on any game to add it; Hill Rally, Banana Dash, the Arcade, the Airport, Block Pop and Fly! start as favourites), then each island, then the 🌍 World Tour: 🇵🇰 Lahore is open now, and Paris, London, Madrid, Rome and Moscow are 🚧 in development.

**🔓 Everything is open:** every game, level, world, car, Fly! route, hangar part, tower shift, Doodle Bridge level, Obby course and arcade cabinet. Nothing needs a story level first.

## 🏝️ Banana Island (the hub)
**▶ Play** opens Banana Island. The favourites stand along the back, with the ✈️ airport in the middle; planes tow banners across the sky and little sailing boats go past. The big green **🚶 Walk around town** button (bottom left) takes you into the walkable town. Every building is a game: walk your hero to one and tap ▶ Play.
- **Island life:** the island is bigger and full of fun: a swimming pool with a twisty water slide and cats and kids swimming, a playground slide, swings, flower beds, butterflies, an ice-cream cart, friends playing beach ball, a kite on a cotton string, beach umbrellas, swimmers in rubber rings and a jumping dolphin. Sunny Isle and Sky Port have their own playgrounds, flowers and swimmers. All island decorations are out from the start.
- **Ready now:** 📖 Story Adventure, 🏁 Hill Rally, 🧱 Build World, 🏃 Banana Dash, 🧩 Block Pop, 🎉 Party Pack, 🕹️ Minigame Arcade, 🎨 Doodle Lab, 🧸 Squishy Studio. Cross the 🌉 bridge to **🌴 Sunny Isle** for 🌱 Banana Garden, ✏️ Doodle Bridge, 🖍️ Draw & Guess and 🏃 Obby Maker; Fly on to **✈️ Sky Port** for the 🛄 airport terminal, the 🛠️ Plane Hangar, 🛫 Fly! and the 🗼 Control Tower. Every building on every island is open.
- **⭐ Banana Stars** count up your progress in every game. The island grows as you collect them: palm trees, a fountain, a lighthouse, a hot-air balloon, a golden banana statue, a rainbow and fireworks.
- **📅 Daily island challenge:** play the two games it names, then claim ⭐ +3.
- **👫 Who's playing?** Tap your name at the top. Up to 4 players can share one device, each with their own hero and progress.
- **Age modes:** 🐣 Little (4–6: big buttons, calm, more Banana Juice in the rally), 😺 Explorer (7–11), 🔥 Pro (12+: harder).

## 📱 The Phone: one menu for all of Banana World

Tap **📱 Phone** on any island. Everything lives in one place:

- 🗺️ **Map**: your home, the three islands, and the coming 🌍 World Tour (Paris first, then Lahore, London, Madrid, Rome and Moscow)
- 🎮 **Games**: every game, grouped by where it lives, one tap to play
- 🗞️ **Banana News**: headlines about the things *you* did (records, gardens, flights, obbies)
- 📒 **Passport**: stamps for every island and place you've played
- 📋 **Missions**: today's postcard, plus the 4 careers coming with the cities (👮 Police 30 missions, 🕵️ Detective, 🌟 Celebrity, 🏛️ Mayor 25 each)
- 👫 **Friends**: play together on one device (Party Pack 1–4, Draw & Guess 2–8), switch players. Online play with up to 4 friends is planned for later and is OFF
- 👗 Wardrobe, 🐾 Pets, 🛒 Shop, 📖 Journal, ⚙️ Settings
- 👪 **Parents** (behind a grown-up question): today's play time and a gentle break reminder (off, 30, 45 or 60 min)

The phone also remembers your last game: **▶ Keep playing** jumps straight back in.

## ✈️ Tickets and 🛂 visas

- Flights cost coins at the 🎫 Check-in desk: **🪙 50** to hop between your islands, **🪙 500** to Snowy Peak, Jungle Falls or the Moon, and **🪙 200** to a world city like Lahore. The city price **includes the flight home**. Save up by playing any game, or (in the iOS app) fill the **🎟️ Ticket Jar** with short videos.
- Changing your flight before you board gives the old ticket back.
- In a city you get a **🛂 visa on arrival** for 3 city days (60 minutes of play). Your 📱 phone shows how long is left. You get a message at 15 and 5 minutes left: tap **Renew**. Most applications are approved, but sometimes one is rejected and you can try again 5 minutes later. If your visa runs out you're sent home to Sky Port. Your return ticket was already paid, so you lose no coins.

## 🚶 Walk around Banana Island town (Banana World W0)
Tap **🚶 Walk around town** on the island map (or Phone ▸ Map) to walk around a real town.
- **Move:** the walk stick (left thumb), tap where you want to go, or arrow keys / WASD. **Space / Enter / E** uses what's in front of you.
- **Doors:** every Banana Island game is a building with a glowing door. Walk up and press **Enter**. When you finish or go back, you're standing at the same door again.
- **Places:** 🏠 My Home (pet corner, bed, wardrobe, mirror for the Character Studio, games room, garden door), ☕ Banana Café, 🏛️ Town Hall, 🛒 Corner Shop, 🐾 Pet Den, the bridge to Sunny Isle and the ⛴️ ferry to Sky Port.
- **People:** 12 townsfolk with their own voices and day plans (home → work → café → plaza). Talk to them for chats, choices and help requests. Toy cars drive round the ring road and wait for you.
- **Clock:** 1 real second is 1 town minute, with day and night lights.
- **🧭 Map:** tap a place to get a GPS line on the ground, or tap "Follow my quest".
- **🍌 Welcome tour:** feed your pet → walk to the plaza → help Nana Plum rescue Pudding the kitten from the Story Tree → Banana News "LOCAL HERO!" → the mayor gives you the Banana Passport → take the ferry to Sky Port. You can **⏭ Skip** it at any time.
- **🎨 Character Studio:** make up to 4 crew members: 🐱 cat, 🐔 chicken, 🐶 dog, 🐰 bunny, 🐼 panda, 🦊 fox, 🦜 parrot or 🧒 a person (skin tone, hair, hijab / turban / cap, glasses, wheelchair). Each one gets their own voice (flavour, pitch and speed). Every game draws your crew member.
- **Sound:** the town has its own music, with a day and a night version, and sounds around you (sea, fountain, people, birds and crickets).

**Engine:** `js/sim/` is the rules of the world, written in pure JavaScript with no browser bits. It runs at 20 ticks a second, and players change the world only by sending commands through `LocalHost`. That means the same code can run on a server later for playing with friends. `js/world/gen/Town.js` builds the same town every time from one seed. The view (`js/world/*Scene.js`, `TownArt.js`) only draws.

## 🇵🇰 Lahore: the first World Tour city
**🎫 Getting there:** a return ticket to Lahore costs **🪙 200** at the Sky Port check-in. Pick Lahore, fly the route, then tap **🚶 Walk into Lahore**. While you hold the ticket you can also jump in from 📱 Phone ▸ Map ▸ **Walk around Lahore**, and you can stay as long as you like (`FREE_VISA` in `js/world/Travel.js` turns the visa clock back on; `FREE_CITIES` makes cities free again).
- **Arrival:** Officer Hina stamps your passport at Lahore Airport ("Assalam-o-Alaikum!") and your 🛂 visa starts. ✈️ Fly home from the airport desk or the phone (the ticket is already paid). Lahore remembers where you were.
- **The city:** a big walkable city with the Walled City (brick lanes, havelis, Delhi, Lahori and Roshnai gates, the pigeon Chowk), the Badshahi Mosque and the Fort, Food Street, Anarkali Bazaar, Mall Road, Iqbal Park with the Minar-e-Pakistan, and the Ravi river.
- **🛺 Rickshaws:** tap **Rickshaw**, pick where to go and pay 🪙 5–15 (free in Little mode). Say "Kitnay ka hai?" for a discount. The ride drives along the real roads; **⏩ Hurry** skips ahead.
- **People:** 20 Lahoris with their own voices and day plans, in shalwar kameez, dupattas, topis and waistcoats. Some ask for help (a lost bangle, hot jalebi, shopping, directions, the cricket cup).
- **Rooms:** the airport, your Mall Road hotel (nap, wardrobe, phrasebook, trophy shelf), Chacha Akram's chai dhaba, Hafeez Sweets, Bilal's kite shop, and Ayesha's family home once you've finished the welcome tour (family dinner, Nani, Ali and Badal the goat).
- **Games:** ☕ make chai (boil, add in order, pour from high), 🍥 swirl jalebi, 🪁 fly kites in the park (cotton string, "Bo kata!"), 🎨 truck-art painting (shows on your rickshaw), and 🏏 **Banana Cricket**: 10 levels on 4 grounds, from lane cricket to the Lahore Cup final under floodlights.
- **🌸 The east side (More Lahore):** the city is now much wider.
  - **🌸 Shalimar Gardens:** three terraces of pools, fountains and cypress trees. Peacocks strut about and open their tails if you stand still beside them. Play ⛲ **fountain music**: Baba Fazal plays a tune on five singing fountains, and you play it back.
  - **🏛️ Lahore Museum treasure hunt:** find the treasures on Miss Rubina's picture list (a new mix every day). Each one is a sticker.
  - **🦒 Lahore Zoo:** spot the animals peeking out of bushes (20 stickers), count the ducks, and feed the giraffe.
  - **🛍️ Liberty Market:** bargain with Uncle Tariq. Ask "Kitnay ka hai?", say "Bohat mehenga!" and meet in the middle (with pretend rupees, not your coins).
  - **🏟️ Cricket stadium** (Banana Cricket), **⛵ paper-boat races** on the canal beside Canal Road, and **🐴 tonga rides** past five old city gates, with a story at each one.
  - **🚇 Orange Line metro:** ride inside the train from four stations, hear "Agla station…", chat with the passenger beside you, and come out at your stop.
  - **🍌 100 golden bananas** are hidden all over Lahore: just walk over one. **📮 10 landmark stamps** fill the Lahore pages of your 📒 Passport.
- **🍢 Food:** eat and drink at Food Street, the dhaba, the sweet shop and the family dinner. A tummy meter fills up, and the Taste of Lahore book ticks off 20 dishes.
  - **🎮 Make it yourself:** fill golgappay without spilling, flip a paratha on the dhaba tawa, shake lassi to the beat, stack kulfi flavours in order, and mix chaat the way the customer asks.
  - **Come back for more:** nihari and halwa puri are served on Sunday mornings only, and 🥭 mangoes from May to August.
- **🎨 Make your own:** design a kurta at the tailor (colour, pattern, embroidery, get measured) and wear it in every game; draw mirror-image 🖐️ mehndi on a hand; paint your own kite and fly it in the park.
- **🐦 Animals:** scatter seeds and the pigeons swoop in, Mithu the parrot picks you a riddle card, give the park goat a leaf and he follows you around, and rescue the kitten stuck on a bazaar awning.
- **🏃 Sports:** 🤼 kabaddi in the park (a friendly tag game: tag the other team and get home before your breath runs out), 🐎 pony polo, 🥢 gilli-danda in a Walled City lane (counted in Urdu: ek, do, teen…), and the 🏆 Park Kite Cup (string against string, cotton only, in the open park).
- **🔍 Secrets:** a little glowing door by the Old Fort opens the 🏮 lantern trail, a warm tunnel maze with old coins to collect (8 coin stickers) and a treasure room. Feed the pigeons, then follow the one with the blue ribbon up a ladder to the 🌙 secret rooftop: the whole old city lit up at night, with its own calm music.
- **📮 Daily Postcard:** 3 small things to do in Lahore each day (feed the pigeons, try a new dish, say "Shukriya" 3 times…). All three = 🪙 30 and a postcard. Missing a day is fine: tomorrow brings a new card. See 📱 Phone ▸ Missions.
- **🗣️ More Urdu:** 50 phrases now, including the numbers 1–10, colours (at the tailor and the bangle stall), hot and cold, good morning and good night, and "Phir milenge!" when you fly home.
- **🎠 Even more to do:**
  - 🎡 the fun park, with a Ferris wheel view of the city (snap a photo at the very top), bumper cars and candyfloss;
  - 🏑 a field-hockey shoot-out (Pakistan's national game);
  - 🌺 garlands at the flower market (follow the colour pattern);
  - 🏫 a school day with Ayesha (trace alif ا, bay ب and pay پ, a Lahore quiz, then lunch-box swaps);
  - 🎤 talent night at the community hall (sing, tell a joke or show your drawing to the judges);
  - 🏃 the Lahore Fun Run (Banana Dash through the bazaar);
  - 📚 the old book bazaar;
  - the 🐘 Elephant Steps story, and the 💡 Fort light show in the evenings.
- **🏠 Your haveli room:** decorate it (fairy lights, a truck-art chest, cushions, a plant, a brass lantern) and the neighbours drop by with food. Your photo wall fills up with everything you've done in Lahore. 💬 Lahore friends also send ready-written messages to your 📱 Phone.
- **🗺️ The Golden Banana Map:** Bilal's grandmother has a torn map. Follow the three clues (the lantern trail, the ✨ Sheesh Mahal mirror puzzle and the Shalimar fountain tune), then show Raja the old peacock three kind deeds to win Lahore's map piece (1 of 6).
- **💼 Careers in Lahore:** four new buildings south of Mall Road (👮 Police Station, 🕵️ Detective Office, 📺 Banana TV Studio, 🏛️ Town Hall). Pick a mission at the desk, and the tracker and the GPS line take you through it step by step: report to someone, go somewhere, then play the mission game there. There are 17 missions:
- **👔 Uniforms, easier talking and smoother missions:** while you work in a career your character wears its uniform automatically (police blue with a cap and badge, the detective's coat and hat, the star's sparkle, the mayor's suit, tie and sash). You can also pick one yourself, or your own clothes, at the career desk. People talk in speech bubbles over their heads, and the bar along the bottom is only for questions with answers. In a crowd, one button lists everyone near you, so you can pick who to talk to. You can knock on a house door when someone is at home. A big glowing checkpoint shows where to go. When the next step of a mission is in the same place, it carries straight on. The rickshaw goes to every place on the map (with a search box), and the police station and the other stations have wide paths with no trees in the way.
- **🔓 Everything open:** every story chapter and level, and every cricket level, can be played in any order.
- **🏏 Cricket, improved:** quick play (a match where you win the toss and choose to bat or bowl first, or batting or bowling practice), a toss in the full matches, a friendly word after every ball, and an 🔥 "on fire" streak.
- **🏁 Hill Rally:** the big button always says which car you will really drive. The cars are a bit bouncier and floatier, so they're harder to keep on their wheels.
  - 👮 **Police** (Cadet → Inspector): first day at the station, the bazaar bangle theft (a rickshaw chase), lost little Bilu, kite-string chaos (whistle the traffic), stadium security and the Food Street funny-money printer. No weapons, ever: a whistle, a net and bubble-cuffs. The Velvet Paw Gang are silly and always say sorry.
  - 🕵️ **Detective** (opens at police rank 1): the Shalimar fountains (a pipe puzzle), the copied truck art (spot the differences), the secret biryani recipe and the Sheesh Mahal riddle.
  - 🌟 **Celebrity** (opens at ⭐ 120 fame): a Banana News interview (your answers set your kind, funny or mysterious star style), a film dance number, a TV cooking show and celebrity cricket with autographs. Bodyguards Bruno 🦍 and Bella 🐻‍❄️ then walk with you, and Penny Peel sometimes pops out with a question.
  - 🏛️ **Mayor** (opens at 💛 60 Lahore love): a friendly election against Mr Mango (a city quiz, then count the votes), shady trees along the canal and a night food market layout. Guards Rocco 🐘 and Nina 🐆 join you.
  - **🛡️ Your security team:** a star gets bodyguards Bruno and Bella, the mayor gets Rocco and Nina too, plus a secretary, Saima, who walks at your side giving advice. Guards are people in dark suits and sunglasses (or animal guards, if you like). They really walk with you, a few steps away in a calm ring, so they never crowd you. **Tap any of them** to talk or let them go back to base. Up to half can go (more is "too risky!"), and the 🛡️ button calls everyone back. You can also call **🚓 police backup**: two officers arrive by car and ask for orders (secure the area, follow me, help people, or leave).
  - **🚘 The mayor's official car:** the mayor's ride button becomes **🚘 My car**, a shiny black car with a driver and little flags. A 🚓 police escort car with your guards follows behind, and when you arrive the guards step out and salute. It goes to every place in the city, and during a mission the tracker's **🚘 Go** button drives you straight to your next task (everyone else gets a 🛺 rickshaw for a small fare).
  - **👔 The mayor's uniform:** a grey suit with a red tie, a gold sash and a gold mayor's badge.
  - Missions and helping people (finishing quests) earn fame and city love. Every finished mission makes a 🍌 Banana News headline. Your ranks show in 📱 Phone › Missions.
- **👨‍👩‍👧 Ayesha's family:** Nani's stories and kheer cooking, marbles with little Ali, and fixing Abbu's rickshaw (then his rides are free). Help the family twice and you're invited up to the roof for a sleepover under the stars, with a friendly owl "ghost" story and breakfast in the morning.
- **📗 Urdu:** people teach you phrases as you chat (shown in Roman letters and Urdu script, spoken by the device voice when it has Urdu). Practise in the phrasebook: right answers grow 🌱 → 🌳 and come back days later.
- **Respect:** the mosque is a calm, outside-only visit; kites fly in the open park only; teams and shops are made up.
- **Sound and light:** an original harmonium-and-dhol song (softer at night), traffic, horns and sizzling, coloured lights, steam and smoke, and golden mornings and sunsets.

- **🌦️ Weather and sun (Banana Island and Lahore):** the sky follows the real season. Monsoon rain from July to September (puddles that shine and ripple, umbrellas, the patter of rain), summer heat haze from April to June, winter fog from November to February (the lamps glow through it), and mostly clear springs. Everyone sees the same weather at the same time. Buildings, trees, stalls, people and rickshaws cast soft shadows that stretch and turn with the sun.
- **📷 Photo mode:** tap 📷 while walking. The world freezes; zoom in, pick a filter (Warm, Cool, Pop, Old, B&W, Dreamy), turn your hero, and tap 📸. Photos become postcards in 📱 Phone ▸ **Photos** (the newest 12), and 💾 saves one to your device.
- **🎨 Graphics:** ⚙️ Settings ▸ Graphics: 🤖 Auto, 🐢 Low, ✨ High or 🚀 MAX. Auto picks one for your device and steps down if walking gets slow.

**Code:** `js/world/maps.js` lists every walkable map; `js/world/gen/City.js` builds the city; `js/world/data/lahore.js` has the layout, people, chats and quests; `js/world/art/lahore.js` draws it; minigames live in `js/games/lahore/` (`Cricket.js` is pure rules, tested in Node).

### 🌴 Jasmine Hills: the posh gated district (Lahore's far east)
- **Where:** past Mall Road on the east side. Four gates (west, east, north and south) each have a guard booth and a red-and-white barrier that lifts when you or a car come near. Guard Sultan greets you at the main gate.
- **Inside:** a palm-lined boulevard, 15 modern villas (some with pools), 4 glass towers, striped lawns and flower beds, and **Jasmine Lake** with an island and a boat club.
- **Places:** the 🏛️ **City Assembly** (columns, a green dome, flags), the 🏡 **Mayor's Residence**, the Jasmine Club (tennis and pool), Jasmine Mall and the Convention Centre.
- **🏛️ A Mayor is never without work:**
  - **📋 The City Desk** (at the Assembly and the Residence) gives **3 new problems every day**: a pothole, a lost puppy in the mall, a broken swing, a fountain leak, a kite on the wires, a noisy night market, stray kittens, the weekly press conference… You can do each one as often as you like.
  - **📖 The Mayor's story, 18 missions with real difficulties:** a budget that only pays for one project, a power cut, a monsoon flood, a builder who wants to put a tower on the park, an upset bazaar, a silly rumour on live TV, a heatwave, a sick giraffe, the Minister who says "no money", a Twin Cities summit, and finally **Mayor of the Year**. Each one unlocks the next.
  - **The people:** Councillors Mango (grumpy, then a friend) and Rubina (the budget), Minister Qadir, builder Seth Jamal, Zoya from the residents' club, Engineer Imran, Dr Nadia and Principal Bushra. All of them are made up.
- **📸 Banana News on the street:** Penny Peel (with a microphone) and Cam (with a big shoulder camera, a red REC light and flashes) come out for the big moments: meetings with politicians, missions marked as press events, and sometimes just in Jasmine Hills.
  - **With guards:** they follow the Mayor shouting "Mayor! One question!", and your guards step in between and politely ease them back ("Please give the Mayor some space!"). Nobody is ever hurt; the crew just stumbles back a step and tries again.
  - **Without guards walking, or if you tap Penny:** you answer a quick question on Banana News.

## 🏃 Banana Dash
A runner on three lanes, through 🌼 Banana Meadow, 🪁 Lahore Bazaar, 🏖️ Banana Beach, ❄️ Frosty Town, 🌙 Moon Base (floaty jumps!) and 🧱 Cubehaven.
- **🏁 Levels:** 12 levels, each in its own world, with a finish line and a progress bar. Earn up to ⭐⭐⭐ (finish, collect the coin goal, no bumps) and a coin bonus. Your level is saved, so the menu says **Continue level N** next time, and you can replay any level.
- **♾️ Endless run:** pick your world (or 🌍 World Tour to visit them all) and see how far you get.
- **🔥 Coin combos:** grab coins one after another for a combo; every 10 in a row is +5 bonus coins.
- **Controls:** swipe ↑ ↓ (or ▲ ▼, or arrow keys) to change lanes; tap, swipe →, JUMP or Space to jump. Jump the small things, dodge the big ones.
- **Power-ups:** 🧲 coin magnet, 🫧 bubble shield (saves you once), 🚀 banana jet (fly and smash through), ✨ double coins.
- **Age modes:** 🐣 Little is slower and never ends, 😺 Explorer has 2 hearts, 🔥 Pro is faster with 1 heart.

## 🧩 Block Pop
A calm puzzle with no timer. Drag the three pieces onto the 8×8 board; fill a row or a column to pop it. Pop several at once, or keep popping turn after turn, for combo points.
- **🍌 Banana blocks** are worth extra points, and each one you pop is a coin.
- **📅 Today's puzzle:** everyone gets the same pieces each day. Can you beat your best?
- **Easy to place:** drag a piece, or **tap it and then tap the board**. A sloppy drop snaps into the nearest spot that fits, a green shadow shows where it lands, and a red one shows it won't fit. Dropping it back on the tray just puts it back.
- **↩️ Undo** your last move (Little: as many as you like, Explorer: 3, Pro: 1).
- **Fairer deals:** new pieces are chosen so they all fit when they can, so games don't end out of nowhere.
- **Age modes:** 🐣 Little gets small pieces and new ones automatically whenever it's stuck, 😺 Explorer gets two shuffles, 🔥 Pro gets every shape and no shuffles.

## 🎉 Party Pack (1–4 players, one device)
Friends and family play together on one phone or tablet: no internet, no strangers, no chat. Computer bots fill any empty seats, so you can play alone too.
- **Seats:** tap a seat to switch it between Player, Bot and Empty. Each player gets their own coloured buttons in a corner of the screen (🔴 bottom-left, 🔵 bottom-right, 🟢 top-left, 🟡 top-right). Keyboard: 🔴 A D · 🔵 ← → · 🟢 J L · 🟡 4 6.
- **A match** is 3 rounds; the higher you finish, the more points. The winner gets the 👑 and a party win (⭐ Banana Stars).
- **🍌 Banana Bumpers** (one button): your banana boat spins by itself. Hold to aim and charge, let go to dash. Bump everyone into the sea; the tide comes in after 30 seconds.
- **⭐ Star Catch Party** (◀ ▶): catch falling stars in your basket (🌟 = 3) and dodge the grumpy gloom-blobs.
- **Coming soon:** Surf Off, Kite Race, Bubble Pop, Musical Mats.

## 🕹️ Minigame Arcade
Replay your favourite story minigames and beat your best score: ⭐ Star Catch (fastest time to catch 15 stars), 🏄 Surf Contest, 🚀 Rocket Flight, 🛤️ Mine Cart and 🎈 Balloon Flight. Star Catch is free to try; the others open when you finish their level in the story. Your bests count towards ⭐ Banana Stars.

## 🌱 Banana Garden (on 🌴 Sunny Isle)
Plant magic seeds, water them, pick the fruit and sell it at your fruit stand.
- **Real-time growing:** plants keep growing while the game is closed. Carrots take 1 minute, a Star Fruit tree 30. Strawberries, chillies, grapes, Glow Mushrooms and the trees give fruit again and again. Watering (tap a growing plant) speeds it up by up to a third.
- **Weather** changes every 4 minutes: ☀️ Sunny, 🌧️ Rain (grows faster, makes **Wet** fruit ×2), ❄️ Snow (**Frozen** ×3), 🌟 Golden Sun (**Golden** ×8) and the rare 🌈 Rainbow Shower (**Rainbow** ×20!). A garden day is 12 minutes, and at 🌙 night fruit can come out **Glowing** ×4. Fruit can also grow **Big** ×2. Surprises stack!
- **Seed shop** with new stock every 5 minutes: common seeds always, rare ones sometimes, Legendary seeds only now and then.
- **12 plots** (6 to start, open more with coins), a basket of up to 60 fruit, and a **📒 Garden Book** of every plant and surprise you've found. Every 3 finds = ⭐ 1 Banana Star. Your pet brings a little extra luck.
- 🐣 Little mode gardens grow twice as fast.

## ✏️ Doodle Bridge (on 🌴 Sunny Isle)
Draw lines with your finger, press **▶ GO**, and your hero walks along whatever you drew.
- **Pencil lines** are bridges, ramps, slides and walls (bump into a wall and you turn around). **🩷 Bouncy lines** spring you up high.
- **24 levels in 4 worlds:** 🌼 Banana Meadow, 🕌 Lahore Rooftops, 🌙 The Moon (low gravity!) and 🧱 Cubehaven (bouncy lines and spikes).
- **3 stars a level:** reach the 🍌, grab the ⭐, and use no more ink than the orange mark on the ink bar. Coins for new stars, and every 2 stars = ⭐ 1 Banana Star.
- 💡 Hint shows a ghost line. ⏹ Stop keeps your drawing so you can fix it. 🐣 Little mode gets 1½× ink and every level open.

## 🖍️ Draw & Guess (on 🌴 Sunny Isle)
A party game for **2–8 players on one phone or iPad**: no typing, no chat, no internet.
- Pass the device to the artist, who peeks at a secret word (🐣 Easy words come with a picture; Medium and Hard let you choose from 2). Everyone else **shouts out guesses**.
- When someone gets it, the artist taps their name: the guesser gets **+2** (**+3** if it's fast) and the artist gets **+2**. Not got it? Tap 😅 Nobody, or wait for the timer.
- Letter clues appear at half time and with 15 seconds left. Choose 45, 60 or 90 seconds, and 1 or 2 turns each.
- Over **340 kid-friendly words** in 4 packs: 🐣 Easy, 😺 Medium, 🔥 Hard and 🍌 Banana Island.
- At the end: a 👑 podium and a 🖼️ gallery of every drawing. The first party of the day gives 🪙 10; every game counts as ⭐ 1 Banana Star (up to 10). Player names are remembered; drawings are not saved.

## 🏃 Obby Maker (on 🌴 Sunny Isle)
- **Build** an obstacle course on a grid: grass, stone, 🧊 slippery ice, 🟣 bouncy blocks, ⏩ ⏪ conveyor belts, 💨 vanishing blocks, ↔️ sliders, ↕️ lifts, 🔥 lava, 🍌 bananas, 🚩 checkpoint flags, a 🟢 start and a 🏁 finish. Drag to paint, ↩ undo, pick a theme (Meadow, Candy, Snow, Volcano, Space) and make it up to 120 blocks long.
- **▶ Test** it: run ◀ ▶ and jump ⤒ (or arrows and Space). Lava and falls send you back to the last flag. Beat your own obby to make it shareable (🪙 15 the first time).
- **📤 Share** it as a code like `OBBY-…`. A friend pastes it into **📥 A friend's obby** to play it. Nothing goes online: the whole course is inside the code.
- **6 starter courses**, from Banana Hop to Volcano Run. Each gives up to 3 ⭐: finish, grab every banana, beat the par time. Banana Stars: up to 18 from starters plus 1 per beaten obby of your own (max 24).
- Keep up to 6 obbies of your own. 🐣 Little mode adds a double jump; 🔥 Pro mode has a Game Center leaderboard.

## 🧸 Squishy Studio (on 🏝️ Banana Island, and a door in the walkable town)
- **Squeeze it:** press and hold to squash it flat (it bulges out at the sides), poke the edge to dent it, drag to stretch an ear or a corner, or pinch with two fingers. Space bar gives a squeeze on a keyboard.
- **Four squishes:** ☁️ Soft springs back, 🐌 Slow rise sinks and rises back over a few seconds, 🍮 Jelly wobbles and boings, 🫠 Mega mush melts in your hand.
- **Design your own:** 14 shapes (bun, mochi, kitty, heart, bear, bunny, star, cloud, banana, toast, donut, peach, froggy, cake), 16 colours, 11 patterns (spots, hearts, sprinkles, galaxy, glitter…), 10 faces, 10 toppings, 8 scents and 3 sizes. Try anything on for free; you only pay coins for new parts when you save.
- **The shelf:** keep up to 30 squishies. Rename them, ⭐ favourite them, give them away. Your favourites sit on the wall shelves; tap one to play with it.
- **Every day:** a free 🎁 mystery bag (common, rare or super rare; extra bags cost 🪙 60), and every squeeze earns a coin, up to 30 a day. 🏅 Badges at 10 to 5,000 squeezes.
- **⏱️ Squish Rush:** how many squeezes in 15 seconds?
- **👃 Sniff:** banana, strawberry, vanilla, mango, bubblegum, mint, chocolate or candyfloss.
- **✏️ Draw your own squishy:** draw one big loop with your finger and it becomes a squishy that squashes, stretches and wobbles like the others. Wobbly lines are smoothed, and a loop that crosses itself is tidied up into a clean shape.
- **🖍️ Paint on it:** 8 colours, 3 brush sizes, undo and clear. Paint stays inside the body and squishes with it. Pick 😶 No face and paint a face of your own.
- **🕶️ Wear accessories:** 14 to choose from (glasses, bow tie, plaster, mustache, scarf, little hat, cap, headphones, flower crown, star clips, earrings, backpack, pearls, monocle). Wear up to 3 at once and drag them where you like.
- **🌈 Two-tone colours:** a second colour, laid on half & half, top & bottom, ombré, swirl or big dots.
- **✨ Effects:** heart burst, glow, sparkle trail when you stretch it, floating bubbles or a rainbow shine.
- **🎵 Squish sounds:** classic, quiet, squeaky toy, slime, bubble pop or boing.
- New parts, accessories and styles use the same rule as before: try them on free, pay coins when you save (half price in 🐣 Little mode).
- **☰ More** opens the rest:
  - **🐾 Play date:** your squishy and two from your shelf (or two visitors) bounce about on the table. Grab one and throw it, or tap the empty space to make them all jump.
  - **📸 Photo booth:** 6 backdrops (bedroom, beach, space, candy land, garden, snow day), 12 stickers, and 💾 Save picture as a PNG. Up to 12 photos go in the 🖼️ album. The album keeps the design, not the picture, so it stays tiny.
  - **🏆 Quests:** 3 new quests every day (squeeze 20 times, stretch it 5 times, save a squishy you drew, take 2 photos…), each worth 🪙 5 to 20.
  - **🔁 Share code:** turn your squishy into a code like `SQ1-…` to give a friend, and type in a friend's code to try theirs on. It all works offline, and a code that doesn't check out is turned away.
- Code: `js/games/squishy/Squishy.js` (rules and save, runs in Node), `SquishyScene.js` (a 48-point soft body with springs, smoothing and volume pressure), `SquishyArt.js` (drawing the squishies, accessories and backdrops) and `SquishyExtras.js` (sounds, the draw, paint, photo, quest and share panels, and the play date).

## 🐴 Horse Stables (on 🐴 Pony Meadows, island 4)
Cross the bridge from ✈️ Sky Port to **Pony Meadows**. Your first pony, **Biscuit**, is waiting in the red barn.
- **🪮 Brush:** rub the brush over the mud spots until your pony sparkles.
- **🧽 Wash:** scrub on lots of bubbles, then 🚿 rinse them all off.
- **🍎 Feed:** drag an apple, carrot, hay or oats to its mouth. Every horse has a favourite.
- **💧 Water:** tap the bucket. **🦶 Hooves:** tap all four hooves to pick out the stones. **💕 Pat** its head for a happy neigh.
- **🎀 Style:** saddles, saddle pads, bridles, mane bows, flower crowns, ear bonnets, rugs, braids, and you can rename your horse.
- **🐴 Horses:** 8 to collect: Biscuit, Pip the Shetland, Toffee, Misty, Patches, Midnight, Sultan the Arabian and Sparkle the unicorn.
- **🏇 Trail rides:** Banana Meadow, Sunny Beach, Punjab Canal Fields and Snowy Peak Path. Jump logs and hay bales, splash through puddles, hold 🏇 GALLOP, grab apples and coins.
- **🏅 Horse Show:** show jumping (Little Jumpers, Club Class, Champion Cup): tap JUMP just before each fence. A clear round wins 🥇. Plus **✨ Best Turned Out**: the judge checks how clean, fed and smart your horse looks (coins once a day).
- **🏁 Pony Race:** race Clover, Dash and Ginger. Tap GALLOP in bursts and watch your puff bar.
- Care never punishes: needs drift down gently while you're away but never below a calm floor. Care coins are capped each day.
- **Little mode:** jumps happen by themselves and you can't knock a pole.

## 🐾 Pet Vet & Grooming (on 🐴 Pony Meadows)
The **Banana Pet Clinic** sits next to the stables. Three pets wait with their owners; tap one to bring it to the exam table.
- **10 problems:** a thorn in a paw, the sniffles, very muddy, itchy fleas, a sore tooth, a tummy ache, long claws, a little scratch, tangled fur, and feeling sad.
- **16 tools:** look 🔍, listen 🩺, thermometer 🌡️, tweezers, cream, plaster, medicine, tissue, sponge, shower, dryer, brush, clippers, toothbrush, cuddles and a 🍪 treat. Pick the right tool, then tap, rub, hold or pull on the right spot. The checklist shows the steps.
- **No failing:** a wrong tool only costs a star. In Explorer mode the right tool glows after a few seconds, Little mode shows it straight away, and Pro mode hides the later steps.
- **Grooming:** add a bow tie, a heart necklace, a flower crown and more (unlocked as you help more pets), then send them home. The owner pays coins.
- **7 kinds of patient:** kittens, puppies and bunnies first; fox cubs and chicks after 4 patients; panda cubs and parrots after 9.
- The 📒 **patient book** ticks off every animal and problem you've helped.

## 🧁 Bakery & Café (on 🐴 Pony Meadows)
Run the **Banana Bakery**. Each customer shows an order card: the treat, the icing colour, the toppings and sometimes a drink.
- **Bake:** pick a cupcake, cookie, doughnut, cake slice or pancakes and take it out of the oven when the needle is in the ✨ golden zone (wider for Little, narrower for Pro). Leave it too long and it comes out toasty.
- **Ice and top:** pick one of 6 icing flavours and rub to spread it, then pick toppings (sprinkles, cherries, choc chips, strawberries, banana slices, candles) and tap them onto the treat.
- **Drinks:** pour hot chocolate, lemonade or a milkshake. Hold to pour and let go at the line.
- **Stars and coins:** 3 stars when everything matches. Nothing fails: a mistake only costs a star. Six customers make a day, then you get a day summary.
- New treats, toppings and drinks unlock as you serve more customers.

## 💇 Salon & Dress-up (on 🐴 Pony Meadows)
Run the **Banana Salon**. Each client brings a picture wish card: a hairstyle, a hair colour, a top colour and one extra.
- **Shampoo and rinse:** rub the hair to make bubbles, then rub again to rinse them away.
- **Style and colour:** short, long, curly, bun, puffs or a buzz cut, in natural colours or fun pink, blue, purple and silver.
- **Dress:** 8 top colours, plus an extra: flower crown, bow tie, glasses, heart necklace, sunglasses, face paint, star stickers, heart glasses, party hat or crown.
- **Clients who wear a hijab** choose a new scarf colour instead of a hairstyle (no hair washing).
- **The mirror:** the reflection updates as you work, and "Ta-da!" reveals the look for 1–3 stars and coins. Ticks on the wish card show what already matches.
- **🎨 Free Style:** no wish card. Make any look and hang its photo on the salon wall (6 frames).
- New styles, colours and extras unlock as you serve more clients.

## 🦕 Dinosaur Dig (on 🐴 Pony Meadows)
The **Dino Museum** has six empty stands. Tap one to visit its dig site.
- **Digging:** the site is a grid of dirt with rocks. The ⛏️ pick is fast (a whole layer per tap, and it smashes rocks) but cracks a bone if it hits one. The 🖌️ brush is slow and always safe. Bones start to peek through when one layer is left.
- **Building:** drag each bone (skull, backbone, tail, ribs, legs, plates, wings, armour…) onto its faint outline on the stand. When the last bone clicks in, the dinosaur comes to life and roars.
- **Six dinosaurs:** Tyrannosaurus, Triceratops, Stegosaurus, Brachiosaurus, Pteranodon and Ankylosaurus, each with a fun fact. Finish one to open the next dig.
- **Stars:** 3 with no cracks, 2 with one or two, 1 otherwise. Little mode's pick never cracks bones and the outlines snap from further away; Pro digs a layer deeper.

## 🚒 Rescue Heroes (on 🎢 Fun Park)
Fun Park is the fifth island, over the bridge from Pony Meadows. Its first building is the **Banana Rescue** station.
- **The call:** the radio tells you what's wrong. Pick the right vehicle: 🚒 fire engine for fires, 🪜 ladder truck for a kitten up a tree, 🚁 helicopter for a flood. The wrong one gets a friendly hint (and costs a star outside Little mode).
- **🔥 Fire:** hold on each flame to spray water (flames slowly grow back in Explorer and Pro), then tap the pet in the window to help it down.
- **🐱 Tree:** hold to raise the ladder and let go when it reaches the kitten. Too short or too tall and it comes down for another try.
- **🌊 Flood:** drag to fly, hold 🪢 to lower the rope onto an animal, then carry it to the ⛺ hill. Pro's rope sways.
- **Ranks:** Cadet → Rescuer (3) → Hero (8) → Captain (15) → Chief (25). Every rescue pays coins and 1–3 stars. Nobody is ever hurt.

## 🏎️ Go-Karts (on 🎢 Fun Park)
Race Ziggy 🦊, Pip 🐰 and Bongo 🐼 in top-down go-karts.
- **Controls:** gas is automatic; hold ◀ ▶ in the corners, tap the left or right half of the screen, or use the arrow keys / A D. The camera follows your kart and a mini map shows the whole track.
- **Tracks:** 🎡 Fun Park Loop, 🏖️ Sandy Wiggle, 🥨 Pretzel Twist (a figure eight) and 🏔️ Mountain Zigzag (2 laps). Finish in the top 3 to open the next one.
- **On the track:** grass halves your speed, ⚡ pads boost you, 🪙 coins pay extra, and karts bump gently. Stuck on the grass? You pop back onto the road.
- **Kart colour:** 8 colours, saved. **Stars:** 1st = 3, 2nd = 2, 3rd = 1 (best per track). Rivals stay close (they ease off when far ahead and speed up when far behind).
- **Ages:** Little has steering help and gentle rivals; Pro is faster with sharper rivals.

## 🎣 Fishing & Aquarium (on 🎢 Fun Park)
- **Fishing:** tap the water to cast. Nibbles wobble the float; tap at the big dip (❗). Then hold (button, screen or space) to reel the fish to your bucket while watching the line's tension: let go when it turns red or it snaps. Missing the dip or letting go too long lets the fish swim off.
- **Spots:** 🌿 Lily Pond, 🏞️ Rushy River (4 kinds found), 🌊 Sparkle Sea (8 kinds). 15 fish, Common to Legendary, each with a size; coins depend on rarity and size, plus 20 for a new kind.
- **Aquarium:** keep up to 12 fish or let them swim free. Tap the water to feed them (they race for the food, with hearts), tap a fish to meet it or set it free, and buy 6 decorations.
- **Fish book:** every kind with your biggest catch; missing ones show as shadows. One ⭐ per kind.
- **Ages:** Little's line never snaps and bites come quickly; Pro's bite window is short, tapping early scares the fish, and rare fish pull hard.

## 🖌️ Paint Studio (on 🌴 Sunny Isle)
- **Draw anything:** 14 brushes (pen, pencil, marker, crayon, paintbrush with bristles, watercolour, spray can, chalk, glitter, rainbow, neon, calligraphy, pattern and eraser), a 🪣 paint bucket, ⭐ stamps, 🦄 stickers, 🔷 shapes (outline or filled), 🔤 words in 4 fonts and a 💉 colour picker. Size and see-through sliders; a stylus draws thinner and thicker with pressure.
- **Any colour:** 24 ready colours, a surprise colour and a full colour chooser.
- **Paper:** 16 papers (white, sketchbook, notebook, squared, dotted, brown paper, art canvas, watercolour paper, chalkboard, black, pink and mint card, blue sky, sunset, starry night, see-through) in 4 sizes (landscape, portrait, square, banner), plus 8 colouring pages whose outlines stay on top while you colour.
- **Mirror drawing:** 🦋 mirror, ❄️ 4-way and 🔆 kaleidoscope. Undo and redo (40 steps, Ctrl+Z / Ctrl+Y), pinch or ➕➖ to zoom, ✋ to move around.
- **Then play with it:** 💾 save to your gallery (40 per player, kept on the device; 🪙 20 for the first, 5 after), 📤 share or download a PNG, ✨ bring it to life (wobble, bounce, dance, float, flip or party, with the paper cut away) or 🧩 turn it into a jigsaw (6 to 24 pieces). Your unfinished picture is kept for next time.

## 🎨 Doodle Lab
Draw it, and it comes alive!
- **🚗 Doodle Car:** draw a car body, tap on 2 or 3 wheels (small, medium or big), and watch it drive on the test track straight away. Its ⚡ speed, 🛞 grip, 🤸 balance and 🪶 weight come from the shape you drew. Name it, then drive it in 🏁 Hill Rally, where it can be upgraded like any other car and keeps its own best distance.
- **🎩 Doodle Hat:** draw a hat on your hero's head and they wear it in every game. It also shows in the 👗 Wardrobe as "My Doodle Hat".
- Tools: 10 colours, 3 brush sizes, a rubber that really rubs out, undo, ✨ magic tidy (smooths wobbly lines) and a clean page.
- Each player keeps 3 cars and 3 hats. Your first car and first hat give 🪙 20 each, and every doodle is worth a ⭐ Banana Star (up to 6).
- However you draw it, the car is made safe to drive: wheels always poke out below the body, tall cars get firmer springs and gentler wheelies, and tiny or giant drawings are resized to fit the road.

## 🏁 Banana Hill Rally

Hit the gas and the nose lifts up. Tap it for a wheelie, but hold it too long and you'll flip over! Ease off on steep hills. Spin in the air for flips. 🐣 Little mode never tips over; 🔥 Pro is wilder. Each 🏁 distance flag pays once per run.


Open it from **🎮 All games** on the main menu, or the **🏁 Hill Rally** garage on Banana Island.

- **9 cars**, all open: the Banana Buggy, Pawprint Jeep, Zoom Tuk-Tuk, **🏍️ Meow Moto** (a tiny stunt bike), Chonky Truck, Moon Rover, Rocket Kart, **🐾 Kitty Monster Truck** (giant wheels and cat ears) and the **🏎️ Banana Supercar** (the fastest).
- **🧃 Juice you can reach:** a full tank gets any car about 220–330 m, so juice cans are never more than about 200 m apart. Every world was checked with every car by a test driver, so no hill is impossible: Frosty Peaks has a new, fair map, its ice is a gentle frozen pond, and Volcano Valley's lava hop keeps you level instead of flipping you. It's open from the start (a brand-new player makes their hero first). Your hero drives a little car over bumpy, never-ending hills, with your pet riding on the back.

- **Gas:** → / D / the big right pedal. **Brake / reverse:** ← / A / the left pedal. In the air, gas tips you back and brake tips you forward.
- **Rocket Kart boost:** ↑ / Space / the 🚀 pedal (uses extra juice).
- Grab **🧃 Banana Juice** cans before your tank runs dry, and **coins** on the way. Do **🤸 flips**, **✈️ big air** and **🦄 wheelies** for bonus coins. A 🏁 flag waits every 100 m.
- **The 3.5-second gas rule:** on flat ground the car hugs the road for about **3.5 seconds** of non-stop gas, then the front wheel starts lifting more and more (keep holding and you flip and bonk). **Hills are different:** going uphill the car grips the slope so you can climb, and going downhill the nose never lifts. A ring around the GAS pedal fills up as you hold it and turns red just before the nose lifts; let go for a moment to reset it.
- **Obstacles and bridges:** 🪨 rocks, 🪵 logs, hay bales, snowballs and moon rocks to bounce over; 🌉 wooden bridges over rivers and wobbly **rope bridges** over deep chasms (+10 🪙 each); 🦘 **JUMP! ramps** with a downhill landing (+15 🪙 for flying off); 🟤 slippery **mud**; 📦 **crates** to smash (+3 🪙); ⏩ **speed pads** that zoom you forward; and 🍄 **bouncy springs** that boing you into the air. Land flat on both wheels for a ✨ **perfect landing** (+15 🪙). Tap 📯 for the horn.
- **🎯 Challenges:** 36 goals in 12 levels, three at a time (shown at the start of each run; tap 🎯 to open them again). Smash crates, cross bridges, fly off ramps, do double flips, hit 90 km/h, drive far in every world and more. Each goal pays coins, and the next one slides in straight away. Your level and current goals are in the garage. The results screen shows crates, bridges, jumps, perfect landings, best air and top speed.
- If your hero's head bonks the ground, the run ends with dizzy stars (no crashes!). In **Calm mode** the car just flips back upright and costs a little juice.
- **Garage:** spend coins on Engine, Tyres, Springs, Fuel Tank (and Boost), buy new cars (Banana Buggy, Pawprint Jeep, Zoom Tuk-Tuk, Chonky Truck, Moon Rover, Rocket Kart), and pick a world.
- **6 worlds:** 🍌 Banana Meadow, 🏜️ Dune Desert (slippy sand), ❄️ Frosty Peaks (ice patches), 🌙 Moon Base (low gravity!), 🌴 Jungle Vines (bridges and mud), 🌋 Volcano Valley (bouncy lava). Drive far enough to unlock the next one, or pay coins.
- A **📅 Daily Challenge** pays bonus coins, and milestones win a 🏁 Racing Helmet, 🥽 Speedy Goggles and **🐢 Turbo the turtle** (+10% fuel). Your records are in the 📖 Journal.

## 👽 Surprise: the alien invasion!

Somewhere in **Level 2 or Level 3** (the game secretly picks one), the sky turns dark, sirens wail and a UFO swoops down to **kidnap your pet** (or your buddy). Then **ZORGAX** lands: a scary alien with glowing red eyes, sharp teeth and tentacle legs, and the music gets LOUD and spooky.

- **Fight back:** you get the 🍌 **Banana Blaster**. **Tap or click on the alien** to blast it (F also fires). Its glowing eyes take **double damage**.
- **Dodge:** jump over its slime balls and its eye-laser. Pop the drones it sends for +5 🪙 each. Shots bounce off its purple shield, so wait for it to drop.
- **Three phases:** Zorgax gets angrier, teleports and finally gets **enraged** (the music speeds up).
- **Nothing scary happens to you:** if you lose your ❤️ shields, you get back up and keep fighting.
- **Rescue:** pop the bubble to free your pet. You win +300 🪙, the 👾 **Alien Antenna** hat, a trophy in the Journal, and a new pet: 👾 **Blip the baby alien**, who zaps coins to you.
- **Rematches:** after you've won, Zorgax sometimes comes back for a rematch when you replay Level 2 or 3.
- **Settings:** parents can switch alien invasions off in ⚙️ Settings. **Calm mode** makes the fight gentler: quieter music, no flashing and 5 shields. Add `?alien` to the address to make him appear straight away for testing.

**Explore countdowns** no longer make you wait. They finish as soon as you've walked through most of the level (watch the 🗺️ %), or you can tap **Done exploring ▶** after 15 seconds.

**Species skills:** 🐱 cats **climb** rocky walls (hold ▲ against them). 🐔 Chicken Bananas **glide** (hold ▲ while falling) and ride warm updrafts. Everyone can **swim** (▲ paddles up, ▼ dives).

**Pets** (🐾 Pet Den on the map): 🐞 Banana Bug, 🦊 Kit, 🦀 Pinchy, 🦉 Hootie, 🐶 Bean and 🦋 Flutter. The pet you choose follows you through every level and has a helper perk: a coin magnet, a coin sniffer, finding buried treasure, a night glow, a warning bark, or slower hunger. Tap your pet to pat it, and tap your buddy to chat.

**Stars:** every level has ⭐⭐⭐: one for finishing it, one for finding every hidden 🪙 coin, and one for finding Dr. Peel's secret 📜 lab note. Read the notes and the Friend Book in the 📖 **Journal**.

**After the ending:** decorate your 🏠 **house** with furniture from the shop. You can replay any level to earn more stars.

There's no scary dying. If hunger 🍌 or thirst 💧 runs out, your hero takes a nap and wakes up at the last checkpoint.

## 🦄 Unicorn friends

Three shy unicorns live in the magical places: 🌈 **Sparkle** in the Whispering Forest (Level 2), 🐚 **Coral** at the Sunny Shore (Level 3) and 🌙 **Moonbeam** on Starlight Mountain (Level 4). Walk up and **tap the unicorn** (or press **U**) to say hello, and it becomes your friend forever.

Tap the 🦄 button (or the unicorn) to choose what it does:

- 🚶 **Walk with me** – it follows you everywhere, even into the next level.
- 🏇 **Let me ride you** – gallop super fast and jump high.
- 🌳 **Wait here** or 🏠 **Go home**.
- 🌟 **Make a wish** – once per level: +50 🪙 and full energy.

While your unicorn walks with you (or carries you), its magic saves you:

- 🌈 **Rainbow Shield** blocks the alien's slime, drones and lasers.
- ✨ **Horn Beam** zaps Zorgax and his drones with a rainbow.
- 💖 **Healing Glow** fills your 🍌 and 💧 before you get sleepy.
- 🫧 **Magic Rescue** lifts you out of the deep river, and gets you straight back up if the alien knocks you down.

Each unicorn has a favourite power that is extra strong (⭐ in the unicorn menu).

## 🎁 Little extras that make it nicer

- **💾 Your save is safe.** The game keeps a spare copy of your save. If the main save ever breaks, it comes back from the spare. In ⚙️ Settings, **💾 Backup code** gives you a code (copy it or download it as a file) and **📥 Restore** brings everything back from that code, on this device or another one.
- **🛍️ No extra purchases · 🤝 No strangers:** this promise is on the title screen. The website has no ads; the iOS app has kind ads only (see below).
- **📬 Friday Post:** every Friday a post box bobs on Banana Island with a small present (something to wear plus coins). If you've been away for more than 3 days, a **welcome back** present is waiting too.
- **🧩 Block Pop is kinder:** clearing 2 or more lines at once pops up a cheer ("Great!", "Perfect!", "Amazing!", "BANANAS!"), and every 1,000 points gives you a free shuffle.
- **👻 Hill Rally ghost:** after a new best, a see-through "your best" car drives next to you on your next try in that world, so you can race yourself.
- **🔤 B-A-N-A-N-A letter hunt (Banana Dash):** letters appear on the track in endless runs. Collect all six over the day to spell BANANA for +60 coins each time.
- **🎉 Two new Party Pack games** (both work with computer players):
  - **🎈 Balloon Pump:** tap PUMP as fast as you can for 20 seconds. Each balloon you blow up until it goes POP scores one, and the most pops wins.
  - **🚦 Green Light:** wait for the light to turn green, then tap first. Tap too early and you sit the round out.
- **📮 Stamp facts:** every Lahore landmark stamp now comes with a short fun fact (read aloud if you like).
- **🐱 Hidden kittens:** 12 kittens are hiding by trees around Lahore. Walk close to one to find it (+10 coins each). The 📱 Phone's passport counts them.
- **⚙️ Comfort settings:** **🗣️ Read words aloud** (for little readers, in every age mode) and **🐢 Less flashing and shaking** (turns off screen shake, camera flashes and bouncy animations).

## 🪙 Coins, unlocks and 📺 kind ads

**Coins unlock better things.** Games and levels are all open, but these cost coins (anything you already use stays yours):

| What | Where | Price |
|---|---|---|
| Hill Rally cars | 🔧 Garage | Jeep 1,500 · Tuk-tuk 2,500 · Moto 3,500 · Truck 4,000 · Rover 6,000 · Monster 7,000 · Rocket 9,000 · Supercar 12,000 |
| Hill Rally worlds | 🔧 Garage (or drive far enough in the world before) | 1,000 · 2,000 · 3,000 · 4,500 · 6,000 |
| Plane parts | 🛠️ Hangar | 120–300 |
| Characters | 🎨 Character Studio (your first character is any kind, free) | 🐰 Bunny 300 · 🦊 Fox 500 · 🐼 Panda 800 · 🦜 Parrot 1,200 |
| Hats, glasses, pets, power upgrades | 🛒 Banana Bazaar | as marked |
| ✈️ A world city (Lahore) | Sky Port check-in | 200 return |

**Balance:** a good Hill Rally run earns about 100–300 🪙, and daily challenges, 🎯 challenges and milestones add a few hundred more. So the first new car or world takes about a day of play, and the top items take a couple of weeks. Videos are a small bonus on top, never the main way to earn.

**📺 Kind ads (iOS app only, never on the website, never for 🐣 Little profiles, never during play).** Every video is the player's choice:
- **📺 +200** next to your coins (island, town, home, shop, garage, story map, phone), and "Need more coins?" when something costs more than you have;
- **📺 Double your coins** (up to +300) on results cards, and **📺 Keep going** once a run (Hill Rally: refill your juice; Banana Dash: one more life);
- **🎟️ Ticket Jar** at the Sky Port check-in and in 📱 Phone ▸ Map: each video adds 🪙 500 to a jar that only pays for world-city tickets, so 10 videos fill a Lahore ticket.
- **Closing ads:** every full-screen ad has Google's own ✕ close button (it appears after a few seconds). The game pauses and goes quiet while an ad is open and carries on when it's closed. Closing a reward video early is always allowed: you just don't get that reward. No full-screen ad in the middle of a Lahore career mission.
- Limits: 6 coin videos and 10 jar videos a day. A full-screen ad may show when you leave a game-over card or come back to the island, but not in the first 3 minutes and not more than once every 4 minutes. Settings live in `js/core/AdsConfig.js`; coin locks in `js/core/Open.js` (`SHOP_LOCKS`).

## 🔔 Play reminders (iPhone and iPad app)

- **Local notifications** (`@capacitor/local-notifications`): the phone schedules them itself, so there is no server, no push and no data leaves the device. The App ID needs **no Push capability**.
- **Off until a grown-up turns them on** in 📱 Phone › 👪 Parents (behind the maths gate). Only then does iOS ask for permission.
- **Gentle:** at most one a day at 4, 5 or 6 pm, only on days nobody has played (every open and close plans again from tomorrow), and they fade out: 1, 2, 4 and 7 days later, then stop.
- **Kind messages only:** "🐾 Mango misses you!", "📬 A new Daily Postcard!", "🌱 The garden grew!". Never about ads, coins or buying, and no "you lost your streak".
- **Code:** `js/core/Reminders.js` (the pure `plan()` is tested in Node).

## 🏠 Home designer, 📖 Banana Book, 🍼 growing pets and 🗓️ garden seasons

- **🏠 Your home** (📱 Phone ▸ My Home, or 🛒 Shop ▸ Home designer)
  - **Rooms:** 4 rooms (living room, bedroom, kitchen and a garden yard).
  - **Decorate:** tap **✏️ Decorate**, buy furniture from 9 themed sets and place it anywhere. Drag to move; you can also flip it, bring it to the front, or put it away.
  - **Set bonus:** finish a set of 4 in one room for a bonus of 🪙 150.
  - **Walls and floors:** wallpapers and floors to choose from.
  - **Saved looks:** 3 saved looks per room.
  - **Play mode:** tap things to use them (play the piano, switch lamps on and off), tap the floor to walk, and pat your pets. **🔔 Invite a friend** brings a visitor who says what they think of your home.
  - **Old saves:** furniture from older saves moves into the living room.
- **📖 Banana Book:** one sticker book for everything you collect. It covers pets, grown-up pets, kittens, Lahore stamps, foods, words, garden finds, surprises, games, unicorns, rally and home sets.
  - Finishing a page gives coins plus a prize you can only get there, such as the golden pet palace, the arcade machine, a rainbow arch or a rickshaw.
- **🍼 Pets grow up:** pets go from Baby to Junior to Grown-up through feeding, baths, play and brushing in the 🐾 Pet Den, and by walking in town together.
  - Care for a grown-up on 5 different days and it turns **✨ Golden**.
  - Nothing ever goes down: no hunger, no sad pets. Pets you had before this update are already grown-ups.
- **🗓️ Garden seasons** (real calendar months):

  | Season | Seed in the shop | Special surprise |
  |---|---|---|
  | 🌸 Spring | 🌼 Basant marigold | 🌸 Blossom fruit |
  | ☀️ Summer | 🥭 Mango tree | 💦 Monsoon fruit when it rains (July and August) |
  | 🍂 Autumn | 🍎 Apple tree | 🌕 Harvest Moon fruit at night |
  | ⛄ Winter | 🍊 Kinnow orange | ⛄ Snowman fruit when it snows |

  The weather follows the season too. Seasonal plants never die, so a mango tree keeps fruiting all year.

## Project layout

```
index.html            canvas + HUD + menu layers
css/                  base, ui (menus/panels), hud (controls), animations
js/main.js            starts everything
js/config.js          all the tuning numbers (speeds, timers, coins…)
js/core/              Game loop, Scene, Input, Save, Audio, Camera, Physics, Renderer helpers
js/entities/          Character (layered cat/chicken drawing + cosmetics), Player, NPC, Scientist, Pickup, Critters (animals), Follower (pets & buddy), Alien, Unicorn, SpaceFolk (Glim, Wobblers, Moon Bunnies, Twinkle, the Gloom Crown), BlockFolk (Chapter 3 friends, Grumblock, Crumblers, Puffsheep)
js/systems/           Tasks, Needs, Economy, Rewards, Powers, Pets, Particles, Dialogue, Blocks (block types, recipes, the grid), Builder (build mode + hotbar)
js/scenes/            Title, CharacterSelect, Customise, Name, WorldMap, Level, Reward, Ending, House, Story (storybook pages), Build (My Build World)
js/minigames/         CapsuleEscape, Race, FriendshipForm, KiteRun, TurtleEscort, Surf, StarCatch, Stargaze, Rescue, CureMaker, AlienBattle, GloomSwarm, RocketFlight, CrownBattle, MineCart, BalloonFlight, SandChase, GrumblockBattle, TeamBuild
js/world/             BaseWorld (shared) + Street, Forest, Beach, Mountain, Lab, Moon, Bloop, Ship worlds, and BlockWorld (all of Chapter 3)
js/ui/                HUD, TouchControls, Shop, Wardrobe, Settings, PowerWheel, PetDen, Journal, Workbench, Toast
data/                 levels/level1–13.json, cosmetics.json, shop.json, powers.json, pets.json
```

All the art is drawn in code, so there are no image files yet. Characters are built from layers (tail → legs → body → pattern → head → face → cosmetics), which is why any fur colour and any mix of cosmetics works. All the sounds are synthesised with the Web Audio API.

## Making a new level

1. Add `data/levels/levelN.json`. It sets `world`, `music`, `width`, its `objects` and its `tasks`. The task types are `timer`, `collect`, `talk`, `useItem`, `reach`, `action`, `usePower` and `minigame`, plus the block tasks `gather`, `craft`, `place` and `build` (a blueprint). A task can `grant` items, coins, hearts, a power, a pet, a friend, an outfit, blocks or tools. Block levels use `"world": "block"` with `terrain`, `trees`, `art` and `blueprints` written as little text pictures.
2. Add a world class that extends `BaseWorld` for the art, and register it in `WORLDS` in `js/scenes/LevelScene.js`. New minigames go in `MINIGAMES`.
3. Add the level to `LEVELS` in `js/scenes/WorldMapScene.js`.

## Put it on the web (free)

1. Push this folder to a GitHub repository.
2. In the repository, go to **Settings → Pages → Deploy from branch → main / root**.
3. Your game is live at `https://<your-username>.github.io/<repo-name>/`. On a phone, use **Add to Home Screen** to play it like an app.

## ✈️ Sky Port (island 3)

Cross the bridges past Sunny Isle to reach the airport island. Planes take off from the runway all day.

- **🛄 Sky Port Terminal**: walk around a big airport (tap where to go, or use the arrow keys), then:
  - read the 🛫 departures board;
  - 🎫 check in: pick where to go and your seat (window seats!), and get a boarding pass;
  - 🛃 security: spot what's not allowed in each bag;
  - 🛍️ duty free: buy souvenirs for your passport shelf;
  - ☕ café: make the orders right to earn coins;
  - 📸 photo booth; 🧳 baggage carousel: find your bag;
  - chat with travellers, and wave at the planes outside;
  - 🚪 board at the gate and fly to Banana Island or Sunny Isle.
- Collect all 10 📘 passport stamps (🪙 10 each, plus 🪙 50 for a full passport). Each stamp is a ⭐ Banana Star.
- **🛠️ Plane Hangar**: build your own plane.
  - Pick a body, wings, tail, engine and nose. Each part changes ⚡ speed, 🪽 lift, 🔄 turning and 🚀 boost.
  - Fancy parts cost coins. Rocket parts unlock with a full 📘 passport.
  - Paint it (12 colours and 7 patterns), give it a tail number, stick on up to 8 stickers, and draw a picture for the tail fin.
  - 🧪 Test flight: take off, loop-the-loop and land.
  - Keep up to 3 planes and pick the one you fly. It waits outside the Terminal windows, flies you between islands and parks outside the Hangar.
  - Your first plane is worth 🪙 20, and planes and parts earn up to 6 ⭐ Banana Stars.
- **🛫 Fly!**: fly the plane you built to 6 places.
  - The places are 🏝️ Banana Island, 🌴 Sunny Isle, 🕌 Lahore, 🏔️ Snowy Peak, 🦜 Jungle Falls and 🌙 the Moon. The Moon needs a 🚀 rocket engine.
  - Hold to climb and let go to glide. 🚀 Boost when you need speed.
  - Fly through rings (a gold-ring chain builds a combo), grab 🍌 bananas and hidden ⭐ star coins, and dodge birds, kites, storms and asteroids.
  - Land gently on the runway for a "Butter landing!".
  - Each route gives up to 3 ⭐. Reaching a new place gives 🪙 25 and a 📮 postcard for your passport, and opens that place for flights from the Terminal.
  - Your plane's parts change how it flies: ⚡ speed, 🪽 lift, 🔄 turning and 🚀 boost.
- **🗼 Control Tower**: run the whole airport from above.
  - Tap a plane in the sky to clear it to land. Only one plane can use a runway at a time ("🛑 Runway busy!"), and planes never crash.
  - Tap a glowing gate to park it, then tap 🧳 for bags and ⛽ for fuel. Passengers 👥 get on by themselves.
  - Tap the ready plane to push it back, then tap it at the runway to take off (🪙 3 each, 🪙 6 for a ✨ VIP).
  - Planes in the sky can only wait so long: if their patience ring runs out, they fly to another airport. Keep everyone 😀 happy.
  - 8 shifts, from 🐣 First day (2 gates) to 🏆 The Big Day (2 runways, 4 gates, ⛈️ storms and a ✨ VIP rush). Your own Hangar plane arrives as a VIP from shift 3.
  - Each shift gives up to 3 ⭐ (up to 24 in all). Your first finished shift earns the 🏅 Controller badge in your passport.
  - 🐣 Little mode: planes wait forever, the trucks come by themselves and a 👆 hand shows what to tap. 🔥 Pro mode is faster, with a Game Center leaderboard.
