# 🐱🍌 Cats and Bananas

A cosy, peaceful 2D adventure for phones, tablets and computers, built with plain **HTML + CSS + JavaScript**. You don't need a game engine or a build step.

**Playable now:** character creation and the full **Level 1 ("The Green Capsule")**, plus the reward boxes, shop, wardrobe, settings and world map. Levels 2–5 appear on the map as "coming soon".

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
| Pause | ⏸ | Esc |

## What's in Level 1

1. **Capsule:** wake up in green liquid, tap the floating 🔧 wrench, then tap the **20 bolts**. Dr. Peel snores, snorts (a 1-second warning), then **looks for 2 seconds every 5 seconds**. If you get caught, 3 bolts screw back in. When the capsule pops open, **swipe** to jump out.
2. **Street tasks** (each one gives +50 Mew Coins):
   - Roam the street for 2 minutes.
   - Find Mrs. Peapod's 3 apples, then bring them back to her.
   - Eat the onion she gives you (🧅 3× speed and big jumps for 30 s).
   - Find the drain and drink from it.
   - Race Zippy to the fountain. Win or lose, you become friends.
   - 🌱 **Earth power** unlocks. Use it to grow a vine ladder, then climb to the rooftop treasure.
3. **Reward boxes:** face paint 🎨 or heart and star stamps 💖. The box you don't pick is saved for after Level 2.

There's no scary dying. If hunger 🍌 or thirst 💧 runs out, your hero takes a nap and wakes up at the last checkpoint.

## Project layout

```
index.html            canvas + HUD + menu layers
css/                  base, ui (menus/panels), hud (controls), animations
js/main.js            starts everything
js/config.js          all the tuning numbers (speeds, timers, coins…)
js/core/              Game loop, Scene, Input, Save, Audio, Camera, Physics, Renderer helpers
js/entities/          Character (layered cat/chicken drawing + cosmetics), Player, NPC, Scientist, Pickup
js/systems/           Tasks, Needs, Economy, Rewards, Powers, Particles, Dialogue
js/scenes/            Title, CharacterSelect, Customise, Name, WorldMap, Level, Reward
js/minigames/         CapsuleEscape, Race
js/world/             StreetWorld (Level 1 layout + art)
js/ui/                HUD, TouchControls, Shop, Wardrobe, Settings, PowerWheel, Toast
data/                 levels/level1.json, cosmetics.json, shop.json, powers.json
```

All the art is drawn in code, so there are no image files yet. Characters are built from layers (tail → legs → body → pattern → head → face → cosmetics), which is why any fur colour and any mix of cosmetics works. All the sounds are synthesised with the Web Audio API.

## Adding Level 2 (the Whispering Forest)

1. Copy `data/levels/level1.json` to `level2.json`. Change the objects (trees, berries, Qaimi/Quimi) and the task list. The task types are `timer`, `collect`, `talk`, `useItem`, `reach`, `action`, `usePower` and `minigame`.
2. Add a `ForestWorld.js` next to `StreetWorld.js` for the forest art (and the friendship-form minigame).
3. In `js/scenes/WorldMapScene.js`, set `playable: true` for level 2.

The reward boxes for Level 2 already work: the box you missed in Level 1, or 500 Mew Coins.

## Put it on the web (free)

1. Push this folder to a GitHub repository.
2. In the repository, go to **Settings → Pages → Deploy from branch → main / root**.
3. Your game is live at `https://<your-username>.github.io/<repo-name>/`. On a phone, use **Add to Home Screen** to play it like an app.
