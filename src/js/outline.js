// Where each empty place in the model is drawn on the lot, as a faint outline.
import { placed, rect, over, dim, byId, solve } from './geometry.js';
import { slotsOf } from './slots.js';
import { sideSpot, slabSpot, roofSpot, yardSpot } from './build.js';

const OFF = { post: [-1, 0], door: [0, 2], pane: [1, 2], cap: [0, 0] };
export function outline(idea) {
  if (!idea.model.set) return [];
  const L = solve(idea), slots = slotsOf(idea, L), out = [], base = slots.find(s => s.p === 'slab').item || placed(idea).find(i => i.p === 'slab');
  const need = Math.max(2, Math.ceil(idea.model.rooms.length / 3)) * 3;
  let ground, y = 0;
  if (base) { const r = rect(base); ground = r; y = L.at[base.id].top; }
  else { const s = slabSpot(idea, { d: need }); ground = { x: s.x, z: s.z, w: 9, d: need }; y = .4; out.push({ key: 'slab', p: 'slab', x: s.x, z: s.z, y: 0, w: 9, d: need }); }
  const units = []; for (let z = 0; z + 3 <= ground.d; z += 3) for (let x = 0; x + 3 <= ground.w; x += 3) units.push({ x: ground.x + x, z: ground.z + z, w: 3, d: 3 });
  const block = placed(idea).filter(i => !['slab', 'roof', 'cap'].includes(i.p)).map(rect), used = new Set(), ghosts = [];
  for (const s of slots) if (s.p === 'room' && !s.item) {
    const k = idea.model.rooms.findIndex(m => m.id === s.key), ok = j => units[j] && !used.has(j) && !block.some(b => over(b, units[j]));
    let j = ok(k) ? k : units.findIndex((_, q) => ok(q)); if (j < 0) continue;   // no space left on this foundation: it stays on the inspection list
    used.add(j); const u = units[j], room = { x: u.x + 1, z: u.z };
    ghosts.push({ ...room, w: 2, d: 2 }); out.push({ key: s.key, p: 'room', name: s.name, ...room, y, w: 2, d: 2 });
    for (const p in OFF) out.push({ key: s.key + ':' + p, p, x: room.x + OFF[p][0], z: room.z + OFF[p][1], y: p === 'cap' ? y + 1.2 : y, w: p === 'cap' ? 2 : 1, d: p === 'cap' ? 2 : 1, rx: room });
  }
  for (const s of slots) if (s.roomItem && s.p !== 'room' && !s.item) {
    const r = s.roomItem, top = L.at[r.id];
    if (s.p === 'cap') { out.push({ key: s.key, p: 'cap', x: r.x, z: r.z, y: top.top, w: 2, d: 2 }); continue; }
    const taken = out.filter(o => o.of === r.id).map(o => ({ id: 'ghost' + o.key, p: o.p, x: o.x, z: o.z, r: 0 }));
    const c = sideSpot({ items: [...idea.items, ...taken] }, r, s.p, null); if (c) out.push({ key: s.key, p: s.p, x: c.x, z: c.z, y: top.y, w: 1, d: 1, of: r.id, rx: r });
  }
  if (!slots.find(s => s.p === 'roof').item) {
    const ghost = ghosts.map((g, k) => ({ id: 'g' + k, p: 'room', x: g.x, z: g.z, r: 0 })), slab = base ? [] : [{ id: 'gs', p: 'slab', x: ground.x, z: ground.z, r: 0, d: ground.d }];
    const s = roofSpot({ items: [...idea.items, ...ghost, ...slab] }); out.push({ key: 'roof', p: 'roof', x: s.x, z: s.z, y: y + 1.9, w: 4, d: 3 });
  }
  if (!slots.find(s => s.p === 'who').item) {
    const s = yardSpot({ items: base ? idea.items : [...idea.items, { id: 'gs', p: 'slab', x: ground.x, z: ground.z, r: 0, d: ground.d }] }, 'who', null); out.push({ key: 'who', p: 'who', x: s.x, z: s.z, y: 0, w: 1, d: 1 });
  }
  return out;
}
// Which way a part beside a room faces: away from the room. 0 front, 1 right, 2 back, 3 left.
export function facing(part, room) { return part.z >= room.z + 2 ? 0 : part.x >= room.x + 2 ? 1 : part.z < room.z ? 2 : 3; }
export { byId, dim };
