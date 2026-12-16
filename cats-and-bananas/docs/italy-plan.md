# 🇮🇹 Italy plan: Banana World

## Context
- **The request:** the user asked to "plan Italy".
- **Answers to my questions:**
  - **Rome plus day trips:** Rome is the big walkable city. Smaller places are reached by train: Venice, Pisa, Florence, and Naples with the Amalfi Coast.
  - **Order:** after Lahore and Paris. So it comes once Lahore (see `docs/lahore-plan.md`) and Paris are live.
- **Releases one by one**, like Lahore: each part goes live on the site as soon as it's built and tested, with screenshots, and the user can ask for changes before the next part.
- **It reuses what Lahore and Paris build first:**
  - the any-map engine (`js/world/maps.js`) and the Graphics Max look (lighting, shadows, particles, water, animation, photo mode);
  - the taxi `ride` command, eating and drinking (`Food.js`) and the phrasebook (`Phrases.js`);
  - weddings (`Wedding.js`), the festival calendar, the careers systems (ranks, police station, Fame and Banana News, guards, town hall), and the Paris Métro train interiors.

  That makes Italy quicker to build than Lahore.
- **Travel:** a 🪙 10,000 return ticket to Rome from Sky Port, with a visa that lasts 3 game days and can be renewed (the existing `Travel.js` and `Visa.js`). Day trips go by train from Rome and only need a small train fare; no new visa.

## Release order

| Release | Contents | Time |
|---|---|---|
| **I1** | Rome, the city | About 4–5 h |
| **I1.5** | More Rome | About 3–4 h |
| **I2** | Day trips by train: Venice, Pisa, Florence, Naples and Amalfi | About 6–8 h |
| **I3** | Careers in Italy | About 4–5 h |
| **I4** | Festivals and an Italian wedding | About 4–5 h |

**In total:** about 21–27 hours of building. Each release goes live on its own.

---

## I1 Rome: the city

**🛬 Arriving**
- **Fly in:** fly to Rome from Sky Port, then tap "🚶 Walk into Rome".
- **Rome Airport:** passport control. The officer says "Buongiorno! Benvenuto a Roma!" ("good morning, welcome to Rome!"), and that's your first phrase.
- **Into the city:** an express train ride to the main station (the first Italian train interior), then out into the city.

**🏙️ Six districts**

| District | What's there |
|---|---|
| 🏟️ **Colosseum and the Forum** | The huge arches, the old Forum stones, umbrella pines, and the **Colosseum cats** (Rome is famous for its friendly cats) |
| ⛲ **Trevi and the Pantheon** | The great fountain with its statues and blue water, and the Pantheon with a round hole in its dome that lets in a beam of sunlight |
| 🌸 **Spanish Steps and Piazza Navona** | The big flower-covered steps, street painters, puppet shows, and the three fountains of Navona |
| 🍝 **Trastevere** | Cobbled lanes, ivy on the walls, washing lines, little trattorias, and fairy lights at night |
| 🌊 **The Tiber and Tiber Island** | River boats, bridges with angel statues, and the riverside path |
| ⛪ **St Peter's Square** (outside only, calm and respectful) | The giant round colonnade and the fountains. No games here: the music goes soft as you walk through. |

- **Getting around:**
  - the Metro (A and B lines, with an inside view), trams and buses;
  - **🛵 the Vespa and Ape taxi:** the same as the Lahore rickshaw taxi, but with a tiny three-wheeled Ape van or a Vespa;
  - bikes in Villa Borghese park.
- **Look:** honey-coloured, orange and pink walls, terracotta roofs, umbrella pines and cypress trees, cobblestones (sampietrini), fountains in every square, and golden sunset light on the old stone (Graphics Max).

**👫 About 20 Romans** (each with a voice and a day plan)
- **Nonna Rosa:** makes pasta by hand and treats you like her grandchild.
- **Marco:** the gelato maker.
- **Giulia:** the tour guide.
- **Luca:** the Vespa courier.
- **Signor Pietro:** the pizza chef, with a wood-fired oven.
- **Sofia:** a painter in Piazza Navona.
- **Francesco:** an archaeologist at the Forum.
- **Officer Bianchi:** city police, passport control.
- **Kids:** play football (calcio) in the piazza.
- **Others:** a mandolin player, a flower seller, the cat-sanctuary volunteers, and a puppeteer.
- **Clothes:** linen shirts, summer dresses, scarves and sunglasses, plus chef whites and aprons.

**🚪 Inside places**
- **Pizzeria** (minigame):
  - stretch and toss the dough, add the toppings the customer wants, and time the wood oven;
  - the pizza gets leopard spots when it's perfect.
- **Gelateria** (minigame): scoop and stack flavours on a cone without it toppling, in the order the customer asks.
- **Nonna Rosa's kitchen** (minigame): make pasta shapes (farfalle, orecchiette, tagliatelle) by pinching, pressing and cutting.
- **The cat sanctuary:** feed and brush the Colosseum cats, and find homes for 3 kittens (a matching game).
- **Your hotel room:** a balcony with a view over the rooftops.
- **A Roman family home:** your friend **Chiara** and her family, with a long Sunday lunch.

**🎮 Things to do**
- **⛲ Trevi coin toss:** aim and throw a coin over your shoulder into the fountain, then make a wish (a cute animation, a sticker). Tradition says it means you'll come back to Rome.
- **👄 Mouth of Truth:** put your hand in the stone mouth, answer a silly question truthfully, and it "laughs" (a safe, funny joke).
- **🏛️ Forum dig:** brush away dirt to find old coins, pots and mosaic pieces, then put the mosaic together (a puzzle).
- **🏟️ Colosseum tour:** walk the arches, see the underground rooms with the old lifts, and hear stories from Giulia. **No fighting**: it's history told kindly.
- **🎨 Street painting** in Piazza Navona: paint a portrait of your crew with Doodle Lab.
- **⚽ Calcio in the piazza:** a quick kick-about with the kids.
- **🎭 Puppet show:** a funny Pulcinella-style puppet story.
- **☀️ Pantheon sunbeam puzzle:** at noon, the beam through the roof lands on a spot, so move mirrors to bounce it onto 3 symbols.

**🗣️ The Italian phrasebook (about 30 phrases)**
- **Greetings and manners:** Ciao, Buongiorno, Buonasera, Grazie, Prego, Per favore, Scusi.
- **Shopping and getting about:** Quanto costa? ("how much?"), Dov'è…? ("where is…?").
- **Feelings and food:** Che bello! ("how lovely!"), Andiamo! ("let's go!"), Delizioso!, Buon appetito!, Arrivederci.
- **Words for things:** numbers 1–10, colours, and the gelato flavours (fragola, cioccolato, limone, pistacchio).
- **How phrases are used:** people react and give discounts, phrase mastery grows 🌱 → 🌳, and it uses the same spaced practice as Lahore.

**📋 Quests**
- **"Benvenuto a Roma":** passport → train → gelato with Marco → coin in the Trevi → help Francesco find a missing mosaic piece → lunch with Chiara's family.
- **4 help requests:** a lost cat at the Colosseum, delivering a pizza by Vespa, finding Sofia's paintbrush, and giving directions in Italian.

**🎵 Sound**
- **Rome song:** a tarantella-style piece in 6/8, with mandolin and accordion; softer at night.
- **Public-domain Italian songs** can be arranged ourselves, because they're old enough to be free to use: "Funiculì, Funiculà" (1880), "'O sole mio" (1898), "Santa Lucia", Verdi's "La donna è mobile", and Vivaldi's "Four Seasons". So you can hear real classic Italian tunes, played by the game's own instruments.
- **Ambience:** fountains splashing everywhere, Vespa buzz, church bells far away, café clinks, pigeons and cicadas in summer.

---

## I1.5 More Rome

**More places:**
- **🌳 Villa Borghese:** rowing boats on the lake, bikes and pedal cars, a puppet theatre, and a big gallery with an art hunt.
- **🎡 Rome's fun fair:** a carousel and a little train.
- **🦁 Rome Zoo:** the animal sticker book continues from Lahore.
- **🛒 A food market:** tomatoes, lemons, cheese wheels and artichokes. Shop for Nonna's list in Italian.
- **🗝️ The Keyhole on the Aventine:** look through a famous keyhole to see St Peter's dome perfectly framed (a lovely secret).
- **🌙 An open-air cinema on Tiber Island,** showing your own films from celebrity missions.

**More food (Taste of Italy sticker book, 20 dishes):**
- **Pizza and street food:** pizza al taglio (squares by weight), supplì (fried rice balls with a cheese "telephone wire").
- **Pasta and sauces:** cacio e pepe, carbonara, lasagne, and fresh tomato sauce.
- **Sweets and treats:** maritozzo (a cream bun), tiramisu (for kids), hot chocolate so thick a spoon stands up, and gelato flavours.
- **Drinks:** fresh orange spremuta and lemon granita.

**More things to make:**
- **Mosaic maker:** design a Roman-style mosaic for your hotel floor.
- **Mask maker:** for Venice later.
- **Your own pizza recipe:** name it and Signor Pietro adds it to his menu.

**Secrets:**
- 100 golden bananas, including cat statues that hide clues.
- **Rome's underground streets** under a church: old Roman roads beneath the modern city, as a bright lantern trail. It shows real history kindly and doesn't use burial places.

**Chiara's family:**
- **Nonna:** the pasta lessons.
- **Nonno:** plays bocce (a ball-rolling game) in the park.
- **Little brother Leo:** calcio.
- **The family dog, Biscotto.**
- **A sleepover:** watching the stars from the rooftop terrace.

**🗺️ Italy's piece of the Golden Banana Map:**
- **The clue trail:** the Trevi, the Pantheon beam, the Mouth of Truth, and the keyhole.
- **The piece:** found on a hidden terrace.
- **The guardian:** Augusta, a wise old Colosseum cat who asks three riddles.

---

## I2 Day trips by train

**Getting there:** take the **high-speed train** from Rome's main station.
- **On board:** a full inside view with seats, a snack trolley, announcements in Italian and English, and the Tuscan countryside out of the window (sunflowers, vineyards, hill towns).
- **The fare** is a small amount of coins, and you're back in Rome the same game day. Each place is a smaller walkable map, about a third the size of Rome.

**🛶 Venice (water city):**
- **Getting around:** canals are water, with lots of little bridges.
- **🚤 Water taxi:** a gondola or vaporetto ride as the taxi, with a gondolier who sings a barcarolle.
- **Places:**
  - St Mark's Square with its pigeons, golden church front and bell tower lift;
  - the Rialto Bridge and market;
  - **Murano glass:** a minigame where you shape glowing glass by spinning and pulling, making a vase, a fish or a bird, and keep it for your home;
  - **mask shop:** decorate a Carnival mask, which is used in the I4 festival;
  - **Burano:** the rainbow island of colourful houses, where you match the house colours.
- **🌊 Acqua alta** (high water) days: walk on the raised wooden platforms and splash in wellies.

**🗼 Pisa:**
- The Field of Miracles: green grass with the white leaning tower.
- **📸 "Hold up the tower" photo:** line up your pose in photo mode, and it's judged by how perfectly it lines up.
- Climb the leaning tower, wobbling as you go round.
- **Stacking game:** a physics puzzle where you build a tower that leans without falling.

**🎨 Florence:**
- The big red Duomo dome, which you climb up the stairs inside for the view.
- **An art hunt** in a big gallery (generic, no real logos), plus a **paint-like-the-old-masters** game: copy a famous-style painting with Doodle Lab.
- **Statue posing game:** freeze in the same pose as the famous statues (with a fig-leaf joke and pants on, family-friendly).
- The old bridge with tiny jewellery shops.
- **The gelato legend:** Florence claims to have invented gelato, so it gets a special flavour challenge.

**🍕 Naples and 🍋 the Amalfi Coast:**
- **Naples:** the birthplace of pizza.
  - A **pizza master class** with the most famous pizza maker (a cheerful NPC), making the classic tomato, mozzarella and basil pizza.
  - **Volcano view:** Mount Vesuvius in the distance, friendly and sleeping.
- **Amalfi Coast:**
  - a bus ride on the zig-zag cliff road (a fun scary-but-safe camera ride);
  - colourful towns stacked on cliffs, and lemon groves with a **lemonade stand minigame**;
  - a beach with umbrellas and sandcastles, a boat to a sea cave with glowing blue water, and swimming with fish.

**🎵 Each place has its own music:** a Venice barcarolle (slow 6/8, gondola rocking), a Renaissance lute-style piece for Florence, a bright mandolin and accordion tune for Naples and Amalfi ("Funiculì, Funiculà" arranged, public domain), and a train travelling theme.

---

## I3 Careers in Italy

**From the big plan (§7):**

| Career | Missions |
|---|---|
| 👮 **Police** | #23 Trevi Coin Caper (someone scooping wishing coins: a Vespa chase), #24 Colosseum Echo (track a thief by sound), #28 The Masked Ball (undercover at a gala) |
| 🕵️ **Detective** | #14 The Colosseum Cat Count, #15 The Melting Footprints (a gelato thief), #16 Trevi Wish List (wishes lead to a lost grandpa) |
| 🌟 **Celebrity** | #16 Movie 3 "Chariot Champions" (a stunt race at the Circus Maximus), #17 Vespa Paparazzi Escape, #18 Gelato Flavour Launch |
| 🏛️ **Mayor** | #17 Restore the Old Fountain, #18 Scooter Parking Plan |

**New mission ideas:**

| Career | Ideas |
|---|---|
| 👮 **Police** | **Venice Canal Chase:** a police boat under the bridges. **Runaway Gelato Van:** stop it rolling down a hill. **Lost at the Spanish Steps:** reunite a lost child. **Pisa Tower Prank:** someone painted a smiley face on it, so find who. |
| 🕵️ **Detective** | **The Florence Forgery:** spot the fake painting. **The Venice Mask Mystery:** who wore the gold mask? **The Missing Murano Fish:** a glass sculpture vanished. **The Pantheon Sundial Code.** |
| 🌟 **Celebrity** | **Lagoon Film Festival** in Venice (generic name): a red carpet on a boat. **Open-air Opera Night:** sing an original aria with the music maker. **Pizza Advert in Naples.** **Fashion shoot on the Amalfi cliffs.** |
| 🏛️ **Mayor** | **Acqua Alta Response:** set up the platforms and pumps. **Pine Tree Planting** for shade. **Car-Free Sunday:** turn roads into play streets. **Save the Cat Sanctuary:** fundraise and build new cat houses. |

**Guards and convoys** (from L2): Bruno and Bella for the celebrity, and Rocco and Nina for the mayor. They all fit on Vespas too.

---

## I4 Festivals and an Italian wedding

**Festivals (on real dates):**
- **🎭 Carnival in Venice (February):** wear the mask you made, a costume parade on the canals, confetti fights, and fried sweet treats.
- **🎂 Rome's Birthday (21 April):** a parade in Roman costume, and a "make Rome's birthday cake" game.
- **🇮🇹 Republic Day (2 June):** the aerobatic jet team paints green, white and red smoke across the sky, and you watch from a rooftop.
- **🌸 Flower carpets (late spring):** design a street carpet of petals in the shape of a picture, then walk the parade route.
- **🏖️ Ferragosto (15 August):** a beach day at Amalfi with watermelon, sandcastles and a beach volleyball tournament.
- **🎄 Christmas:**
  - the Christmas market in Piazza Navona, a giant tree, nativity scenes shown respectfully, and panettone;
  - **🧙‍♀️ La Befana (6 January):** a kind, broom-flying old lady leaves sweets in stockings (and sugar "coal" as a joke).
- **🍫 Spring holidays:** giant chocolate eggs with a surprise inside, and the dove-shaped cake (colomba).
- **🎬 Summer nights:** open-air cinema and the Tiber riverside festival with lanterns and stalls.

**💍 An Italian wedding** (it uses `Wedding.js` from Lahore; you're invited by Chiara's cousin **Elena**, who is marrying **Matteo**):
- **The bride and groom:**
  - **Bride:** a white or ivory dress with a veil and a flower bouquet.
  - **Groom:** a smart suit with a flower in his buttonhole.
  - **Getting there:** they arrive in a vintage car (or a gondola in a Venice version).
- **👗 Dress code** (from the Lahore wedding system): smart summer clothes, linen suits, dresses, and hats for the aunties. It's checked kindly at the door, with a changing room if needed.
- **The day:**
  1. **The ceremony** in a garden or chapel, shown as a short, calm, respectful cutscene ("Sì!", applause).
  2. **Throwing rice and petals** as the couple comes out (a timing game).
  3. **🍬 Confetti:** sugared almonds in little bags (bomboniere), which you help tie with ribbons.
  4. **The long lunch at a villa:** many courses (antipasti, pasta, main, salad, cheese, fruit) and the giant wedding cake. Eat and drink with the fullness meter ("I'm SO full!").
  5. **💃 Tarantella dance game:** everyone in a big circle getting faster and faster, a rhythm game.
  6. **🥂 "Viva gli sposi!"** ("long live the newlyweds!"): toast with sparkling grape juice.
  7. **The couple drives off** in a car with tin cans tied on the back, everyone waving.
- **Guests to talk to** (about 20):
  - **Zia Lucia:** fixes your collar.
  - **Zio Gino:** sings loudly.
  - **The Nonnas:** argue about whose pasta is best, and you're the judge.
  - **The cousins:** play tag among the tables.
  - **The photographer:** sets up poses.
  - **The band and the chef:** you can talk to them too.
- **Speaking Italian:** "Auguri!" ("best wishes!"), "Che bella sposa!" ("what a beautiful bride!"), "Buon appetito!".
- **🎶 Music:**
  - **Original pieces:** a tarantella, a slow romantic waltz for the first dance, and a band set.
  - **Public-domain classics:** "'O sole mio" and "Funiculì, Funiculà", arranged by us.
  - **No modern copyrighted songs** without a licence.

---

## 🎨 Italy graphics (Graphics Max look, Italy style)
- **Light:** warm golden light on honey-coloured stone, long soft shadows from umbrella pines, and a pink-orange sunset over the domes.
- **Water:** fountain spray that catches the light (Trevi, Navona), glittering Venice canals that reflect the houses, and the glowing blue sea cave.
- **Buildings and streets:**
  - the Colosseum arches in layers with ivy and light shining through;
  - the Pantheon sunbeam with floating dust;
  - Murano glass glowing orange in the furnace;
  - laundry fluttering between Trastevere windows, and fairy lights over trattoria tables.
- **Life and weather:**
  - Vespas with little exhaust puffs;
  - pigeons in flocks;
  - cats sunbathing on warm stones;
  - cicada heat shimmer in summer and autumn leaves in Villa Borghese.

## Culture and safety rules
- **Religious places** (St Peter's Square, churches) are visit-only and calm. There are no games inside, and ceremonies are shown respectfully.
- **No stereotypes**, so "Mamma mia!" is used sparingly and never mockingly. No real brands, teams, logos or politicians.
- **Colosseum history is told without violence:** stories about buildings, engineering and daily life.
- **Volcanoes and old ruins are shown as places of wonder**, with no disaster scenes.
- **Reviewed** by people from Italy before release.

## Verification (for every Italy release)
- **Node tests:**
  - the Rome and day-trip maps are the same from the same seed, and every door, stand and station can be reached;
  - the taxi, train and boat rides arrive where they should;
  - the quest flows, phrase mastery, the Food fullness meter, and the wedding dress-code check all work.
- **Playwright at 844×390 and 1280×720:**
  - buy a ticket → fly → passport → train → Rome;
  - a walk bot visits every door;
  - each minigame starts and comes back to the same spot;
  - a day trip by train there and back;
  - the visa still works;
  - frame time on High is under 12 ms;
  - no console errors.
- **Regression:** Banana Island, Lahore, Paris and all the older games still work.
- **Then ship it:** a PR to the site, merged, with a screenshot grid sent.
