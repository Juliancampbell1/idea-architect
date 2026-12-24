// Every move you can make. These change one idea in place; the app saves an undo copy first.
import { PARTS, KINDS, LOT, ON_ROOM, BESIDE } from './parts.js';
import { placed, byId, dim, rect, over, hit, inside, solve, beside, roomOf, onFoundation, riders } from './geometry.js';
import { settle, slotsOf } from './slots.js';

let n = 0;
export const newId = () => Date.now().toString(36) + (n++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
export const blankModel = () => ({ set: false, who: '', change: '', small: '', rooms: [], hands: '' });
export const newIdea = (name = 'New idea') => ({ id: newId(), v: 2, name, at: 0, items: [], model: blankModel(), ver: 1, verWhy: '', verAt: 0, versions: [], moved: 0, next: '', apart: '', seq: 0, step: 0 });
export const thought = (t, w = 'Yours', s = '') => ({ id: newId(), t, w, s, p: '', x: 0, z: 0, r: 0, n: '', sure: '', from: '', room: '', when: '', madeUp: false, link: '', slot: '', had: '', stale: '', seq: 0, d: 0, aside: false });

const clamp = i => { const [w, d] = dim(i); i.x = Math.max(-LOT, Math.min(LOT - w, Math.round(i.x))); i.z = Math.max(-LOT, Math.min(LOT - d, Math.round(i.z))); };
const toEnd = (idea, i) => { idea.items = [...idea.items.filter(k => k !== i), i]; };
const others = (idea, i) => placed(idea).filter(k => k !== i);

// ---- finding room
const units = s => { const r = rect(s), out = []; for (let z = r.z; z + 3 <= r.z + r.d; z += 3) for (let x = r.x; x + 3 <= r.x + r.w; x += 3) out.push({ x, z, w: 3, d: 3 }); return out; };
const SIDES = { post: [[-1, 0], [-1, 1], [2, 0], [2, 1], [0, -1], [1, -1], [0, 2], [1, 2]], door: [[0, 2], [1, 2], [-1, 1], [2, 1], [-1, 0], [2, 0], [0, -1], [1, -1]], pane: [[1, 2], [0, 2], [2, 1], [2, 0], [-1, 1], [-1, 0], [1, -1], [0, -1]] };
export function sideSpot(idea, room, p, self, near) {
  const block = placed(idea).filter(k => k !== self && k !== room && !['slab', 'cap', 'roof'].includes(k.p)).map(rect), slabs = placed(idea).filter(k => k.p === 'slab').map(rect);
  let best = null;
  SIDES[p].forEach(([dx, dz], k) => {
    const c = { x: room.x + dx, z: room.z + dz, w: 1, d: 1 };
    if (block.some(b => over(b, c)) || Math.abs(c.x + .5) > LOT || Math.abs(c.z + .5) > LOT) return;
    const s = near ? Math.hypot(c.x + .5 - near.x, c.z + .5 - near.z) : k + (slabs.some(b => inside(c, b)) ? 0 : 20);
    if (!best || s < best.s) best = { s, x: c.x, z: c.z };
  });
  return best;
}
export function slabSpot(idea, self) {
  const slabs = placed(idea).filter(k => k.p === 'slab' && k !== self).map(rect), block = others(idea, self).filter(k => k.p !== 'slab').map(rect);
  if (!slabs.length && !block.length) return { x: -4, z: -3 };
  let best = null; const D = self?.d || 6;
  for (let x = -LOT; x <= LOT - 9; x++) for (let z = -LOT; z <= LOT - D; z++) {
    const c = { x, z, w: 9, d: D }, s = slabs.filter(b => over(b, c)).length * 1000 + block.filter(b => over(b, c)).length * 40 + Math.abs(x + 4) + Math.abs(z + 3) * 1.1;
    if (!best || s < best.s) best = { s, x, z };
  }
  return best;
}
export function roomSpot(idea, slab, self, prefer = -1) {
  const block = others(idea, self).filter(k => !['slab', 'roof'].includes(k.p)).map(rect), free = c => !block.some(b => over(b, c)), u = units(slab);
  const order = prefer >= 0 && u[prefer] ? [u[prefer], ...u.filter((_, k) => k !== prefer)] : u;
  const f = order.find(free); if (f) return { x: f.x + 1, z: f.z };
  const r = rect(slab);
  for (let z = r.z; z + 2 <= r.z + r.d; z++) for (let x = r.x; x + 2 <= r.x + r.w; x++) if (free({ x, z, w: 2, d: 2 })) return { x, z };
  return null;
}
export function yardSpot(idea, p, self) {
  const all = others(idea, self), slabs = all.filter(k => k.p === 'slab').map(rect), block = all.filter(k => k.p !== 'slab' && k.p !== 'roof').map(rect);
  const base = slabs.length ? slabs : [{ x: -4, z: -3, w: 9, d: 6 }], x0 = Math.min(...base.map(b => b.x)), x1 = Math.max(...base.map(b => b.x + b.w)), z0 = Math.min(...base.map(b => b.z)), z1 = Math.max(...base.map(b => b.z + b.d));
  let best = null;
  for (let x = -LOT; x < LOT; x++) for (let z = -LOT; z < LOT; z++) {
    const c = { x, z, w: 1, d: 1 }, wide = { x: x - 1, z: z - 1, w: 3, d: 3 };
    if (base.some(b => over(b, c)) || block.some(b => over(b, wide))) continue;
    const s = p === 'who' ? Math.abs(z - z1 - 1) * 3 + Math.abs(x - (x0 + x1) / 2 + .5) + (z < z1 ? 30 : 0) : Math.abs(x - x1 - 1) * 2 + Math.abs(z - (z0 + z1) / 2) + (x < x1 ? 12 : 0);
    if (!best || s < best.s) best = { s, x, z };
  }
  return best || { x: -LOT, z: LOT - 1 };
}
export function roofSpot(idea) {
  const rooms = placed(idea).filter(k => k.p === 'room').map(rect), slabs = placed(idea).filter(k => k.p === 'slab').map(rect), b = rooms.length ? rooms : slabs.length ? slabs : [{ x: -4, z: -3, w: 9, d: 6 }];
  const x0 = Math.min(...b.map(r => r.x)), x1 = Math.max(...b.map(r => r.x + r.w)), z0 = Math.min(...b.map(r => r.z)), z1 = Math.max(...b.map(r => r.z + r.d));
  let best = null; const on = rooms.length ? rooms : b;
  for (let x = Math.floor(x0 - 3); x <= x1; x++) for (let z = Math.floor(z0 - 2); z <= z1; z++) {
    const c = { x, z, w: 4, d: 3 }, k = on.reduce((a, r) => a + Math.max(0, Math.min(x + 4, r.x + r.w) - Math.max(x, r.x)) * Math.max(0, Math.min(z + 3, r.z + r.d) - Math.max(z, r.z)), 0);
    const s = -k * 10 + Math.hypot(x + 2 - (x0 + x1) / 2, z + 1.5 - (z0 + z1) / 2) + (on.some(r => over(r, c)) ? 0 : 500);
    if (!best || s < best.s) best = { s, x, z };
  }
  return best;
}

// ---- attaching
// A part dropped near a room snaps to it. Farther away, it stays where you put it, attached to nothing.
export function snap(idea, i) {
  if (!ON_ROOM.includes(i.p)) { i.room = ''; return; }
  const c = { x: i.x + dim(i)[0] / 2, z: i.z + dim(i)[1] / 2 }, rooms = placed(idea).filter(k => k.p === 'room');
  let best = null;
  for (const r of rooms) {
    const s = i.p === 'cap' ? { x: r.x, z: r.z, s: Math.hypot(r.x + 1 - c.x, r.z + 1 - c.z) } : sideSpot(idea, r, i.p, i, c);
    if (s && s.s <= (i.p === 'cap' ? 2.1 : 2.3) && (!best || s.s < best.s)) best = { ...s, room: r.id };
  }
  if (best) { i.x = best.x; i.z = best.z; i.room = best.room; } else i.room = '';
}
const start = (idea, i, p) => {
  if (i.p && i.p !== p) leave(idea, i);
  i.p = p; i.s = p; i.aside = false; i.stale = ''; i.seq = ++idea.seq; if (p !== 'slab') i.d = 0;
};
const done = (idea, i) => { clamp(i); toEnd(idea, i); settle(idea); return i; };

// ---- moves
export function placeAt(idea, id, p, x, z, slot) {   // x, z: the middle of the part
  const i = byId(idea, id); if (i.p === 'slab') freeRooms(idea, i);   // pulled out from under its rooms
  if (i.p === 'room' && p === 'room') { slide(idea, id, x - 1, z - 1); if (slot) i.slot = slot; i.seq = ++idea.seq; return drop(idea, id); }   // its parts come along
  start(idea, i, p);
  const [w, d] = dim(i); i.x = Math.round(x - w / 2); i.z = Math.round(z - d / 2); clamp(i); snap(idea, i);
  if (p === 'room' && slot) i.slot = slot;
  return done(idea, i);
}
export function placesFor(idea, p, self) {
  const on = placed(idea).filter(k => k !== self), T = k => k.t || PARTS[k.p].n;
  if (p === 'slab') return [{ key: 'ground', label: 'Open ground' }];
  if (p === 'room') return on.filter(k => k.p === 'slab').map(k => ({ key: k.id, label: `On “${T(k)}”` }));
  if (ON_ROOM.includes(p)) return on.filter(k => k.p === 'room').map(k => ({ key: k.id, label: `${p === 'cap' ? 'On' : 'Beside'} “${T(k)}”` }));
  if (p === 'roof') return [{ key: 'house', label: 'Over the house' }];
  return [{ key: 'yard', label: 'In the yard' }];
}
// Where a part is now, as one of the keys above ('' when it’s somewhere that breaks its rule).
export function placeOf(idea, i, L = solve(idea)) {
  const u = L.at[i.id]; if (!u) return '';
  if (i.p === 'slab') return u.y === 0 ? 'ground' : '';
  if (i.p === 'room') return onFoundation(idea, i, L) ? u.under[0].id : '';
  if (ON_ROOM.includes(i.p)) return roomOf(idea, i, L)?.id || '';
  if (i.p === 'roof') return u.under.length ? 'house' : '';
  return u.y === 0 ? 'yard' : '';
}
export function putAt(idea, id, p, key, slot) {
  const i = byId(idea, id), moving = i.p === p; let bring = [];
  if (moving && p === 'room') { const L = solve(idea); bring = placed(idea).filter(k => roomOf(idea, k, L) === i); }
  if (moving && p === 'slab') bring = riders(idea, i).filter(k => k !== i);
  const was = { x: i.x, z: i.z }, keep = moving ? i.slot : '';
  start(idea, i, p); if (moving) i.slot = keep; if (slot) i.slot = slot;
  let s = null;
  if (p === 'slab') s = slabSpot(idea, i);
  else if (p === 'room') { const b = byId(idea, key), k = idea.model.rooms.findIndex(m => m.id === i.slot); s = b && roomSpot(idea, b, i, k) || (b ? { x: b.x, z: b.z } : { x: -LOT, z: -LOT }); }
  else if (ON_ROOM.includes(p)) { const r = byId(idea, key); if (r) { s = p === 'cap' ? { x: r.x, z: r.z } : sideSpot(idea, r, p, i); if (s) i.room = r.id; } }
  else if (p === 'roof') s = roofSpot(idea);
  else s = yardSpot(idea, p, i);
  if (!s) { i.room = ''; s = yardSpot(idea, 'who', i); }
  i.x = s.x; i.z = s.z; clamp(i);
  for (const k of bring) {
    const t = p === 'room' && k.p !== 'cap' ? sideSpot(idea, i, k.p, k) : null;
    if (t) { k.x = t.x; k.z = t.z; } else { k.x += i.x - was.x; k.z += i.z - was.z; }
  }
  return done(idea, i);
}
// “Place it for me”: one part, in the first place that needs it.
export function auto(idea, id, p, slot) {
  const i = byId(idea, id), L = solve(idea), opts = placesFor(idea, p, i); let key = opts[0]?.key || '';
  if (p === 'room') { const f = opts.find(o => roomSpot(idea, byId(idea, o.key), i)); if (f) key = f.key; if (!slot) slot = slotsOf(idea).find(s => s.p === 'room' && !s.item && s.name.trim().toLowerCase() === i.t.trim().toLowerCase())?.key; }
  if (ON_ROOM.includes(p)) { const f = opts.find(o => !placed(idea).some(k => k !== i && k.p === p && roomOf(idea, k, L)?.id === o.key)); if (f) key = f.key; }
  return putAt(idea, id, p, key, slot);
}
// Slide a part, with everything on top of it. `drop` snaps it when you let go.
export function slide(idea, id, x, z) {
  const i = byId(idea, id), g = riders(idea, i); const ax = i.x, az = i.z; i.x = x; i.z = z; clamp(i);
  for (const k of g) if (k !== i) { k.x += i.x - ax; k.z += i.z - az; }
}
export function drop(idea, id) { const i = byId(idea, id); i.stale = ''; snap(idea, i); clamp(i); toEnd(idea, i); settle(idea); return i; }

const reset = i => { i.s = i.p || i.s; i.p = ''; i.room = ''; i.slot = ''; i.stale = ''; i.x = i.z = 0; };
function freeRooms(idea, slab) { for (const k of idea.items) if (k.from === slab.id) k.from = ''; }
// What happens to other parts when this one stops being what it was.
function leave(idea, i) {
  if (i.p === 'slab') freeRooms(idea, i);
  if (i.p === 'room') for (const k of idea.items) if (k !== i && k.room === i.id) reset(k);
  i.room = ''; i.slot = ''; i.stale = '';
}
export function toTray(idea, id) { const i = byId(idea, id); if (i.p) { leave(idea, i); reset(i); } i.aside = false; settle(idea); return i; }
export function setAside(idea, id) { const i = toTray(idea, id); i.aside = true; return i; }
export function bringBack(idea, id) { byId(idea, id).aside = false; }
export function clearLot(idea) { for (const i of idea.items) if (i.p) reset(i); for (const i of idea.items) i.from = ''; settle(idea); }
export function retype(idea, id, p) {
  const i = byId(idea, id); if (i.p === p) return i;
  const c = { x: i.x + dim(i)[0] / 2, z: i.z + dim(i)[1] / 2 };
  return placeAt(idea, id, p, c.x, c.z);
}
export function turn(idea, id) { const i = byId(idea, id); i.r = (i.r + 1) % 4; clamp(i); settle(idea); }
export function reword(idea, id, t) { const i = byId(idea, id); if (i.t !== t) { i.t = t; i.sure = ''; } settle(idea); }

// ---- the tray
const HEADS = { 'the why': 'slab', 'what we say': 'roof', 'what we teach': 'room', 'stories and comics': 'pane', 'not sure yet': 'tree', 'loose thoughts': '', 'still loose': '', 'in the tray': '', 'set aside': '' };
for (const k of KINDS) { HEADS[PARTS[k].n.toLowerCase()] = k; HEADS[PARTS[k].many.toLowerCase()] = k; } HEADS.roof = HEADS.roofs = 'roof';
// One thought per line. Headings from a copied board or build sort the lines under them.
export function addLines(idea, text) {
  let s = '', added = 0, sorted = 0, skip = false; const ids = [];
  for (const raw of String(text).split('\n')) {
    const l = raw.trim(); if (!l) continue;
    const k = l.toLowerCase().replace(/ \(\d+\)$/, '').replace(/:$/, '');
    if (Object.hasOwn(HEADS, k)) { s = HEADS[k]; skip = false; continue; }
    if (/^(structure check|inspection)$/.test(k)) { skip = true; continue; }
    if (skip || /^my .*(board|build):/i.test(l)) continue;
    let t = l.replace(/^([-*•]|\d+[.)])\s+/, ''), w = 'Yours', why = '';
    t = t.replace(/ \[why: ([^\]]*)\]/, (_, a) => (why = a, '')).replace(/ \[(rests on|on): [^\]]*\]/, '');
    const m = t.match(/^(.*) \((Yours|Suggested[^)]*|Built together)\)$/); if (m) { t = m[1]; w = m[2]; }
    if (!t.trim()) continue;
    const h = idea.items.find(i => i.t === t);
    if (h) { if (s && !h.p && h.s !== s) { h.s = s; sorted++; } } else { const i = thought(t, w, s); i.n = why; idea.items.push(i); ids.push(i.id); added++; }
  }
  return { added, sorted, ids };
}
export { hit, beside };
