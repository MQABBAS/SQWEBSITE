// 🎮 Players change the world ONLY by sending commands. Each one is checked (validate) before it
// is used (apply), so later a friend's device or a server can safely run everyone's commands.
import { findPath } from './Path.js';

const num = v => typeof v === 'number' && Number.isFinite(v);
const str = v => typeof v === 'string' && v.length > 0 && v.length < 40;

export const COMMANDS = {
  // joystick / keys: a direction, length 0..1 ({dx:0, dy:0} = stop)
  move: {
    validate: (w, c) => num(c.dx) && num(c.dy) && Math.abs(c.dx) <= 1.01 && Math.abs(c.dy) <= 1.01,
    apply: (w, c, p) => { p.intent = { dx: c.dx, dy: c.dy }; if (c.dx || c.dy) p.path = null; },
  },
  // tap somewhere: walk there around things
  walkTo: {
    validate: (w, c) => num(c.x) && num(c.y) && c.x >= 0 && c.y >= 0 && c.x <= w.town.T.W && c.y <= w.town.T.H,
    apply: (w, c, p) => { p.intent = { dx: 0, dy: 0 }; p.path = findPath(w.town.grid, p.x, p.y, c.x, c.y); },
  },
  // the "Enter / Talk / Take" button: use whatever is closest
  interact: {
    validate: () => true,
    apply: (w, c, p) => {
      const near = w.nearby(p.id);
      if (!near) return;
      p.intent = { dx: 0, dy: 0 }; p.path = null;
      if (near.kind === 'door') w.emit({ type: 'enter', door: near.id, player: p.id });
      else if (near.kind === 'npc') {
        const n = w.npcs.find(o => o.id === near.id);
        n.talkTo = p.id; n.talkT = 20 * 60; n.path = n.path && n.path.length ? n.path : null;
        p.facing = n.x > p.x ? 1 : -1;
        w.emit({ type: 'talk', npc: n.id, player: p.id });
      } else if (near.kind === 'item') {
        const it = w.items.find(o => o.id === near.id);
        it.taken = true; w.diff.taken[it.id] = true;
        w.emit({ type: 'take', item: it.item, id: it.id, player: p.id });
      }
    },
  },
  // a chat finished: the person can carry on with their day
  talkDone: {
    validate: (w, c) => str(c.npc),
    apply: (w, c, p) => { const n = w.npcs.find(o => o.id === c.npc); if (n && n.talkTo === p.id) { n.talkTo = null; n.waitT = 60; } },
  },
  // remember a choice or a finished step in the world's saved changes
  flag: {
    validate: (w, c) => str(c.k) && ['boolean', 'number', 'string'].includes(typeof c.v),
    apply: (w, c) => { w.diff.flags[c.k] = c.v; },
  },
  // the quest layer says which quest items are out in the world
  quest: {
    validate: (w, c) => str(c.id) && typeof c.on === 'boolean',
    apply: (w, c) => { w.active[c.id] = c.on; },
  },
  // 🛺 take a rickshaw: it drives along the roads from the nearest road to the stop you chose
  ride: {
    validate: (w, c) => !!w.town.roadGrid && str(c.id) && num(c.x) && num(c.y) && c.x >= 0 && c.y >= 0 && c.x <= w.town.T.W && c.y <= w.town.T.H,
    apply: (w, c, p) => {
      if (p.ride) return;
      const path = findPath(w.town.roadGrid, p.x, p.y, c.x, c.y, { maxNodes: 60000 });
      if (!path) return;
      const to = num(c.ox) && num(c.oy) ? { x: c.ox, y: c.oy } : { x: c.x, y: c.y + 60 };    // hop out on the pavement
      p.intent = { dx: 0, dy: 0 }; p.path = null;
      p.ride = { id: c.id, path: [...path, to], to, wait: 20, dir: 0 };    // a second to climb in
      w.emit({ type: 'rideStart', id: c.id, player: p.id });
    },
  },
  // ⏩ hurry up: skip to the end of the ride
  rideSkip: {
    validate: () => true,
    apply: (w, c, p) => { if (p.ride) w.endRide(p); },
  },
  // jump to a spot (arriving at a door from a game or a room)
  place: {
    validate: (w, c) => num(c.x) && num(c.y),
    apply: (w, c, p) => { p.x = c.x; p.y = c.y; p.path = null; p.intent = { dx: 0, dy: 0 }; p.zone = w.zoneAt(c.x, c.y); },
  },
};

// returns true if the command was valid and used
export function runCommand(world, cmd) {
  const def = COMMANDS[cmd?.type];
  if (!def) return false;
  const p = world.players[cmd.player];
  if (!p) return false;
  if (!def.validate(world, cmd)) return false;
  def.apply(world, cmd, p);
  return true;
}
