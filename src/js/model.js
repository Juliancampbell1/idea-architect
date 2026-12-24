// Setting, changing, versioning and restoring the Phantasia model.
import { MAX_ROOMS } from './parts.js';
import { placed, byId, solve, roomOf } from './geometry.js';
import { newId, thought, auto, retype, putAt } from './build.js';
import { settle } from './slots.js';
import { MODEL_NAME } from './words.js';

const s = v => String(v || '').trim(), copy = v => JSON.parse(JSON.stringify(v));
export const draftOf = m => ({ ...copy(m), rooms: copy(m.rooms) });
export const tidy = d => ({ set: true, who: s(d.who), change: s(d.change), small: s(d.small), hands: s(d.hands), rooms: d.rooms.map(r => ({ id: r.id || newId(), name: s(r.name) })).filter(r => r.name).slice(0, MAX_ROOMS) });

// What would change between two models. Filling in a blank isn't a change of mind, so it's listed apart.
export function compare(a, b) {
  const edits = [], fills = [];
  for (const k of ['who', 'change', 'small', 'hands']) if (s(a[k]) !== s(b[k])) (s(a[k]) ? edits : fills).push(k);
  const gone = a.rooms.filter(r => !b.rooms.some(q => q.id === r.id)), added = b.rooms.filter(r => !a.rooms.some(q => q.id === r.id));
  const renamed = b.rooms.filter(r => a.rooms.some(q => q.id === r.id && s(q.name) !== s(r.name)));
  if (gone.length || renamed.length || added.length) (a.rooms.length ? edits : fills).push('rooms');
  return { edits, fills, gone, added, renamed };
}
export const isNewVersion = (idea, next) => idea.model.set && (!!idea.moved || compare(idea.model, next).edits.length > 0);

export const snapshot = idea => ({ vid: newId(), n: idea.ver, why: idea.verWhy, at: idea.verAt, until: Date.now(), moved: idea.moved, next: idea.next, apart: idea.apart, model: copy(idea.model), items: copy(idea.items) });

export function saveModel(idea, draft, why = '') {
  const next = tidy(draft), d = compare(idea.model, next), bump = isNewVersion(idea, next);
  if (bump) {
    idea.versions.push(snapshot(idea));
    idea.ver++; idea.verWhy = s(why); idea.verAt = Date.now(); idea.moved = 0; idea.next = '';
    const L = solve(idea), on = placed(idea);
    for (const r of d.gone) for (const i of on) if (i.p === 'room' && i.slot === r.id) {
      i.stale = `The room “${r.name}” left your ${MODEL_NAME}.`;
      for (const k of on) if (roomOf(idea, k, L) === i) k.stale = `Its room left your ${MODEL_NAME}.`;
    }
    for (const r of d.renamed) for (const i of on) if (i.p === 'room' && i.slot === r.id) i.stale = `Your ${MODEL_NAME} now calls this room “${r.name}.”`;
    if (d.edits.includes('who')) for (const i of on) if (i.p === 'who') i.stale = 'You changed who this is for.';
    if (['change', 'small', 'hands'].some(k => d.edits.includes(k))) for (const i of on) if (i.p === 'roof') i.stale = 'You changed the finish line. Does this line still fit?';
  } else if (!idea.model.set) { idea.verAt = Date.now(); }
  for (const r of d.added) for (const i of placed(idea)) if (i.p === 'room' && i.had === r.id && !d.renamed.includes(r)) {   // a restored room fits again
    const L = solve(idea); i.slot = r.id; i.stale = ''; for (const k of placed(idea)) if (roomOf(idea, k, L) === i) k.stale = '';
  }
  idea.model = next;
  grow(idea);
  settle(idea);
  return { bump, d };
}
// A model with more than six rooms needs a deeper foundation to hold them.
function grow(idea) {
  const need = Math.max(2, Math.ceil(idea.model.rooms.length / 3)) * 3, f = placed(idea).filter(i => i.p === 'slab').sort((a, b) => a.seq - b.seq)[0];
  if (f && need > 6 && (f.d || 6) < need) f.d = need;
}
export { grow };

// Restoring makes a new version from an old picture. Nothing is overwritten.
export const restore = (idea, v, why) => saveModel(idea, v.model, why);

// ---- a part that doesn't fit
export function keepIt(idea, id) {
  const i = byId(idea, id), L = solve(idea);
  if (i.p === 'room' && !idea.model.rooms.some(m => m.id === i.slot)) { addToModel(idea, id); for (const k of placed(idea)) if (roomOf(idea, k, L) === i) k.stale = ''; }
  i.stale = ''; settle(idea);
}
export const canAdd = (idea, i) => i.p !== 'room' || idea.model.rooms.length < MAX_ROOMS;
export function addToModel(idea, id) {
  const i = byId(idea, id);
  if (i.p === 'room') { if (!canAdd(idea, i)) return false; const m = { id: newId(), name: i.t }; idea.model.rooms.push(m); i.slot = m.id; grow(idea); }
  else i.slot = '+';
  settle(idea); return true;
}
export function useSlot(idea, id, slot) { byId(idea, id).slot = slot; byId(idea, id).stale = ''; settle(idea); }
export function plantIt(idea, id) { retype(idea, id, 'tree'); putAt(idea, id, 'tree', 'yard'); }

// ---- moving in
export function moveIn(idea) { idea.moved = Date.now(); }

// A quick sketch: one foundation, the room names and a main roof line.
export function sketch(idea, belief, rooms, line) {
  const add = t => { const i = thought(t); idea.items.push(i); return i.id; };
  idea.model = { ...idea.model, set: true, rooms: rooms.map(name => ({ id: newId(), name })).slice(0, MAX_ROOMS) }; idea.verAt = Date.now();
  auto(idea, add(belief), 'slab'); grow(idea);
  for (const m of idea.model.rooms) auto(idea, add(m.name), 'room', m.id);
  auto(idea, add(line), 'roof');
}
