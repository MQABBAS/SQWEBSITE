// 🖼️ Your saved paintings, kept on this device in IndexedDB (pictures are too big for the
// normal save). Each player profile has their own gallery. The drawing you're working on is
// also kept here as a "draft", so you come back to it next time.
import { Save } from '../../core/Save.js';

const DB = 'cats-and-bananas-paint', STORE = 'art';
export const MAX = 40;
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no IndexedDB'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const s = r.result.createObjectStore(STORE, { keyPath: 'id' }); s.createIndex('owner', 'owner'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
const owner = () => Save.activeId || 'p1';
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => { const t = d.transaction(STORE, mode), s = t.objectStore(STORE); const out = fn(s); t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error); });
}
export const Gallery = {
  async list() {
    try {
      const all = await tx('readonly', s => s.index('owner').getAll(owner()));
      return (all || []).filter(a => a.kind === 'art').sort((a, b) => b.at - a.at);
    } catch { return []; }
  },
  async put(item) { item.owner = owner(); try { await tx('readwrite', s => s.put(item)); return true; } catch { return false; } },
  async get(id) { try { return await tx('readonly', s => s.get(id)); } catch { return null; } },
  async remove(id) { try { await tx('readwrite', s => s.delete(id)); return true; } catch { return false; } },
  draftId: () => 'draft:' + owner(),
};
export const blobOf = (canvas, type = 'image/png', q) => new Promise(res => canvas.toBlob(b => res(b), type, q));
export function loadImage(blob) { return new Promise((res, rej) => { const u = URL.createObjectURL(blob), i = new Image(); i.onload = () => { res(i); setTimeout(() => URL.revokeObjectURL(u), 1000); }; i.onerror = rej; i.src = u; }); }

// share on a phone or tablet, or download on a computer
export async function shareOrDownload(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'My painting' }); return 'shared'; } } catch (e) { if (e?.name === 'AbortError') return 'cancel'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'downloaded';
}
