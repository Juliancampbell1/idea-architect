// The faint outline: every place the Phantasia model expects a part, and which part fills it.
import { ON_ROOM } from './parts.js';
import { placed, solve, roomOf } from './geometry.js';

const KEYED = { slab: 'slab', roof: 'roof', who: 'who' };

export function slotsOf(idea, L = solve(idea)) {
  const on = placed(idea), out = [], at = (p, key) => on.find(i => i.p === p && i.slot === key) || null;
  for (const p of ['slab', 'roof', 'who']) out.push({ key: p, p, item: at(p, p) });
  for (const m of idea.model.rooms) {
    const room = at('room', m.id);
    out.push({ key: m.id, p: 'room', name: m.name, item: room });
    for (const p of ON_ROOM) out.push({ key: m.id + ':' + p, p, name: m.name, roomItem: room, item: room && on.find(i => i.p === p && i.slot === m.id + ':' + p && roomOf(idea, i, L) === room) || null });
  }
  return out;
}

export function slotIsReal(idea, i, L = solve(idea)) {
  if (i.slot === '+' || i.p === 'tree') return true;
  if (KEYED[i.p]) return i.slot === KEYED[i.p];
  if (i.p === 'room') return idea.model.rooms.some(m => m.id === i.slot);
  // A part on a room is judged by its room: when the room has no place, only the room is flagged.
  const r = roomOf(idea, i, L);
  if (!r || !idea.model.rooms.some(m => m.id === r.slot)) return true;
  return i.slot === r.slot + ':' + i.p;
}

// Give every placed part its matching place when one is open. Runs after each change.
export function settle(idea) {
  const L = solve(idea), on = placed(idea).sort((a, b) => (a.seq || 0) - (b.seq || 0));
  const real = new Set(slotsOf(idea, L).map(s => s.key)), taken = new Set();
  const same = s => String(s || '').trim().toLowerCase();
  const claim = (i, key) => { if (real.has(key) && !taken.has(key)) { taken.add(key); i.slot = key; return true; } return false; };
  for (const pass of [0, 1]) for (const i of on) {
    const isRoom = i.p === 'room';
    if (pass === 0 ? !isRoom && ON_ROOM.includes(i.p) : !ON_ROOM.includes(i.p)) continue;
    if (i.p === 'tree') { i.slot = ''; continue; }
    if (i.slot === '+') continue;
    if (KEYED[i.p]) { if (!claim(i, KEYED[i.p])) i.slot = ''; continue; }
    if (isRoom) {
      if (i.slot && claim(i, i.slot)) { i.had = i.slot; continue; }
      i.slot = '';
      const m = idea.model.rooms.find(m => same(m.name) === same(i.t) && !taken.has(m.id) && !on.some(k => k !== i && k.slot === m.id));
      if (m && claim(i, m.id)) i.had = m.id;
      continue;
    }
    const r = roomOf(idea, i, L);
    if (!r || !r.slot || r.slot === '+' || !claim(i, r.slot + ':' + i.p)) i.slot = '';
  }
  for (const i of idea.items) if (!i.p) i.slot = '';
  return idea;
}
