# 🐱🍌 Cats and Bananas

A cosy, peaceful 2D adventure for phones, tablets and computers, built with plain **HTML + CSS + JavaScript**. You don't need a game engine or a build step.

**Playable now:** the whole adventure. Make your hero, play all **5 levels**, collect **pets** that follow you, and reach the happy ending in **Banana Haven**, where you get your own house to decorate.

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

## The five levels

Each level adds a new way to play.

| Level | New idea | What you do |
|---|---|---|
| 1 · 🧪 The Green Capsule | Stealth bolts and a super bouncy street | Unscrew 20 bolts while Dr. Peel naps, help Mrs. Peapod, race Zippy, and get 🌱 **Earth** power |
| 2 · 🌲 Whispering Forest | Bouncy mushrooms and best friends | Meet **Qaimi** (cat) or **Quimi** (Chicken Banana) and fill in the **Friendship Form**. Then pick berries, grow a bridge, run with a kite to get 🌪️ **Wind**, and blow away a leaf pile to find 🦊 Kit |
| 3 · 🏖️ Sunny Shore | Swimming and a rising, falling tide | Lead 5 baby turtles to the sea (shoo the seagulls!) and get 🌊 **Water**. Water the flower beds, find 🦀 Pinchy in a sandcastle, then have a surf contest with Gully |
| 4 · 🌌 Starlight Mountain | Night lighting, climbing and gliding | Light the lanterns, catch falling stars for 🌌 **Space** power, lift a boulder, and join the dots of the constellations. Professor Hoot gives you 🦉 Hootie |
| 5 · 🏡 Home Sweet Lab | Stealth walking | Hide behind cover while Dr. Peel looks around, rescue 3 friends from capsules (🐶 Bean becomes your pet), brew the cure with all 4 powers in order, wake up Pip, and party! |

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

## Project layout

```
index.html            canvas + HUD + menu layers
css/                  base, ui (menus/panels), hud (controls), animations
js/main.js            starts everything
js/config.js          all the tuning numbers (speeds, timers, coins…)
js/core/              Game loop, Scene, Input, Save, Audio, Camera, Physics, Renderer helpers
js/entities/          Character (layered cat/chicken drawing + cosmetics), Player, NPC, Scientist, Pickup, Critters (animals), Follower (pets & buddy)
js/systems/           Tasks, Needs, Economy, Rewards, Powers, Pets, Particles, Dialogue
js/scenes/            Title, CharacterSelect, Customise, Name, WorldMap, Level, Reward, Ending, House
js/minigames/         CapsuleEscape, Race, FriendshipForm, KiteRun, TurtleEscort, Surf, StarCatch, Stargaze, Rescue, CureMaker
js/world/             BaseWorld (shared) + Street, Forest, Beach, Mountain, Lab worlds
js/ui/                HUD, TouchControls, Shop, Wardrobe, Settings, PowerWheel, PetDen, Journal, Toast
data/                 levels/level1–5.json, cosmetics.json, shop.json, powers.json, pets.json
```

All the art is drawn in code, so there are no image files yet. Characters are built from layers (tail → legs → body → pattern → head → face → cosmetics), which is why any fur colour and any mix of cosmetics works. All the sounds are synthesised with the Web Audio API.

## Making a new level

1. Add `data/levels/levelN.json`. It sets `world`, `music`, `width`, its `objects` and its `tasks`. The task types are `timer`, `collect`, `talk`, `useItem`, `reach`, `action`, `usePower` and `minigame`. A task can `grant` items, coins, hearts, a power, a pet or a friend.
2. Add a world class that extends `BaseWorld` for the art, and register it in `WORLDS` in `js/scenes/LevelScene.js`. New minigames go in `MINIGAMES`.
3. Add the level to `LEVELS` in `js/scenes/WorldMapScene.js`.

## Put it on the web (free)

1. Push this folder to a GitHub repository.
2. In the repository, go to **Settings → Pages → Deploy from branch → main / root**.
3. Your game is live at `https://<your-username>.github.io/<repo-name>/`. On a phone, use **Add to Home Screen** to play it like an app.
