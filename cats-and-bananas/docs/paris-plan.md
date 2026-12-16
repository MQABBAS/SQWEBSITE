# 🇫🇷 Paris plan: Banana World

## Context
- **The request:** the user asked to "plan the next city" and chose **Paris**.
- **City order:** **Lahore → Paris → Italy**, then the other cities. So Paris is built straight after Lahore (`docs/lahore-plan.md`) and before Italy (`docs/italy-plan.md`).
- **Paris is special in the big plan:**
  - it's where most **careers begin**: police missions 1–13, the first detective cases, the first celebrity missions, and the first mayor election;
  - it ships with **couch co-op**: 2 players on one iPad.
- **Releases one by one:** each part goes live on the site as soon as it's built and tested, with screenshots, and the user can ask for changes before the next part.
- **It reuses what Lahore builds:**
  - the any-map engine and the Graphics Max look;
  - the taxi `ride` command, eating and drinking (`Food.js`), the phrasebook (`Phrases.js`) and weddings (`Wedding.js`);
  - the festival calendar and the careers systems.
- **Travel:** a 🪙 10,000 return ticket to Paris from Sky Port, with a visa that lasts 3 game days and can be renewed. Day trips go by fast train from Paris and only cost a small fare.

## Release order

| Release | Contents | Time |
|---|---|---|
| **P1** | Paris, the city, plus 🛋️ couch co-op for 2 players | About 6–8 h |
| **P1.5** | More Paris | About 3–4 h |
| **P2** | Day trips by fast train: Versailles, Mont-Saint-Michel, Provence, the French Alps | About 6–8 h |
| **P3** | Careers in Paris (the biggest careers release: where they all begin) | About 6–8 h |
| **P4** | Festivals and a French wedding | About 4–5 h |

**In total:** about 25–33 hours of building. Each release goes live on its own.

---

## P1 Paris: the city

**🛬 Arriving**
- **Fly in:** fly to Paris from Sky Port, then tap "🚶 Walk into Paris".
- **Paris Airport:** passport control, where the officer says "Bonjour ! Bienvenue à Paris !" ("hello, welcome to Paris!"). That's your first French phrase.
- **Into the city:** the **RER train** into the city, your first look inside a Paris train.

**🏙️ Five districts**

| District | What's there |
|---|---|
| 🗼 **Eiffel Tower and the Champ de Mars** | Take the lift to the very top and spot landmarks from above. Picnics on the grass, carousels, and **the tower sparkling with lights at night**, every hour on the hour, as it really does. |
| 🌊 **The Seine and the islands** | Bridges with love locks (shown as colourful ribbons), the green bookseller boxes along the river, river boats, and Notre-Dame (outside only, calm: the music softens and bells ring) |
| 🖼️ **The Louvre and the Tuileries** | The glass pyramid, a fun fair with a Ferris wheel, and garden fountains with toy sailboats |
| 🎨 **Montmartre** | The hill with the white domed church on top (outside only), painters in the little square, the famous steps, the funicular railway, a windmill, and cobbled lanes |
| 🛍️ **The Champs-Élysées and the Arc** | The grand avenue with shops and the big roundabout around the Arc, plus a driving challenge |

- **Getting around:**
  - **🚇 the Métro:** the inside view has an accordion player, the doors chime, and announcements come in French. The stations have the famous green curly entrances.
  - **🚕 Paris taxi:** a little round classic car; it works like the Lahore rickshaw taxi.
  - **🚲 bike-share bikes** and a **🚤 river boat bus** on the Seine.
- **Look:** cream stone Haussmann buildings with grey zinc roofs and tiny balconies, café terraces with wicker chairs, plane trees, and old-fashioned lamps. Golden and pink sunsets and the sparkling tower come from Graphics Max.

**👫 About 25 Parisians** (each with a voice and a day plan)

| Person | Who they are |
|---|---|
| **Madame Colette** | The baker, up before sunrise |
| **Hugo** | The café waiter who never drops a tray |
| **Inès** | A painter in Montmartre |
| **Théo** | The bike courier |
| **Chef Antoine** | Runs the crêpe stand |
| **Monsieur Lucien** | The Métro accordion player |
| **Officer Camille** | Passport control, and later your police partner |
| **Chief Moreau** | The police chief (from the big plan) |
| **Captain Margaux** | Runs the river boat tour |
| **Léa** | Your Paris friend, with her family |
| **Papi Jean** | Léa's grandpa, who plays pétanque |
| **Others** | A mime artist, a bookseller by the river, a flower seller, and kids with toy sailboats |

- **Clothes:** berets, striped tops, trench coats and scarves, plus chef whites and aprons.

**🚪 Inside places**
- **🥐 The bakery (boulangerie)** (minigame):
  - fold butter into the dough for flaky croissants (count the layers);
  - score the baguettes;
  - time the oven;
  - serve the morning queue.
- **☕ The café** (minigame): balance the tray, remember each order, and serve with "Voilà !". The more customers you serve without mistakes, the better your tips.
- **🥞 The crêpe stand** (minigame): pour, swirl, flip in the air and catch, then add the topping that's asked for.
- **🌈 The macaron shop:** match colours and flavours to fill a gift box in a pattern.
- **Your hotel room:** a tiny attic room with a round window looking at the Eiffel Tower.
- **Léa's flat:** Sunday lunch with her family, and the cat on the windowsill.

**🎮 Things to do**
- **🗼 Eiffel Tower:** the lift ride up, a picnic, a binocular "spot the landmark" game at the top, and the hourly sparkle show at night.
- **🖼️ Art hunt in the big museum:** find the famous paintings, including "Mona Kitty" (from the big plan), using a picture list. Earn a sticker for each one you find.
- **🎨 Portrait painting in Montmartre:** paint your crew with Doodle Lab, and Inès gives you a gold star.
- **⛵ Toy sailboats** at the garden pond: blow and steer them with the wind. Race other kids.
- **🎡 Tuileries fun fair:** the Ferris wheel and carousel.
- **🎭 Mime show:** copy the mime's moves, a memory and pose game.
- **⚪ Pétanque with Papi Jean:** roll the balls nearest to the little one.
- **🚗 Arc roundabout challenge:** drive a little car round the huge roundabout safely, with the Little mode auto-steer.

**🗣️ The French phrasebook (about 30 phrases)**
- **Greetings and manners:** Bonjour, Bonsoir, Merci, S'il vous plaît, Au revoir, Oui, Non, Pardon.
- **Getting about and feelings:** Où est… ? ("where is…?"), C'est combien ? ("how much is it?"), C'est magnifique !, Délicieux !, Bon appétit !, À bientôt ! ("see you soon!").
- **Words for things:** numbers 1–10, colours, and croissant, baguette and crêpe.
- **How they're used:** people react and give discounts ("Bonjour" first is polite in Paris, and shopkeepers smile), and phrase mastery grows 🌱 → 🌳.

**🛋️ Couch co-op (C1: 2 players on one iPad, from the big plan)**
- **Joining:** a second player joins from the 📱 phone ("Add Player 2") using their own crew member and voice.
- **Controls:** two walk sticks (left and right thumbs), or one stick plus a game controller.
- **The screen:** shared when you're close together, and it **splits into two** when you walk apart, then merges smoothly when you meet up again.
- **Doing things together:**
  - **both earn:** coins and stickers;
  - **two-player versions of the minigames:** one rolls croissants while the other bakes, or one pours crêpes while the other adds toppings;
  - **pétanque against each other,** and a **sailboat race** against each other.
- **Code:** the sim already supports more than one player (`addPlayer('p2')` in `js/sim/World.js`). It needs a second input source, a split-screen camera in `WorldScene`, and P2 controls.

**📋 Quests**
- **"Bienvenue à Paris":** passport → RER → croissants with Madame Colette → up the Eiffel Tower → help Inès find her lost paint box → Sunday lunch with Léa's family.
- **4 help requests:** a lost puppy on the Champs (from the big plan's police mission 2, as a simple helper version), delivering bread by bike, finding a book for the riverside bookseller, and giving directions in French.

**🎵 Sound**
- **Paris song:** a musette waltz in 3/4 on accordion (from the big plan), softer at night with piano.
- **Public-domain French music** we can arrange ourselves: "Frère Jacques", "Au clair de la lune", "Sur le pont d'Avignon", "Alouette", Satie's "Gymnopédie No. 1" (for calm moments), Debussy's "Clair de lune" (for the tower sparkle at night), and Offenbach's "Can-can" (for the fun fair).
- **Ambience:** café chatter and clinking cups, Métro rumble and door chimes, accordion in the street, Notre-Dame bells far away, pigeons, scooters, and the river lapping.

---

## P1.5 More Paris
**More places:**
- **🌳 Luxembourg Gardens:** puppet theatre, pony rides, a playground, and chess players.
- **🏖️ Paris beach on the Seine** (summer): sand, deckchairs and sandcastles by the river.
- **🧀 A food market:** cheese, fruit, bread and flowers. Shop for Léa's mum's list in French.
- **🚲 Bike ride** along the canal.
- **🎪 A circus** under a big top: juggling and balancing minigames.
- **🔭 The science museum:** a planetarium dome, plus experiments as mini puzzles.
- **🐠 The aquarium** by the Eiffel Tower: the sea-creature sticker book (which links to the underwater trains later).

**More food (Taste of France sticker book, 20 dishes):**
- croissant, pain au chocolat, baguette and crêpes;
- croque-monsieur, French onion soup, quiche and ratatouille;
- macarons, éclairs, a mille-feuille and a tarte tatin;
- hot chocolate, fresh orange juice and lemonade.

**More things to make:**
- **Design a café sign:** your own little café menu board in Doodle Lab.
- **A perfume shop game:** mix scent "colours" to match a smell card.
- **Your own Paris fashion outfit:** design it and wear it in all games.

**Secrets:**
- 100 golden bananas.
- **The old quarry tunnels under Paris:** a bright lantern treasure trail through the old stone quarries. It shows the history of where the buildings' stone came from, and doesn't use burial places.
- **A secret rooftop garden.**

**Léa's family:**
- **Papi Jean:** pétanque and stories.
- **Mamie Odile:** baking a tarte tatin with you.
- **Little brother Noé:** football in the park.
- **The family cat, Croquette.**
- **A sleepover:** watching the Eiffel sparkle from their balcony.

**🗺️ France's piece of the Golden Banana Map:**
- **The clue trail:** the tower binoculars, the museum, the Montmartre painters and the old quarry tunnels.
- **The guardian:** **Gustave**, a wise old pigeon who lives at the very top of the Eiffel Tower. He asks three kind deeds of you.

---

## P2 Day trips by fast train

**Getting there:** take the **fast train** from a big Paris station.
- **On board:** a full inside view, with a snack bar carriage, French announcements, and the countryside rushing past.
- **The fare** is a small amount of coins, and you're back the same game day. Each place is a smaller walkable map.

**👑 Versailles (the golden palace):**
- the Hall of Mirrors, where light sparkles as you walk;
- **the gardens:**
  - the musical fountain show: turn the fountains on in time with the music (classical, public domain);
  - a hedge maze with a treasure at the centre;
  - rowing on the Grand Canal;
- **dressing up:** a costume shop with big royal wigs and frilly outfits, then a photo.

**🏰 Mont-Saint-Michel (the island in the sea):**
- **The tide:** at low tide you walk across the sand to the island village; when the tide comes in, it becomes an island! A race against the tide that is gentle and never fails in Little mode.
- **The village:** winding streets up to the top, giant fluffy omelettes, and seagulls.

**💜 Provence (lavender and sunshine):**
- purple lavender fields as far as you can see;
- **make lavender bags** and soap;
- the sunflower fields and an old stone village with a market;
- **"Sur le pont d'Avignon":** dance on the famous broken bridge to the old song (public domain).
- **🎈 A hot-air balloon festival:** fly over the fields.

**🏔️ The French Alps:**
- a cable car up to the snowy mountains;
- **❄️ sledging and skiing:** downhill minigames that reuse the Hill Rally physics;
- snowman building;
- **paragliding** over the valley (from the big plan's sky layer);
- a mountain hut with hot chocolate and melted cheese on potatoes.

**🎵 Each place has its own music:** baroque-style harpsichord for Versailles, sea-breeze strings for Mont-Saint-Michel, sunny guitar and accordion for Provence, and cowbells with a horn for the Alps.

---

## P3 Careers in Paris: where they begin
The big plan puts these missions in Paris, and every career's first chapter is here.

| Career | Missions |
|---|---|
| 👮 **Police, missions 1–13** | First Day at the Station (uniform, meet Chief Moreau, radio codes, bike patrol) → Lost Puppy on the Champs → Roundabout Rescue (a whistle rhythm game at the Arc) → The Baguette Bandit (a hungry kid you help get a bakery job) → Lost on the Métro → Eiffel Pickpocket → Night Patrol → The Empty Frame (the museum robbery and the first velvet paw print) → Police Driving School → Siren Chase → The Jeweller's Alarm → The Bank Vault Tunnel (a sewer-boat chase under the Seine) → Lead the Force (your first arrest of a Velvet Paw Gang member). **Then** #14 Tunnel Express links to London later. |
| 🕵️ **Detective** | #1 The Missing Croissants (footprints in flour lead to a sleepy pigeon), #2 Mona Kitty's Missing Smile (spot the 7 differences), #3 The Silent Bells (a gear puzzle), #20 The Disappearing Eiffel Lights, and the finale #25 World's Smartest Detective |
| 🌟 **Celebrity, missions 1–6** | Overnight Star (Banana News films your rescue) → Meet the Bodyguards Bruno and Bella → Red Carpet Premiere (a convoy with a police escort, an interview in French) → Croissant Crunch Advert → Fashion Week (design an outfit, then a runway rhythm walk) → Movie 1 "The Eiffel Escape" |
| 🏛️ **Mayor, missions 1–9** | Town Hall Tour → Listening Tour (12 citizens' wishes) → Election Day (posters, quiz debate, vote count) → Ribbon Cutting at the new bakery → Pothole Patrol → Build a Playground (the builder tool) → Clean River Day → Bus Route Puzzle → Music Festival. You also get guards Rocco and Nina and an official car. |

**New mission ideas:**

| Career | Ideas |
|---|---|
| 👮 **Police** | **The Runaway Macarons:** a delivery van with its doors open on a hill. **The Seine Boat Rescue:** a toy boat with a kitten aboard drifting away. **Tour Finish Security:** the big bike race reaching the Champs. **The Missing Sparkle:** someone unplugged the tower lights. |
| 🕵️ **Detective** | **The Case of the Swapped Berets.** **The Bookseller's Secret Code:** hidden in book titles. **The Perfume Mystery:** a smell-the-clue puzzle. **Who Stole the Baguette Recipe?** |
| 🌟 **Celebrity** | **Café Talk Show.** **A music video on the Montmartre steps.** **A Seine boat party for charity.** **Designing a perfume.** |
| 🏛️ **Mayor** | **Car-Free Champs Sunday.** **The Paris Beach Plan:** build the summer beach. **Green Rooftops:** plant gardens on roofs. **New Métro station opening:** cut the ribbon. |

---

## P4 Festivals and a French wedding

**Festivals (on real dates):**
- **🎆 Bastille Day (14 July):** a parade on the Champs-Élysées, the jet team painting blue, white and red smoke, and fireworks at the Eiffel Tower at night (the biggest fireworks show in the game).
- **🎶 Fête de la Musique (21 June):** music in every street, so join a band, play the music maker, and see dancing everywhere.
- **🌙 Nuit Blanche (October):** an all-night art festival with glowing art in the streets, and making a light sculpture.
- **🚴 The big bike race finish (July):** cheer on the Champs-Élysées, then ride the final lap yourself (a race minigame).
- **🎄 Christmas:**
  - markets with wooden chalets, an ice rink and roasted chestnuts;
  - shop windows with moving toy scenes;
  - a giant tree in a famous department store (no real brand names).
- **👑 Epiphany (January):** the galette des rois cake. Whoever finds the little hidden charm becomes king or queen for the day and wears a paper crown.
- **🌸 Spring:** cherry blossom picnics and chocolate egg hunts in the gardens.
- **🏖️ Paris beach (summer):** sand by the Seine.

**💍 A French wedding** (it uses `Wedding.js`; you're invited by Léa's cousin **Juliette**, who is marrying **Karim**, a family from different backgrounds, as Paris is):
- **The bride and groom:**
  - **Bride:** a lace dress, flowers in her hair, and a bouquet.
  - **Groom:** a suit with a bow tie.
  - **The ceremony:** at the **town hall (mairie)** with the mayor, which is the French tradition. If you're Paris's mayor by then, **you can be the one who marries them!** (This links to the mayor career; it's shown calmly and kindly.)
- **👗 Dress code** (from the Lahore wedding system): chic. Suits, dresses, hats and smart shoes are checked kindly at the door, with a changing room if needed.
- **The day:**
  1. **The town-hall ceremony,** shown as a short respectful cutscene ("Oui !", applause).
  2. **Petals and bubbles** as the couple comes out, then the **car procession** honking happily through Paris, with ribbons on every car (a fun ride).
  3. **🍬 Dragées:** sugared almonds in little boxes that you help fill.
  4. **The party in a garden:** a picnic-style buffet, cheese, bread, salads and fruit.
  5. **🎂 The croquembouche:** a tower of cream puffs held together with caramel. Help build it as a stacking game; don't let it lean!
  6. **💃 The first dance,** then everyone dances, in a rhythm game.
  7. **A toast with sparkling grape juice:** "Vive les mariés !" ("long live the newlyweds!").
  8. **Fireworks or lanterns** at the end.
- **Guests to talk to** (about 20):
  - **Tante Brigitte:** fixes your collar.
  - **Oncle Didier:** tells bad jokes.
  - **Mamie and Papi:** dance together all night.
  - **Karim's grandmother:** brings pastries from her family's recipes.
  - **The cousins:** hide under the tables.
  - **The photographer, the DJ and the chef.**
- **Speaking French:** "Félicitations !" ("congratulations!"), "Quelle belle mariée !" ("what a beautiful bride!"), "Bon appétit !".
- **Eating and drinking:** uses the Lahore food system with the fullness meter ("I'm SO full!").
- **🎶 Music:**
  - **Original pieces:** a musette waltz, a slow first-dance piece, and a dance band set.
  - **Public-domain classics:** Debussy and Satie for the calm moments, and the Can-can for the party, arranged by us.
  - **No modern copyrighted songs** without a licence.

---

## 🎨 Paris graphics (Graphics Max look, Paris style)
- **Light:** soft pearl-grey mornings, golden afternoons on cream stone, and pink sunsets behind the Eiffel Tower. The **tower sparkles at night** with thousands of twinkling lights and a sweeping searchlight from the top.
- **Rain and water:** Paris rain on shiny cobblestones that reflect the street lamps and café lights, with umbrellas popping open. The Seine glitters, and boats leave wakes.
- **Seasons:** autumn leaves falling from the plane trees in drifts you can kick, and snow on the zinc rooftops in winter.
- **Buildings:** the glass pyramid reflecting the sky, the curly green Métro entrances, and café terraces glowing with warm light.
- **Life:** pigeons in flocks, a painter's brush strokes as they paint, and the mime's white gloves.

## Culture and safety rules
- **Religious buildings** (Notre-Dame, the domed church on Montmartre) are visit-only and calm. There are no games inside.
- **No stereotypes**, so nobody is rude to tourists. No real brands, shops, logos or politicians; police are a generic "City Police" in local colours.
- **Underground:** the old quarry tunnels are a stone-history adventure, with no bones or burial places.
- **Reviewed** by people from France before release.

## Verification (for every Paris release)
- **Node tests:**
  - the Paris and day-trip maps are the same from the same seed, and every door, stand and station can be reached;
  - the taxi, Métro and train rides arrive where they should;
  - the quest flows, phrase mastery, the Food fullness meter and the wedding dress-code check all work;
  - **two players in the sim** move and replay deterministically.
- **Playwright at 844×390 and 1280×720:**
  - buy a ticket → fly → passport → RER → Paris;
  - a walk bot visits every door;
  - each minigame starts and comes back to the same spot;
  - the Eiffel lift and the sparkle at night;
  - **couch co-op:** add Player 2, the screen splits when apart and merges when together, and both earn rewards;
  - a day trip by train there and back;
  - the visa still works;
  - frame time on High is under 12 ms, and **under 14 ms with split screen**;
  - no console errors.
- **Regression:** Banana Island, Lahore and all the older games still work.
- **Then ship it:** a PR to the site, merged, with a screenshot grid sent.
