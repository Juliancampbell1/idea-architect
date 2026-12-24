import test from 'node:test';
import assert from 'node:assert/strict';
import { newIdea, placeAt, toTray, slide, drop } from '../src/js/build.js';
import { saveModel, draftOf, isNewVersion, keepIt, addToModel, plantIt, useSlot, sketch, moveIn, restore } from '../src/js/model.js';
import { inspect, stageOf } from '../src/js/rules.js';
import { outline } from '../src/js/outline.js';
import { roomOf, over } from '../src/js/geometry.js';
import { upgrade } from '../src/js/migrate.js';
import { house, codes, put, room, slab, furnish } from './helpers.js';
const edit = (I, f, why = 'It grew') => { const d = draftOf(I.model); f(d); return saveModel(I, d, why); };
const two = () => { const h = house(); h.idea.model.rooms.push({ id: 'm2', name: 'The porch' }); h.r2 = room(h.idea, h.s, 'The porch'); h.f2 = furnish(h.idea, h.r2); return h; };

test('filling a blank is not a new version, changing an answer is', () => {
  const I = newIdea(); saveModel(I, { ...draftOf(I.model), who: 'Sam' }); assert.equal(I.ver, 1); edit(I, d => { d.small = 'A shelf'; }); assert.equal(I.ver, 1); edit(I, d => { d.who = 'Lee'; }); assert.equal(I.ver, 2); assert.equal(I.versions[0].model.who, 'Sam'); assert.equal(I.verWhy, 'It grew');
});
test('blank answers keep the house from passing', () => { const h = house(); h.idea.model.small = ''; const r = inspect(h.idea); assert.deepEqual(r.blanks.map(b => b.k), ['small']); assert.ok(!r.ready); });
test('removing a room flags that room and its parts, and nothing else', () => {
  const h = two(); assert.ok(inspect(h.idea).ready); edit(h.idea, d => { d.rooms = d.rooms.filter(r => r.id !== 'm2'); }); const bad = new Set(inspect(h.idea).flags.filter(f => f.code === 'fit.stale').map(f => f.id));
  assert.deepEqual(bad, new Set([h.r2, ...Object.values(h.f2)].map(i => i.id))); assert.equal(h.idea.versions[0].model.rooms.length, 2);
});
test('changing who flags the people, and the finish line flags the main roof', () => {
  let h = house(); edit(h.idea, d => { d.who = 'Renters'; }); assert.deepEqual(inspect(h.idea).flags.map(f => f.id), [h.who.id]);
  for (const k of ['change', 'small', 'hands']) { h = house(); edit(h.idea, d => { d[k] = 'Different'; }); assert.deepEqual(inspect(h.idea).flags.map(f => f.id), [h.roof.id], k); }
});
test('renaming a room flags only that room', () => { const h = two(); edit(h.idea, d => { d.rooms[1].name = 'The deck'; }); assert.deepEqual(inspect(h.idea).flags.filter(f => f.code === 'fit.stale').map(f => f.id), [h.r2.id]); });
test('keep adds a room back without a new version, and return empties the tray slot', () => {
  let h = two(); const out = d => { d.rooms.pop(); }; edit(h.idea, out); keepIt(h.idea, h.r2.id); assert.equal(h.idea.ver, 2); assert.equal(inspect(h.idea).flags.length, 0);
  h = two(); edit(h.idea, out); toTray(h.idea, h.r2.id); assert.equal(inspect(h.idea).flags.length, 0); assert.ok(h.idea.items.some(i => i.t === 'The porch'));
});
test('moving a room that no longer fits clears it when it lands on an open outline', () => { const h = two(); edit(h.idea, d => { d.rooms[1] = { id: 'm3', name: 'The attic' }; }); placeAt(h.idea, h.r2.id, 'room', h.r2.x + 1, h.r2.z + 1, 'm3'); assert.equal(h.r2.slot, 'm3'); for (const k of Object.values(h.f2)) assert.equal(roomOf(h.idea, k), h.r2); });
test('earlier versions keep the house as it was', () => { const h = two(), a = JSON.stringify(h.idea.items); edit(h.idea, d => { d.rooms.pop(); }); toTray(h.idea, h.r2.id); toTray(h.idea, h.s.id); assert.equal(JSON.stringify(h.idea.versions[0].items), a); assert.equal(JSON.stringify(upgrade(JSON.parse(JSON.stringify(h.idea))).versions[0].items.map(i => i.t)), JSON.stringify(JSON.parse(a).map(i => i.t))); });
test('restoring makes a new version and old rooms fit again', () => { const h = two(); edit(h.idea, d => { d.rooms.pop(); }); restore(h.idea, h.idea.versions[0], 'Porch matters'); assert.equal(h.idea.ver, 3); assert.equal(h.idea.versions.length, 2); assert.equal(h.idea.model.rooms.length, 2); assert.equal(inspect(h.idea).flags.filter(f => f.code.startsWith('fit')).length, 0); });
test('an extra part can join the model or become a tree', () => {
  const h = house(), d = put(h.idea, 'door', 'Who else?', h.r.id, { n: 'x' }), n = inspect(h.idea).count.total; assert.ok(codes(h.idea, d).includes('fit.place')); addToModel(h.idea, d.id); assert.deepEqual(codes(h.idea, d), []); assert.equal(inspect(h.idea).count.total, n + 1);
  const e = put(h.idea, 'pane', 'Extra', h.r.id, { n: 'x', madeUp: true }); plantIt(h.idea, e.id); assert.equal(e.p, 'tree'); assert.ok(!codes(h.idea, e).includes('tree.yard'));
});
test('an extra room can be added or matched to a named one', () => { const h = house(), r = room(h.idea, h.s, 'Garage'); assert.ok(codes(h.idea, r).includes('fit.place')); addToModel(h.idea, r.id); assert.equal(h.idea.model.rooms.length, 2); assert.equal(h.idea.ver, 1); const g = house(); g.idea.model.rooms.push({ id: 'q', name: 'Shed' }); const s = room(g.idea, g.s, 'Yard shed'); useSlot(g.idea, s.id, 'q'); assert.deepEqual(codes(g.idea, s), []); });
test('three rooms make eighteen parts', () => { const I = newIdea(); saveModel(I, { ...draftOf(I.model), rooms: ['a', 'b', 'c'].map(name => ({ id: name, name })) }); assert.equal(inspect(I).count.total, 18); assert.equal(outline(I).length, 18); });
test('the outline never overlaps itself, up to twelve rooms', () => { const I = newIdea(); saveModel(I, { ...draftOf(I.model), rooms: Array.from({ length: 12 }, (_, k) => ({ id: 'r' + k, name: 'R' + k })) }); const o = outline(I).filter(g => !['slab', 'cap', 'roof'].includes(g.p)); assert.equal(outline(I).length, 63); for (const a of o) for (const b of o) if (a !== b) assert.ok(!over(a, b)); });
test('a sketch lays one belief, the rooms and the line, and counts as a sketch', () => { const I = newIdea(); sketch(I, 'People share', ['Shelf', 'Porch', 'Shed', 'Attic', 'Yard', 'Den', 'Hall'], 'One street'); assert.equal(stageOf(I), 'sketch'); assert.equal(I.items.length, 9); assert.ok(!inspect(I).flags.some(f => /place|yard|ground/.test(f.code))); });
test('renovating a finished house keeps it and opens the next version', () => { const h = house(); moveIn(h.idea); assert.equal(stageOf(h.idea), 'moved'); assert.ok(isNewVersion(h.idea, h.idea.model)); edit(h.idea, () => {}, 'Next wing'); assert.equal(h.idea.ver, 2); assert.equal(h.idea.moved, 0); assert.ok(h.idea.versions[0].moved); });
test('sliding a stale part counts as moving it', () => { const h = house(); edit(h.idea, d => { d.who = 'Renters'; }); slide(h.idea, h.who.id, h.who.x + 1, h.who.z); drop(h.idea, h.who.id); assert.equal(inspect(h.idea).flags.length, 0); });
