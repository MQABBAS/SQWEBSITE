// Loads JSON data (levels, cosmetics, shop, powers).
export const Data = { cosmetics: [], shop: null, powers: null };

async function json(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Could not load ${path}`);
  return res.json();
}

export async function loadData() {
  const [cosmetics, shop, powers] = await Promise.all([
    json('data/cosmetics.json'),
    json('data/shop.json'),
    json('data/powers.json'),
  ]);
  Object.assign(Data, { cosmetics, shop, powers });
}

const levelCache = {};
export async function loadLevel(n) {
  return structuredClone(levelCache[n] ??= await json(`data/levels/level${n}.json`));
}

export const cosmetic = id => Data.cosmetics.find(c => c.id === id);
