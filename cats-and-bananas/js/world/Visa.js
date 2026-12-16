// 🛂 Visas: every city stay needs one. You get it on arrival; it lasts 3 city days (60 minutes of
// play in that city). Renew it before it runs out: most applications are approved, but some are
// rejected (try again in 5 minutes). If it runs out you are sent home (deported), gently: the
// return ticket was already paid, so no coins are lost. Pure (no DOM): tested in Node.

export const VISA = {
  minutes: 60,          // one visa = 3 city days = 60 real minutes in the city
  days: 3,
  warnAt: [15, 5],      // phone messages at these minutes left
  approve: 0.8,         // chance an application is approved
  retryMin: 5,          // wait after a rejection
  safetyMin: 6,         // with less than this left, the next application is always approved
};

export const startVisa = () => ({ left: VISA.minutes, warned: [], wait: 0, renewals: 0, rejections: 0 });

// time passes in the city. Returns the events that happened: 'warn15', 'warn5', 'deport'
export function tick(visa, dtMin) {
  const ev = [];
  if (!visa || visa.left <= 0) return ev;
  visa.left = Math.max(0, visa.left - dtMin);
  visa.wait = Math.max(0, visa.wait - dtMin);
  for (const m of VISA.warnAt) if (visa.left <= m && !visa.warned.includes(m)) { visa.warned.push(m); ev.push('warn' + m); }
  if (visa.left <= 0) ev.push('deport');
  return ev;
}

// apply to renew. roll = a random number 0..1 (pass one in to make tests repeatable)
export function renew(visa, roll = Math.random()) {
  if (visa.wait > 0) return { ok: false, why: 'wait', wait: visa.wait };
  const sure = visa.left < VISA.safetyMin;
  if (sure || roll < VISA.approve) {
    visa.left += VISA.minutes; visa.renewals++; visa.warned = [];
    return { ok: true, left: visa.left };
  }
  visa.rejections++; visa.wait = VISA.retryMin;
  return { ok: false, why: 'rejected', wait: visa.wait };
}

// "2 days 14 h" style, from minutes left (1 city day = 20 minutes)
export function timeLeft(visa) {
  const dayMin = VISA.minutes / VISA.days, d = Math.floor(visa.left / dayMin), h = Math.floor((visa.left % dayMin) / dayMin * 24);
  return `${d ? d + (d > 1 ? ' days ' : ' day ') : ''}${h} h`;
}
