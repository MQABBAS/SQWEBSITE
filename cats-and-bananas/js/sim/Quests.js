// 📋 The quest engine. A quest is data: a list of steps, each waiting for one kind of event
// (talk to someone, take something, reach a place, enter a door, watch a cutscene…).
// state = { active: { questId: stepIndex }, done: [questId…], track: questId|null }. Pure.

export function newQuestState() { return { active: {}, done: [], track: null }; }

export function startQuest(state, id, defs) {
  if (!defs[id] || state.done.includes(id) || id in state.active) return false;
  state.active[id] = 0;
  if (!state.track) state.track = id;
  return true;
}

export const currentStep = (state, id, defs) => (id in state.active ? defs[id]?.steps[state.active[id]] : null);

export function stepMatches(step, ev) {
  if (!step || step.do !== ev.type) return false;
  switch (ev.type) {
    case 'talk': return step.npc === ev.npc;
    case 'take': return step.item === ev.item;
    case 'enter': return step.door === ev.door;
    case 'zone': case 'interact': case 'cutscene': case 'game': return step.id === ev.id;
    case 'ride': return step.id === 'any' || step.id === ev.id;
    default: return false;
  }
}

// feed an event in; returns what happened [{ quest, step, completed }]
export function handleEvent(state, defs, ev) {
  const out = [];
  for (const id of Object.keys(state.active)) {
    const step = currentStep(state, id, defs);
    if (!stepMatches(step, ev)) continue;
    const at = state.active[id];
    state.active[id] = at + 1;
    const completed = state.active[id] >= defs[id].steps.length;
    if (completed) {
      delete state.active[id];
      state.done.push(id);
      if (state.track === id) state.track = Object.keys(state.active)[0] || null;
    }
    out.push({ quest: id, step: at, completed });
  }
  return out;
}

// is a quest waiting at exactly this step? (e.g. "welcome:2" for special talks)
export const atStep = (state, key) => { const [id, n] = key.split(':'); return state.active[id] === +n; };
