// Where things are. Pure math, no screen and no saving.
import { PARTS, BESIDE } from './parts.js';

export const placed = idea => idea.items.filter(i => i.p);
export const byId = (idea, id) => idea.items.find(i => i.id === id);
export const dim = i => {
  const [a, b, h] = PARTS[i.p].s, d = i.p === 'slab' ? i.d || b : b;
  return i.r % 2 ? [d, a, h] : [a, d, h];
};
export const rect = i => { const [w, d] = dim(i); return { x: i.x, z: i.z, w, d }; };
export const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d;
export const inside = (a, b) => a.x >= b.x && a.z >= b.z && a.x + a.w <= b.x + b.w && a.z + a.d <= b.z + b.d;
export const hit = (a, b) => over(rect(a), rect(b));

// Each part rests on the highest thing already under it. Foundations go down first and roofs last.
const LAYER = { slab: 0, room: 1, post: 2, door: 2, pane: 2, who: 2, tree: 2, cap: 3, roof: 4 };
export function solve(idea) {
  const order = placed(idea).sort((a, b) => LAYER[a.p] - LAYER[b.p]), at = {};
  order.forEach((i, k) => {
    let y = 0, under = [];
    for (let j = 0; j < k; j++) if (hit(i, order[j])) {
      const t = at[order[j].id].top;
      if (t > y + .01) { y = t; under = [order[j]]; } else if (Math.abs(t - y) < .01) under.push(order[j]);
    }
    at[i.id] = { y, top: y + dim(i)[2], under };
  });
  return { at, order };
}

// Does this part touch the side of that room?
export function beside(i, room) {
  const a = rect(i), b = rect(room);
  const ax = a.x < b.x + b.w && b.x < a.x + a.w, az = a.z < b.z + b.d && b.z < a.z + a.d;
  return (ax && (a.z + a.d === b.z || b.z + b.d === a.z)) || (az && (a.x + a.w === b.x || b.x + b.w === a.x));
}
// The room a part is really attached to, or null when it isn't touching the one it belongs to.
export function roomOf(idea, i, L = solve(idea)) {
  const r = i.room && byId(idea, i.room);
  if (!r || r.p !== 'room' || !L.at[i.id]) return null;
  if (i.p === 'cap') return L.at[i.id].under.includes(r) ? r : null;
  return BESIDE.includes(i.p) && beside(i, r) ? r : null;
}
// Every square under this part is foundation, and nothing else is in between.
export function onFoundation(idea, i, L = solve(idea)) {
  const under = L.at[i.id].under;
  if (!under.length || under.some(u => u.p !== 'slab')) return false;
  const a = rect(i);
  for (let x = a.x; x < a.x + a.w; x++) for (let z = a.z; z < a.z + a.d; z++)
    if (!under.some(u => inside({ x, z, w: 1, d: 1 }, rect(u)))) return false;
  return true;
}
// Everything that travels with a part: what rests on it, plus what is attached to those rooms.
export function riders(idea, i, L = solve(idea)) {
  const g = new Set([i.id]);
  for (let grew = true; grew;) {
    grew = false;
    for (const k of L.order) if (!g.has(k.id) && (L.at[k.id].under.some(u => g.has(u.id)) || (k.room && g.has(k.room) && roomOf(idea, k, L)))) { g.add(k.id); grew = true; }
  }
  return idea.items.filter(k => g.has(k.id));
}
