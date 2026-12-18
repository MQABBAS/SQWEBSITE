// 🔔 Friendly reminders (iOS app only, via @capacitor/local-notifications).
// They are LOCAL notifications: the phone schedules them itself, so no server, no push
// and no data leaves the device. Kind rules for a kids' game:
//  • OFF until a grown-up turns them on in 📱 Phone › 👪 Parents (behind the maths gate)
//  • at most one a day, at the time the parent picks, never at night
//  • only when nobody has played: each time the app closes we plan again from tomorrow
//  • they fade out: tomorrow, then 2, 4 and 7 days later, then stop (no nagging, no guilt,
//    no "you lost your streak", never about ads or buying things)
import { Platform } from '../platform/Platform.js';

const KEY = 'cb_reminders';
const LN = () => Platform.native && window.Capacitor?.Plugins?.LocalNotifications;
export const HOURS = [16, 17, 18];          // 4 pm, 5 pm, 6 pm (after school, before bedtime)
export const DAYS_OUT = [1, 2, 4, 7];       // gentle and fading
const IDS = DAYS_OUT.map((_, i) => 7100 + i);

// {who} = the active hero's name, {pet} = the pet's name
export const MESSAGES = [
  ['🐾 {pet} misses you!', '{pet} is waiting at home for a cuddle and a snack.'],
  ['📬 A new Daily Postcard!', 'Three little things to try today in Banana World.'],
  ['🌱 The garden grew!', 'Your Banana Garden has new bananas to pick, {who}.'],
  ['🏁 Hill Rally is calling', 'Can you beat your best distance today?'],
  ['🎨 Time to make something', 'Doodle Lab and Build World are ready for your ideas.'],
  ['🛺 Lahore says hello!', 'Chacha Akram has the chai ready. Shabash, {who}!'],
  ['🧩 Block Pop puzzle', 'A fresh puzzle is waiting. Ready, {who}?'],
];

export function settings() {
  try { return { on: false, hour: 17, ...JSON.parse(Platform.store.get(KEY) || '{}') }; } catch { return { on: false, hour: 17 }; }
}
function store(s) { Platform.store.set(KEY, JSON.stringify(s)); }

// pure: what to schedule if the app closes at `now`
export function plan(now, s, names = {}) {
  if (!s?.on) return [];
  const hour = HOURS.includes(s.hour) ? s.hour : 17;
  const start = Math.floor(now / 864e5);                 // a different message mix each day
  return DAYS_OUT.map((d, i) => {
    const at = new Date(now);
    at.setDate(at.getDate() + d); at.setHours(hour, 0, 0, 0);
    const [title, body] = MESSAGES[(start + i * 3) % MESSAGES.length];
    const fill = t => t.replace('{who}', names.who || 'friend').replace('{pet}', names.pet || 'Your pet');
    return { id: IDS[i], title: fill(title), body: fill(body), at };
  });
}

export const Reminders = {
  get available() { return !!LN(); },
  settings,
  names: () => ({}),                                    // set by main.js (hero and pet names)

  async cancel() {
    try { await LN()?.cancel({ notifications: IDS.map(id => ({ id })) }); } catch { /* ignore */ }
  },
  async schedule(now = Date.now()) {
    const ln = LN(); if (!ln) return;
    await this.cancel();
    const list = plan(now, settings(), this.names());
    if (!list.length) return;
    try {
      const p = await ln.checkPermissions();
      if (p.display !== 'granted') return;
      await ln.schedule({ notifications: list.map(n => ({ id: n.id, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true } })) });
    } catch { /* ignore */ }
  },

  // a grown-up switches them on: asks iOS for permission (the one system prompt)
  async turnOn(hour) {
    const ln = LN(); if (!ln) return { ok: false, why: 'app' };
    let p;
    try { p = await ln.checkPermissions(); if (p.display !== 'granted') p = await ln.requestPermissions(); } catch { return { ok: false, why: 'error' }; }
    if (p.display !== 'granted') { store({ ...settings(), on: false }); return { ok: false, why: 'denied' }; }
    store({ ...settings(), on: true, hour: hour ?? settings().hour });
    await this.schedule();
    return { ok: true };
  },
  async turnOff() { store({ ...settings(), on: false }); await this.cancel(); },
  async setHour(hour) { store({ ...settings(), hour }); await this.schedule(); },

  init() {
    if (!LN()) return;
    // every open and close plans again from tomorrow, so playing today means no reminder today
    Platform.onResume(() => this.schedule());
    Platform.onPause(() => this.schedule());
    this.schedule();
  },
};
