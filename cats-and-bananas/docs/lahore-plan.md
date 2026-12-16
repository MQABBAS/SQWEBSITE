# 🇵🇰 Lahore plan: Banana World

## Context
- **The question:** the user asked "So is Lahore city available".
- **What exists today:**
  - a 🪙 10,000 return ticket at Sky Port check-in;
  - the Fly! route to Lahore;
  - a postcard when you land;
  - the visa clock and the phone visa card (`js/world/Visa.js`, `Travel.js`, `js/hub/World.js` CITIES).
- **What's missing:** you can't walk around the city.
- **The decision:** the user chose **Lahore first**, so Lahore swaps places with Paris in the build order. Paris comes next.
- **Engine:** the W0 engine (`js/sim/*`, `js/world/gen/Town.js`, `WorldScene`, `InteriorScene`, Dialogue 2, Voice, Music, Quests) is reused. It is turned from "one town" into "any map".

**Decision:** the user chose the **full Lahore city** (not the taster), shipped as one release.

## Careers in Lahore: the next release (L2), not this one (the user asked to keep this in the plan)
- **L1 (this release)** builds the city.
- **L2 (straight after)** adds the careers in Lahore, on top of the city.
- **What L2 needs first:** ranks and uniforms, the police station with police cars and chases, Fame and 🍌 Banana News, the guard AI (`Guards.js`), and the town hall with elections.

| Career | Lahore missions (from §7) | Extras |
|---|---|---|
| 👮 **Police officer** | #18 Bazaar Bangle Theft (a rickshaw chase through Anarkali, questions in Urdu), #19 Stadium Security (cricket final, lost child, missing trophy), #20 Food Street Fakes (fake banknotes, trace the printer) | A Lahore police station; you start as a cadet (uniform, bike patrol) |
| 🕵️ **Detective** | #6 Shalimar Fountains Run Dry, #7 Sheesh Mahal Light Riddle, #8 The Copied Truck Art, #9 The Secret Biryani Recipe | |
| 🌟 **Celebrity** | #7 Film City Dance Number, #8 Celebrity Cricket for Charity, #9 TV Cooking Show, #10 Truck Art Album Cover | Bodyguards Bruno 🦍 and Bella 🐻‍❄️, a private car with a police escort, Banana News reporters popping up |
| 🏛️ **Mayor** | #10 Green Lahore, #11 Rickshaw Lanes, #12 Night Food Market | Guards Rocco 🐘 and Nina 🐆 and an official car |

- **Everyday jobs** (chai maker, jalebi maker, rickshaw driver, kite maker) already start in L1 through the minigames.
- **A faster option, kept for later:** a 👮 police-cadet starter (uniform, bike patrol and the bangle-theft chase) could be pulled into L1, adding about 2–3 hours. For now this is not chosen: the city ships first, then careers.
- **Paris, London, Madrid, Rome and Moscow** get the same careers in their own city releases. The full 30 + 25 + 25 + 25 missions stay as listed in §7.

## ✨ More Lahore: bigger and more interesting (the user asked: "expand more, add more")
These come in releases after L1 (the city). **L1 → L1.5 More Lahore → L2 Careers → L3 Festivals and seasons.** Each is shipped and tested like the others.

### L1.5 "More Lahore" (about 4–5 h)
**🗺️ More places on the map** (the map grows to the east and south):
- **🌸 Shalimar Gardens:**
  - three terraces of fountains and peacocks;
  - a "fountain music" minigame: turn the fountains on in the right order to play a tune;
  - evening lights.
- **🏛️ Lahore Museum and the big old cannon outside:**
  - an art-and-history hunt: find 8 treasures from a picture list, earning a sticker for each;
  - a friendly guide says "Bohat acha!".
- **🦒 Lahore Zoo:**
  - an animal-spotting sticker book (20 animals);
  - help the keeper feed the giraffes and count the ducks (a little maths game).
- **🏏 Cricket stadium:**
  - a full match with the crowd cheering;
  - you can bat, bowl or be the 12th player bringing drinks.
- **🌊 Canal Road:**
  - kids splash in summer;
  - paper-boat races in the water;
  - lit-up floats at night.
- **🚇 Orange Line metro:**
  - the first city train you can ride inside;
  - a carriage view with the city going past, announcements in Urdu and English, and a seat by the window;
  - a passenger to chat with;
  - stations that link the areas;
  - this tests the train system that Paris and London use later.
- **🐴 Tonga (horse cart) rides** through the Walled City lanes, with clip-clop sounds; the driver tells a short story about each gate.
- **🛍️ Liberty Market:** clothes, shoes and toys. A **bargaining game:** "Kitnay ka hai?" → "Bohat mehenga!" ("too expensive!") → meet in the middle. The better your Urdu, the better the price.

**🍛 Taste of Lahore, a food sticker book (20 dishes):**
- Each dish is a quick minigame:
  - **golgappay:** fill without spilling;
  - **paratha:** flip at the right time;
  - **lassi:** shake to the beat;
  - **kulfi:** pick the flavours in order;
  - **chaat:** mix the toppings the customer asks for;
  - **jalebi** and **chai** come from L1.
- **Breakfast:** nihari and halwa puri on Sunday mornings only, so it's worth coming back.
- **🥭 Mango season:** a summer mango-tasting game (sweet, sour, juicy) and a mango-sharing quest for the neighbours.

**🎨 Make your own:**
- **Tailor shop:** design your own shalwar kameez or kurta (colour, pattern, embroidery), get measured in a cute little scene, then wear it in the 👕 Wardrobe in every game.
- **Mehndi designer:** draw a mirror-image henna pattern on a hand (the symmetry tool reuses Doodle Lab). It's saved as a sticker.
- **Kite designer:** paint your kite in the kite shop, then fly it in the park.
- **Truck-art painting** (from L1) can also paint your hotel door and your own rickshaw.
- **Bangle stall:** mix and match colours, then give a set as a gift to a friend for ❤️.

**🐦 Animals:**
- feed the pigeons in Wazir Khan square: scatter seeds and a whole flock swoops in;
- peacocks at Shalimar, which open their tails if you're quiet;
- a parrot fortune-teller who picks a card with a fun riddle that hints at a secret;
- bazaar cats that need rescuing (a kitten stuck on an awning);
- donkey carts and a goat that follows you if you give it a leaf.

**🔍 Secrets and collecting:**
- **🍌 golden bananas:** 100 hidden around Lahore, on rooftops, in haveli courtyards, under stalls and in tonga seats;
- **📮 landmark stamps:** 10 Lahore stamps for the Passport;
- **🏮 Old Fort lantern trail:** a friendly, bright secret tunnel under the Old Fort that ends at a treasure room of old coins (stickers);
- **🌙 a secret haveli rooftop:** found by following pigeons. At night you can see the whole city lit up, and it plays a special calm music piece.

**👨‍👩‍👧 Ayesha's family, deeper:**

| Family member | What you do together |
|---|---|
| **Nani** (grandma) | Story time about old Lahore; cooking with her (kheer, step by step) |
| **Ali** (little brother) | Lane cricket and a marbles game |
| **Abbu** (her dad, a rickshaw driver) | He gives you free rides after you help him fix his rickshaw |
| **The family's pet goat, Badal** | You feed him |
| **The whole family** | **Rooftop sleepover:** charpai beds under the stars, a ghost-story game where the ghost is a friendly owl, then breakfast |

Friendship ❤️ levels unlock each of these.

**🏏 More sports:**
- **kabaddi:** a safe tag game in the park;
- **polo:** on a pony, in a simple side view;
- **kite tournament:** the park cup, string against string only;
- **gilli-danda:** a classic street game, as a timing minigame.

**☀️ Weather and time of day:**
- **summer noon:** it's hot, so people rest in the shade and drink stalls are busy, and you can hand out cold drinks for ❤️;
- **🌧️ monsoon rain:** puddles to splash in, umbrellas, frogs, paper-boat races and the smell-of-rain sparkle;
- **🌫️ winter fog:** carry a lantern, use the guide map, and enjoy cosy chai and roasted peanuts;
- **🌙 night:** the Food Street lights, and quiet lanes with lamps.

**🗣️ More Urdu, used in real moments:**
- about 30 phrases, for example "Ek chai, please", "Kahan hai…?" ("where is…?"), "Bohat mehenga!", "Mubarak ho!" ("congratulations!"), "Khuda Hafiz" ("goodbye"), the numbers 1–10 for paying, and the colours for the bangle stall;
- people answer differently when you use them.

**📮 Daily Postcard (Lahore):** 3 small, optional things each day, for example "feed the pigeons", "try a new dish", "say Shukriya 3 times". There is never a penalty for missing them.

### L2 Careers in Lahore: more ideas (on top of the §7 missions above)

| Career | Extra mission ideas |
|---|---|
| 👮 **Police** | **Kite String Chaos:** kites tangled over Mall Road, so clear them and direct traffic with the whistle. **Lost at Anarkali:** a child is lost in the bazaar, so use the announcements, ask the stallholders, and reunite the family. **Rickshaw Race Safety:** keep an unofficial rickshaw race safe and turn it into a proper fun race. **Night Patrol on Food Street.** |
| 🕵️ **Detective** | **The Missing Mango Crate:** footprints in mango juice. **Who Ate the Kulfi?:** a melting-time clue. **The Fort's Echo Riddle:** find the room by sound. **The Haveli Map:** an old map on a wall points to the secret rooftop. |
| 🌟 **Celebrity** | **Banana Studio Session:** record a song with harmonium and tabla players (a music maker using Music.js). **Lahore Film Premiere** on Mall Road, with the guards and police escort. **Truck-Art Fashion Show.** **Celebrity Kite Cup** for charity. |
| 🏛️ **Mayor** | **Green Canal:** plant trees along Canal Road. **Clean Ravi Day:** river clean-up volunteers. **Basant Safety Plan:** make kite-flying safe (cotton string only, open fields, no rooftops). **Design a new Food Street stall layout.** **Cool Lahore:** water stations and shade for summer. |

### L3 Festivals and seasons in Lahore (about 3 h, shows on real dates)
- **🪁 Basant (spring):**
  - yellow everywhere, a kite sky over the park, a yellow-clothes outfit, the safe kite cup;
  - it happens in open parks only, never on rooftops.
- **🌙 Eid:**
  - spot the moon from the roof the night before;
  - mehndi on your hands, new clothes from the tailor;
  - share sweets with neighbours (a delivery quest);
  - Eidi gift coins from Ayesha's family;
  - a fun fair with a swing ride.
- **🇵🇰 Independence Day (14 August):** green and white flags, painting your face, a parade, and a fireworks show at Minar-e-Pakistan.
- **💃 A family wedding:**
  - Ayesha's cousin is getting married;
  - mehndi night with a dholki dance rhythm game;
  - help decorate (lights, flowers);
  - the baraat arrives on a decorated horse;
  - a big meal.
### 💍 Pakistani weddings: a full shaadi you can attend (the user asked; part of L3)
You get a wedding card from Ayesha's cousin, **Zara**, who is marrying **Hamza**. The phone gets a 📅 invitation, and the wedding is several events over several game days. You can attend more weddings later (random invitations from friends you've reached ❤️3 with).

**👰 The bride and 🤵 the groom, drawn with care (`js/entities/rigs/person.js` outfits):**
- **Bride:** a red and gold lehenga or gharara with an embroidered dupatta over her head, jewellery (a maang tikka on her forehead, a nath nose ring, bangles), and mehndi on her hands. She wears yellow for the mehndi night, red for the baraat, and a soft pastel for the walima.
- **Groom:** a cream or gold sherwani with a turban (kulla) and a sehra (a flower veil) on the baraat day, a money garland, and khussa shoes.
- **Everyone else** dresses up: you choose a wedding outfit at the tailor (kurta, shalwar kameez, lehenga, waistcoat).

**The events (each is a scene with things to do):**
1. **🎵 Dholki night** (at home, the week before):
   - aunties and cousins sing around the dholak drum;
   - a **rhythm game:** tap the dholak in time; you can also play a spoon on the drum (a real tradition).
2. **💛 Mehndi night** (yellow and green, marigolds everywhere):
   - the bride sits on a swing (jhoola);
   - **mehndi design minigame** on the bride's hands, including the hidden groom's initial;
   - a **dance-off:** a cousins-versus-cousins rhythm dance, choosing moves on the beat;
   - the sweet tray: feed mithai to the bride;
   - help decorate with lights and flowers (a placement puzzle).
3. **🐎 Baraat** (the groom arrives):
   - the groom rides in on a decorated white horse with a band playing;
   - the procession dances along the street;
   - rose-petal throwing at the gate.
   - **👟 Joota chupai:** the bride's side hides the groom's shoes. It's a hide-and-seek minigame: find a good hiding spot and guard the shoes, then bargain with the groom's friends for the "ransom" (playful, in coins).
   - **🥛 Doodh pilai:** the bride's sisters bring the groom milk and ask for a gift.
   - **The nikah** itself is shown as a short, calm, respectful cutscene: everyone quiet, then smiles and "Mubarak ho!". It is not a game.
   - **📸 The stage photo:** you stand with the couple. It becomes a sticker and a framed photo in your home.
   - **🍛 The wedding feast:** a buffet minigame where you fill plates for guests (biryani, qorma, naan, kheer).
   - **🥹 Rukhsati:** the bride's gentle farewell to her family, a soft emotional moment with a slow song, everyone waving.
4. **🎉 Walima** (the groom's side hosts the next day): a calmer dinner, gifts, and a "best guest" award if you helped at every event.

**🎶 Wedding music**
- **Real film songs can't go in the game.** The songs the user named, like "Alfaaz" and "Maula Mere Maula", are protected by copyright, and an app can't use them without a paid licence from the song owners.
- **Instead, we compose original songs in the same styles** with Music 2.0 (`js/core/Music.js`), so the feel is right without copying anyone's song:
  - **Dholki party song:** a bouncy dholak beat, handclaps, a sing-along melody, and a chorus you can trigger with the "Mubarak ho!" phrase.
  - **Sufi qawwali-style piece:** harmonium, tabla and group claps that build slowly and get faster, with a soulful melody (the same feeling of devotion and joy, in an original tune). It plays at the mehndi night and as you leave the wedding.
  - **Baraat brass band march:** trumpets and dhol, for the horse arrival.
  - **Slow romantic piece** for the stage photo, and a **gentle farewell piece** for the rukhsati.
  - **Dance-off tracks:** 3 original upbeat songs at different speeds (Little / Explorer / Pro).
- **If you later want real licensed songs:** we can add a music licence (paid, and arranged with the rights holders) and swap the tracks in. The game is built so the songs can be swapped.

**👗 Dressing for the wedding (the user asked: the player's outfit must fit the event):**
- **Every event has a dress code** on the invitation card:

  | Event | Dress code |
  |---|---|
  | Dholki | Casual and colourful |
  | Mehndi | Yellow, green or orange |
  | Baraat | Fancy (sherwani, kurta with waistcoat, lehenga, gharara or a fancy shalwar kameez) |
  | Walima | Smart pastel |

- **At the door,** a friendly cousin checks your look:
  - **Right outfit:** "Wah! You look amazing!", plus ❤️ from the family and a ⭐ "Dressed for the day" sticker.
  - **Not yet:** "Oh! Mehndi is yellow day, let's get you changed!" A quick changing room by the entrance opens the 👕 Wardrobe already filtered to suitable clothes. **Nobody is ever turned away.**
- **Outfits come from:** the tailor shop (L1.5), rented wedding outfits at the door (free in Little mode), and 4 starter wedding outfits given with the invitation.
- **Accessories for every crew kind, not just people:** a cat in a tiny sherwani, a bunny in a dupatta, a panda with a turban. They use the shared ANCH anchors in `Character.js`.
- **Extras:** jewellery and khussa shoes, and mehndi on your own hands (from the mehndi game) stays on for the whole wedding.
- **Code:** a `dress` field on each event in the wedding data, plus a pure check `fitsDressCode(outfit, code)` in `js/world/Wedding.js` with a Node test.

**🗣️ Talking to lots of people (the user asked):** about 25 wedding guests, each with their own voice, chats, choices and Urdu phrases:

| Guest | What they say or do |
|---|---|
| **Khala** (the auntie who knows everyone) | "Beta, when is YOUR wedding?" said as a joke, with funny answer choices |
| **Phupho** | Wants to fix your dupatta or collar |
| **Chacha** | Tells the same joke three times |
| **Nana and Nani** | Stories about their own wedding long ago |
| **Little cousins** | Want to play tag, show you their mehndi, and ask for help finding a lost bangle |
| **The photographer** | "Everyone smile!" with a photo-pose minigame |
| **The dhol player and the band** | Let you play along |
| **The chef in the kitchen tent** | Lets you taste and stir the biryani pot |
| **The groom's friends** | Joota chupai bargaining |
| **The bride's sisters** | The doodh pilai plan |
| **The couple** | Greet them on stage: say "Mubarak ho!", give a gift from your inventory, and they thank you by name |

- **Choices change things:** kind or funny answers earn ❤️ friendship with that family, and some guests ask for small favours (carry the gift tray, find Nani's glasses, calm a crying baby by making funny faces).
- **Using Urdu:** "Mubarak ho!", "Bohat khoobsurat!" ("very beautiful!"), "Shukriya", "Aap kaise hain?" ("how are you?"). Guests react happily, and phrase mastery goes up.
- **Built on:** Dialogue 2 graphs (`js/systems/DialogueSystem.js`) and babble voices (`js/core/Voice.js`).

**🍛 Eating and drinking (the user asked):**
- **Food stations you can walk up to:**
  - **Biryani:** with a big degh pot;
  - **Qorma and naan:** from the tandoor, where you can watch the naan slapped on the oven wall;
  - **Seekh kebabs** on the grill, with sizzle sounds and smoke;
  - **Chaat and golgappay;**
  - **Desserts:** kheer, gulab jamun, gajar ka halwa, jalebi, and the mithai box.
- **Drinks:**
  - a pink rose sherbet (a generic name, no brands), mango and strawberry milkshakes, lassi, and fresh lime soda;
  - **chai** from the late-night chai counter;
  - kahwa (green tea) for the grown-ups;
  - **No pan** for kids, ever.
- **How eating works:**
  - **Getting food:** tap a station to fill your plate. A short eating animation shows bites on the character, with crumbs for funny characters.
  - **"Fullness":** each food fills a little meter. Eat too much and your character says "I'm SO full!" and does a little waddle for 20 seconds; nobody gets ill.
  - **Drinks:** they cool you down on a hot summer evening.
  - **Taste of Lahore:** new dishes tick off the food sticker book.
- **Helping out:** carry plates to Nani's table (a balance game), refill water jugs, hand out mithai boxes to guests, and serve the guests at your table what they ask for. Helping earns ❤️, coins and the **Best Guest** award at the walima.
- **Eating and drinking everywhere else in Lahore too:** at chai stalls, food carts and Food Street you can order, eat and drink. You pay with coins and order in Urdu for a smile ("Ek chai, please"). This uses the same eat and drink system everywhere: `js/world/Food.js`, a pure module that lists the dishes and drinks, how full each makes you, and when they're unlocked.

**Little and Pro modes:**
- **Little:** dance-offs can't be failed, and the "Find the shoes!" helper glows.
- **Pro:** harder rhythm charts, and you plan the joota chupai bargaining yourself.

**Respect:** the ceremonies are shown accurately and kindly, the nikah is never played as a game, and the family scenes are reviewed by people from Pakistan.

- **🌧️ Monsoon week:** a paper-boat cup and puddle-splash races.
- **🥭 Mango Festival (summer):** a mango-eating contest (no mess!) and mango ice cream.
- **Off-season:** each festival can also be replayed any time from the Banana News "Remember when…" page.

### 🎨 MAXED graphics for Lahore and the whole world engine (the user asked: "very very maxed")
These come in their own release, **G1 Graphics Max** (about 6–8 h). It ships with L1 and upgrades Banana Island too.
- **💡 Real lighting** (`js/world/Lighting.js`, a lightmap canvas with additive blending):
  - the sun moves across the day: warm gold mornings, white noon, orange-pink sunsets over the Badshahi domes, blue nights;
  - every lamp, stall bulb, wedding fairy-light string, lantern, window and fire throws coloured light that flickers softly;
  - lights glow brighter at night, with a soft bloom halo.
- **🌑 Shadows:**
  - every building, tree, person, rickshaw and kite casts a soft shadow that turns and stretches with the sun (long in the evening, short at noon);
  - shadows are cached per chunk, so they cost little to draw;
  - **ambient occlusion:** soft darkening in corners, under awnings and between buildings.
- **✨ Particles** (`js/world/Particles.js`, pooled, up to about 2,000 on Max):
  - steam from chai and biryani, smoke from kebab grills, sparks from the tandoor;
  - dust from rickshaw wheels, rose petals and marigold confetti at weddings;
  - rain splashes and drips from awnings, fireflies at Shalimar, fireworks with trails and glitter;
  - kite string glints, bubbles, and sparkles on golden bananas.
- **🌊 Water:** animated shimmer and reflections in the Shalimar fountains and canal, and puddles in the monsoon that reflect the lights. Fountain spray catches the light.
- **🏛️ Detailed architecture:**
  - the Badshahi Mosque's red sandstone with white marble domes and line inlay, drawn from layered shapes and cached;
  - the Wazir-Khan-style kashi tile patterns (blue, turquoise, yellow flower tiles);
  - the Sheesh Mahal mirror mosaic that sparkles as you move, and carved wooden jharokha balconies;
  - truck-art patterns (flowers, peacocks, eyes, chains, tassels) on every rickshaw and bus, and each one is different, from a seed;
  - shop signs in Urdu script, colourful cloth awnings, hanging lanterns, and tangled overhead wires in the old city.
- **🧍 Better characters:**
  - more animation: walk, run, sit, eat (with bites and chewing), drink, dance (6 dance moves), wave, clap, laugh, shy, surprised, and sleeping on a charpai;
  - **faces:** happy, laughing, surprised, sad and thinking eyebrows and mouths; blinking; eyes that look towards whoever is talking;
  - **cloth that moves:** dupattas and turban tails flutter in the wind, lehenga skirts swirl when dancing, and kite tails ripple;
  - crowds use varied extras (outfit colours, sizes, accessories), so no two look the same.
- **🎥 Cinematic camera:**
  - smooth zoom in for special moments (the groom's arrival, the stage photo, the fireworks), slow pans over landmarks when you arrive, and a gentle shake for the dhol beat;
  - depth of field: blurred foreground and background in cutscenes.
- **🎨 Colour grading:**
  - **each time of day has a look:** warm hazy summer, blue misty winter fog, saturated monsoon green, and a golden "magic hour";
  - **plus:** a soft vignette and a film-grain option for the photo mode.
- **🌦️ Weather effects:** heat shimmer on summer roads, rain sheets and splashes, fog banks that drift (with lanterns cutting through), wind that bends trees and lifts kites, and dust devils.
- **🐦 Living details:**
  - pigeon flocks that take off together and circle;
  - washing on rooftop lines and flags flapping;
  - cats stretching on walls;
  - vendors calling and waving their arms;
  - rickshaw exhausts puffing, with drivers who wave and honk;
  - kids flying kites from parks.
- **📷 Photo mode** (Phone ▸ Camera): pause anywhere, zoom, pick a filter and pose your crew, then save the picture as a postcard or a sticker.
- **⚙️ Quality settings** in Phone ▸ Settings: **Low / High / MAX**. A detected default is picked automatically from a short frame-time test, so older iPads stay smooth (60 fps) and new ones get everything. Each feature (lights, shadows, particles, grading) can be turned down on its own.
- **Tech:**
  - Canvas 2D with offscreen caching per chunk and per landmark;
  - the lightmap is drawn at half resolution and scaled up;
  - an optional WebGL layer for bloom and grading where available, falling back to Canvas;
  - everything stays in `js/world/` (view only), and the sim is untouched;
  - **frame budget:** under 12 ms on High and 16 ms on Max, on a mid iPad, checked in the tests.

### 🌟 Even more Lahore ideas (added to L1.5 and L3)
- **🗺️ Lahore's piece of the Golden Banana Map** (the main story spine):
  - the old kite maker's grandmother has a torn map corner;
  - follow clues through the Fort, the Sheesh Mahal mirrors, and the Shalimar fountain tune to find the piece in a secret courtyard;
  - the guardian is a friendly old peacock named Raja who tests you with three kind deeds.
- **🎠 Fun park:** a Ferris wheel with a view of the whole city, a pirate ship swing, bumper cars, a mini roller coaster, and candyfloss.
- **🌼 Spring flower show:** a huge show of flowers in the park, where you vote for the best garden. Grow your own entry in Banana Garden and bring it.
- **🏑 Hockey** (Pakistan's national game): a field hockey match minigame at the hockey stadium.
- **📚 The old book bazaar:** find books and comics, and swap stickers with collectors.
- **🌺 Flower market:** buy marigold and rose garlands (for weddings, gifts or your home), and make a garland by threading flowers in a colour pattern.
- **🏫 A school day with Ayesha:**
  - learn the Urdu alphabet: an alif-bay-pay tracing game;
  - break time with lunchbox swaps and playground games (pithu garam, kho-kho);
  - a classroom quiz about Lahore.
- **🐘 Elephant Steps at the Fort:** the wide old steps elephants once climbed. Hear the story with a cartoon elephant who walks up with you.
- **💡 Light and sound show at the Fort at night:** coloured light projections tell a short friendly history story.
- **🌙 Ramadan, shown kindly** (on real dates):
  - an iftar with Ayesha's family at sunset (dates, pakoras, fruit chaat, rose sherbet);
  - waking up for sehri with sleepy cousins;
  - giving food to neighbours;
  - the Chand Raat market the night before Eid (bangles, mehndi stalls, lights).
- **🎄 Christmas at the Cathedral** (outside, respectfully): carols, lights and a star, showing that many communities share Lahore.
- **🏠 Your own Lahore home:**
  - rent a room in an old haveli and decorate it with truck-art furniture, a jharokha window seat, a charpai, cushions, fairy lights and your wedding photos;
  - neighbours visit with food.
- **📱 Messages from friends:** ready-written messages in the phone, for example "Ayesha: Nani made kheer! Come over? 🍮". There's never any typing to strangers.
- **🏃 Lahore Fun Run:** a race through the city once a year, with water stops and cheering crowds; it reuses Banana Dash.
- **🎤 Talent night at the community hall:** sing (the music maker), tell a joke (dialogue choices) or show your drawing, and get stickers from the judges.

### Culture and safety rules for everything above
- Religious places are visit-only, calm and respectful.
- No stereotypes. Kites use cotton string only and fly in open spaces.
- No real brands, politicians or police logos.
- The festivals are shown joyfully and accurately. Everything gets a culture review by people from Lahore before release.

### How long the whole Lahore set takes

| Release | Contents | Time |
|---|---|---|
| L1 | City (plus 🏏 Banana Cricket, about 1–1.5 h) | About 5–7.5 h |
| L1.5 | More Lahore | About 4–5 h |
| L2 | Careers | About 5–7 h |
| L3 | Festivals plus the full wedding | About 5–6 h |
| G1 | Graphics Max (lighting, shadows, particles, water, animation, camera, quality settings) | About 6–8 h, built alongside L1 |
| | The extra ideas (Golden Banana Map piece, fun park, school day, Ramadan, haveli home, fun run, talent night and so on) | About 4–6 h on top of L1.5 and L3 |

**Release order (the user chose "one by one").** Each part goes live on the site as soon as it's finished and tested: a PR, merged, with screenshots sent. The user can try it and ask for changes before the next part starts.

| Release | Contents |
|---|---|
| 1 | **L1 city + G1 Graphics Max** |
| 2 | **L1.5 More Lahore** (with the extra ideas) |
| 3 | **L2 Careers** |
| 4 | **L3 Festivals and the wedding** |

**In total:** about 28–38 hours of building, shipped in 4 releases. Each release goes live as soon as it's done.

## How long it takes (the user asked)
- **Size:** Lahore I is about as big as W0. It needs about 4,000–5,000 new lines: engine changes, the map, art, people, 5 rooms, 4 minigames, phrasebook, quests and music.
- **Time:** W0 took one long working session, about 4–6 hours of my continuous work including testing and shipping. Lahore I is about the same.
- **Parts:** it ships in 4 parts, done back to back:

  | Part | Work | Time |
  |---|---|---|
  | L1.1 | Engine | about 1 h |
  | L1.2 | City, art, people, rooms, arrival | about 1.5–2 h |
  | L1.3 | Minigames, phrasebook, quests, music | about 1.5 h |
  | L1.4 | Tests and shipping | about 45 min |

- **Faster option:** a "Lahore taster" in about 1–1.5 h.
  - **In it:** 1 bazaar street around Delhi Gate with a chai stall, kite shop and sweet shop, about 6 people, a rickshaw stand, a few Urdu phrases, and the arrival from the flight.
  - **Built on the same engine,** so the full city can grow from it later.

## What the player gets
1. **Arrival:** land in Lahore. The Fly! end panel shows "🚶 Walk into Lahore" when you hold a Lahore ticket (`FlyScene.arrival`).
   - **Lahore Airport** is a side-view interior. Passport control gives you a stamp, the officer says "Assalam-o-Alaikum!" (your first phrase), and the visa starts.
   - **Then outside:** a rickshaw stand takes you into the city.
2. **A walkable top-down city**, about 4096×3072, in 5 districts:

   | District | What's there |
   |---|---|
   | 🧱 Walled City | Delhi Gate, narrow bazaar lanes, haveli houses with wooden balconies, the Wazir-Khan-style square with pigeons |
   | 🕌 Badshahi Mosque and Fort | Outside only, visited respectfully: a quiet zone where the music fades and a "shhh, be calm" walk; no games inside. Food Street sits on Fort Road at night. |
   | 🛍️ Anarkali Bazaar | Bangles, kites, cloth stalls |
   | 🌳 Mall Road | Wide road, buses with truck art |
   | 🗼 Minar-e-Pakistan in Iqbal Park | Families picnicking, kite flying |

   The Ravi river runs along the north edge as water.
3. **Traffic:** green and yellow 🛺 rickshaws, qingqi and truck-art buses on road lanes. Cars wait for walkers, as in the town.
4. **About 20 named Lahoris** with schedules and their own babble voices:

   | Person | Who they are |
   |---|---|
   | Chacha Akram | The chai-stall uncle |
   | Ayesha and her family | The friend whose home you visit |
   | Bilal | The kite maker |
   | Sana | The truck artist |
   | Officer Hina | Passport control and police |
   | The jalebi sweet-shop owner | |
   | A rickshaw driver | |
   | Kids playing cricket in the lane | |
   | Grandparents | |

   **Looks:** shalwar kameez, dupatta / hijab, topi caps and waistcoats. These are new person-rig clothing options (`js/entities/rigs/person.js`): a `kameez` outfit and a `dupatta`, drawn respectfully.
5. **Interiors** (side view):
   - **Chai dhaba** (minigame: make chai: boil, add milk, pour from high, serve to the right customer);
   - **Jalebi sweet shop** (minigame: swirl jalebi into hot oil, then dip it in syrup at the right time);
   - **Kite shop** (buy kites; Bilal teaches you);
   - **Hotel room** (your base: nap, change crew);
   - **Ayesha's home:** you're invited after helping. A family meal and a ludo-style game with the family.
6. **Activities:**
   - **🪁 Kite flying** in Iqbal Park, a side-view minigame. You steer up and down to catch the wind. The only "battle" is string against string, cotton string only, and the losing kite floats away. There are no glass or metal strings, and no rooftops.
   - **🛺 Rickshaw taxi (the user asked for this):** your character can travel to any area by rickshaw.
     - **Getting one:** wave one down from the street using the "🛺 Rickshaw" button on the HUD (one pulls up next to you within a few seconds), or walk to a rickshaw stand.
     - **Where it goes:** you pick from a list of all 5 districts plus key places (the airport, Food Street, the kite shop, Ayesha's home once you've been invited, your hotel).
     - **The fare** is a small amount of coins, like 🪙 5–15 depending on distance. Saying "Kitnay ka hai?" ("how much?") gets a friendly discount, and Little mode rides are free.
     - **The ride is real, not a teleport:** you sit in the back of the rickshaw as it drives along the roads on the sim's car lanes (putt-putt sound, horn at corners, the camera follows). You can tap "⏩ Hurry" to skip ahead.
     - **Arriving:** the driver says "Chalo! We're here!" ("Let's go!"), you hop out, and the rickshaw drives off.
     - **Code:** a `ride` command in `js/sim/Commands.js`. The player is attached to a car following a `findPath` route on the road lanes, so the same command works later online.
     - **Test:** a ride to each destination arrives at the right spot, the fare is paid, and the discount works.
   - **🎨 Truck-art painting:** paint a rickshaw panel using a Doodle Lab canvas template, and it shows up on a rickshaw in town.
   - **🏏 Banana Cricket: a short match with 10 levels** (the user asked). It is played with the lane kids, Ali and Ayesha's cousins, and builds up to a stadium final.
     - **A short match, about 3–5 minutes:**
       - each side gets **2 overs** (12 balls) and **3 wickets**; Little mode has 1 over;
       - **you bat first, then bowl** to defend your score; some levels flip this round, so you chase a target instead.
     - **🏏 Batting** (view from behind the batter):
       - the bowler runs in and the ball bounces towards you;
       - **tap at the right moment** to swing, and **swipe or drag** to aim left, straight or right;

         | Timing | Result |
         |---|---|
         | Perfect | **4 (chauka)** along the ground, or **6 (chakka)** if you swipe up |
         | Good | 1–2 runs |
         | Late or early | A dot ball, or an edge that might be caught |
         | Miss a straight ball | **Bowled!** |

       - a little shadow and a ring on the pitch show where the ball will land, which helps younger players.
     - **🎯 Bowling:**
       - choose **fast, spin or slow**;
       - tap the moving marker to set the **line and length**, aiming for the glowing "good length" zone;
       - perfect balls can bowl the batter or find an edge to a fielder.
     - **🧤 Catches:** when the ball goes up in the air, tap the fielder in time to catch it, for a quick "Howzat!" moment.
     - **📈 10 levels on 4 grounds:**

       | Levels | Ground | What's special |
       |---|---|---|
       | 1–3 | **Lane cricket** in the Walled City | Tape ball, a brick for wickets, and fun street rules: "hit the auntie's window = out!", and a six onto the roof is a lost ball |
       | 4–6 | **Park cricket** at Iqbal Park, with the Minar behind | Kite strings overhead, picnic families cheering |
       | 7–9 | **Club ground** | Proper kit and umpire; the bowlers use spin and swing |
       | 10 | **🏟️ Stadium final** under floodlights | Big crowd, dhol, fireworks, and you lift the trophy |

     - **How the levels get harder:** each level sets a goal, for example "score 12 off 6 balls", "defend 15", or "hit two sixes". The bowling gets faster, spins more and is less predictable. Each level earns **⭐ 1–3 stars**.
     - **Teams:** made-up teams only, never real ones: the **Walled City Wonders** (your team), plus the **Mall Road Mangoes**, the **Anarkali Tigers** and the **Shalimar Stars**.
     - **Commentary and sound:**
       - a babble-voice commentator, plus Urdu cricket words: "Shabash!" (well done), "Chauka!" (four), "Chakka!" (six), "Out!" and "Howzat!";
       - the crowd cheers louder for big hits, the dhol plays, and pigeons fly up when a six lands.
     - **Rewards:**
       - coins and stickers;
       - cricket kit for your crew (helmet, pads, a bat with truck-art stickers);
       - a **🏆 trophy** in your hotel room and later in your Lahore home;
       - a Banana News headline: "LOCAL STAR WINS LAHORE CUP!"
     - **Age modes:**
       - **Little:** a big timing window, the aim is done for you, and you can't be out in the first 6 balls;
       - **Explorer:** normal play;
       - **Pro:** swing and spin, smaller timing windows, a field you set yourself, and a "review" button where the replay decides whether it's out.
     - **Later on:**
       - **2 players on one iPad** (Party Pack style): one bats and one bowls;
       - L1.5's stadium visits and L2's "Celebrity Cricket for Charity" mission use the same game;
       - online friends play it as a squad when that arrives (O1).
     - **Code:**
       - `js/games/lahore/Cricket.js` is pure logic: scoring, overs, wickets, the level table and timing → shot result;
       - `js/games/lahore/CricketScene.js` draws it, using the `ArcadeHost`-style start, end and reward pattern;
       - it opens from the lane kids, the park and the stadium door, and returns to the same spot (`Nav.returnTo`);
       - level progress is saved in `Save.data.games.cricket`, which also appears in the 📱 Games app.
     - **Tests:**
       - a Node test checks timing → runs, wickets end the innings, a target chase wins or loses, and the level unlock order;
       - a Playwright bot plays levels 1 and 10 to the end and returns to the city.
     - **Extra time:** about 1–1.5 h on top of L1.
7. **🗣️ Urdu phrasebook** (Phone ▸ Passport):
   - **The phrases:** about 15, including Assalam-o-Alaikum, Shukriya, Kya haal hai?, Jee, Chalo!, Bohat acha, Kitnay ka hai?, Mazaydar!, and Kiddan? (Punjabi).
   - **How each is shown:** Roman letters with Urdu script below.
   - **Hearing them:** device TTS (`ur-PK`) when it's available. Otherwise the phrase is shown with the babble voice and a 🔇 "voice coming soon" note. Recorded clips come later.
   - **Spaced practice:** NPCs later ask you to *pick* the right phrase, and getting it right gives smiles and discounts. Mastery goes 🌱 → 🌳.
8. **📋 Quests:**
   - **"Welcome to Lahore":** stamp → rickshaw → chai with Chacha Akram → a quiet visit to Badshahi Mosque (outside) → find Bilal's runaway kite → Ayesha's family invites you home.
   - **4 help requests:** carry the shopping, find the lost bangle, deliver jalebi, and give directions using a phrase.
   - **Rewards:** coins, stickers and a 📮 postcard.
9. **🎵 Sound:**
   - **Lahore song:** a harmonium-style melody in a bright raag-like scale over a dhol and tabla groove (Music.js `SONGS.lahore`), with a softer night version.
   - **Ambience:** bazaar crowd, rickshaw putt-putt, horns, sizzling at Food Street, pigeons.
   - **No synthesised call to prayer.** It would be disrespectful; a real, reviewed recording can come later.
10. **Leaving:**
    - **Visa:** the existing visa clock and renewal run while you're in the city.
    - **Fly home:** "✈️ Fly home" in the phone, or a gentle deport when the visa runs out, both go to Sky Port.
    - **Your place is kept:** position, quests and phrases are saved for the next trip.

## How it's built
- **Maps registry:** a new `js/world/maps.js` holds `MAPS = { banana: {…}, lahore: {…} }`. Each map has its layout, people, talks, quests, song, art theme and door handlers.
  - `WorldScene` gets `data.map` (default `banana`), and `getTown(id)` caches the built map per id.
  - Save: `myWorld.maps[id] = {pos, clock, diff}`, migrating the old `myWorld.town` into it.
- **Town generator (`js/world/gen/Town.js`):** it also supports a rectangular land area, a water edge (river), and straight `roads[]` segments (plus the ring, which stays optional for Banana Island). Road lanes become car paths, and a seeded "filler" adds houses and havelis, trees and stalls.
- **Art:**
  - `TownArt.js` gets a `theme` (ground colours, building style).
  - New `js/world/art/lahore.js` draws:
    - outside views: havelis with jharokha balconies, the Delhi Gate arch, the mosque's domes and minarets, the Fort wall and the Minar;
    - stalls, rickshaws and truck-art buses.
- **New files:**
  - `js/world/data/lahore.js` (layout, people, talks, quests);
  - `js/world/data/rooms.js` gets new rooms (airport, dhaba, sweets, kites, hotel, ayeshaHome);
  - `js/world/Phrases.js` (pure: phrase list, mastery and due dates);
  - `js/games/lahore/{Chai,Jalebi,Kite,Cricket}Scene.js`, small minigames, each returning to the same spot through `Nav.returnTo`.
- **Hooking up the flight:**
  - `FlyScene.arrival` gets the "Walk into Lahore" button;
  - `World.js` / `Phone.js` change the Lahore card to "🚶 Walk around Lahore" when you're there, and Paris becomes "Coming next";
  - the plan's build order swaps Lahore and Paris.

## Verification
- **Node:**
  - extend `w0-sim.mjs` → `maps-sim.mjs`:
    - the Lahore map is deterministic;
    - every door, spot and stand can be reached;
    - cars stay on road lanes;
    - the replay hash matches;
    - the quest flow works;
  - `Phrases` mastery and due dates;
  - the save migration from `myWorld.town` to `maps.banana`.
- **Playwright `lahore.js` at 844×390 and 1280×720:**
  1. give 🪙 10,000 → buy a ticket → fly → "Walk into Lahore" → passport stamp → visa running → rickshaw → city;
  2. a walk bot to every door, and the minigames chai, jalebi, kite and cricket, each starting and returning;
  3. the welcome quest end to end;
  4. a phrase quiz;
  5. visa renewal; fly home → Sky Port;
  6. go back again → you're where you left off;
  7. frame time under 12 ms; no console errors.
- **Regression:** `w0.js` (Banana Island must be unchanged) plus r0, hub, save-v2, travel, airport, fly, hangar, tower, rally-flows, garden, obby, guess.
- **Then ship:** commit, copy to `sqwebsite`, test the site copy, PR and merge, and send the screenshot grid.

---

