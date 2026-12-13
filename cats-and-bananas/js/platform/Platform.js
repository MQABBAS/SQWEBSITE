// One bridge between the game and the device. In the iOS app (Capacitor) it uses native
// plugins; in a browser it falls back to web APIs, or quietly does nothing.
const cap = () => window.Capacitor;
const plugin = name => cap()?.Plugins?.[name];
const isNative = () => !!cap()?.isNativePlatform?.();

// mirror of localStorage kept in native Preferences, because iOS may clear WebView storage
const MIRROR_KEYS = new Set();

const listeners = { pause: [], resume: [] };

export const Platform = {
  get native() { return isNative(); },
  get name() { return cap()?.getPlatform?.() || 'web'; },

  // call once before Save.load(): restores saves from native storage if the WebView lost them
  async init(keys = []) {
    keys.forEach(k => MIRROR_KEYS.add(k));
    if (isNative() && plugin('Preferences')) {
      for (const key of MIRROR_KEYS) {
        try {
          const { value } = await plugin('Preferences').get({ key });
          const local = localStorage.getItem(key);
          if (value && (!local || stamp(value) > stamp(local))) localStorage.setItem(key, value);
        } catch { /* ignore */ }
      }
      plugin('App')?.addListener?.('pause', () => listeners.pause.forEach(f => f()));
      plugin('App')?.addListener?.('resume', () => listeners.resume.forEach(f => f()));
    } else {
      document.addEventListener('visibilitychange', () => (document.hidden ? listeners.pause : listeners.resume).forEach(f => f()));
    }
  },

  store: {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch { /* full or blocked */ }
      if (MIRROR_KEYS.has(key) && isNative()) plugin('Preferences')?.set({ key, value }).catch(() => {});
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch { /* blocked */ }
      if (isNative()) plugin('Preferences')?.remove({ key }).catch(() => {});
    },
  },

  // kind: light | medium | heavy | success | warning
  haptic(kind = 'light') {
    const H = plugin('Haptics');
    if (isNative() && H) {
      if (kind === 'success' || kind === 'warning') H.notification({ type: kind.toUpperCase() }).catch(() => {});
      else H.impact({ style: kind.toUpperCase() }).catch(() => {});
      return;
    }
    navigator.vibrate?.(kind === 'heavy' ? 30 : kind === 'medium' ? 18 : 10);
  },

  onPause(f) { listeners.pause.push(f); },
  onResume(f) { listeners.resume.push(f); },

  // 🏆 Game Center (custom native plugin "GameCenter"); no-ops on the web
  gameCenter: {
    available: () => isNative() && !!plugin('GameCenter'),
    async signIn() { try { return (await plugin('GameCenter')?.signIn())?.signedIn || false; } catch { return false; } },
    submitScore(board, score) { if (isNative()) plugin('GameCenter')?.submitScore({ board, score: Math.round(score) }).catch(() => {}); },
    unlock(id, percent = 100) { if (isNative()) plugin('GameCenter')?.unlock({ id, percent }).catch(() => {}); },
    show(board) { if (isNative()) plugin('GameCenter')?.show({ board }).catch(() => {}); },
  },

  // 🛒 one-time purchases (custom native plugin "Store", StoreKit 2). On the web a mock
  // store is used only when the page is opened with ?mockstore (for testing).
  purchases: {
    available: () => (isNative() && !!plugin('Store')) || mock.on,
    async products(ids) {
      if (mock.on) return ids.map(id => ({ id, price: '£4.99' }));
      try { return (await plugin('Store').products({ ids })).products || []; } catch { return []; }
    },
    async buy(id) {
      if (mock.on) { mock.owned.add(id); return { ok: true }; }
      try { return await plugin('Store').buy({ id }); } catch (e) { return { ok: false, error: String(e?.message || e) }; }
    },
    async owned() {
      if (mock.on) return [...mock.owned];
      try { return (await plugin('Store').owned()).ids || []; } catch { return []; }
    },
    async restore() {
      if (mock.on) return [...mock.owned];
      try { return (await plugin('Store').restore()).ids || []; } catch { return []; }
    },
  },
};

const mock = { on: typeof location !== 'undefined' && /[?&]mockstore\b/.test(location.search), owned: new Set() };
function stamp(json) { try { return JSON.parse(json).savedAt || 0; } catch { return 0; } }
