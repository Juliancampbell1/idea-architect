import test from 'node:test';
import assert from 'node:assert/strict';
import { newIdea, putAt, toTray, setAside, bringBack, slide, drop, retype, clearLot, addLines, auto, reword, turn, placeAt, placesFor, placeOf } from '../src/js/build.js';
import { inspect } from '../src/js/rules.js';
import { KINDS } from '../src/js/parts.js';
import { solve, roomOf, placed, hit } from '../src/js/geometry.js';
import { upgrade } from '../src/js/migrate.js';
import { add, codes, put, at, slab, room, furnish, house } from './helpers.js';

const texts = I => I.items.map(i => i.t).sort();

test('sliding a foundation carries everything and flags nothing', () => {
  const h = house(), L = { x: h.r.x - h.s.x, z: h.door.z - h.s.z }; slide(h.idea, h.s.id, h.s.x + 2, h.s.z - 3); drop(h.idea, h.s.id);
  assert.equal(h.r.x - h.s.x, L.x); assert.equal(h.door.z - h.s.z, L.z); assert.deepEqual(inspect(h.idea).flags, []);
});
test('taking a belief off the lot flags every room on it until a new one is picked', () => {
  const h = house(); toTray(h.idea, h.s.id); assert.ok(codes(h.idea, h.r).includes('room.belief')); assert.ok(codes(h.idea, h.r).includes('room.place'));
  const s = slab(h.idea, 'Sharing saves money'); putAt(h.idea, h.r.id, 'room', s.id); h.r.from = s.id; assert.deepEqual(codes(h.idea, h.r), []); assert.equal(roomOf(h.idea, h.door), h.r);
});
test('turning a belief into another part flags its rooms', () => { const h = house(); retype(h.idea, h.s.id, 'door'); assert.ok(codes(h.idea, h.r).includes('room.belief')); });
test('pulling a belief out from under a room flags that room', () => { const h = house(); placeAt(h.idea, h.s.id, 'slab', -9, 9); assert.ok(codes(h.idea, h.r).includes('room.belief')); });
test('taking a room off sends its four parts back to the tray', () => { const h = house(), a = texts(h.idea); toTray(h.idea, h.r.id); for (const k of ['r', 'post', 'door', 'pane', 'cap']) assert.equal(h[k].p, ''); assert.equal(h.roof.p, 'roof'); assert.deepEqual(texts(h.idea), a); });
test('moving a room brings its parts', () => { const h = house(); slide(h.idea, h.r.id, h.r.x + 4, h.r.z + 3); drop(h.idea, h.r.id); for (const k of ['post', 'door', 'pane', 'cap']) assert.equal(roomOf(h.idea, h[k]), h.r, k); });
test('a part dropped near a room snaps on, and far away stays loose', () => { const h = house(); slide(h.idea, h.door.id, h.r.x + 1, h.r.z + 3); drop(h.idea, h.door.id); assert.equal(roomOf(h.idea, h.door), h.r); slide(h.idea, h.door.id, 13, 13); drop(h.idea, h.door.id); assert.equal(roomOf(h.idea, h.door), null); assert.equal(h.door.x, 13); });
test('setting aside is always reversible', () => { const h = house(); setAside(h.idea, h.pane.id); assert.ok(h.pane.aside && !h.pane.p); bringBack(h.idea, h.pane.id); assert.ok(!h.pane.aside); });
test('rewording a belief asks again', () => { const h = house(); reword(h.idea, h.s.id, 'Neighbors like to help'); assert.ok(codes(h.idea, h.s).includes('slab.sure')); });
test('place it for me lands in a spot that follows the placement rule', () => {
  const idea = newIdea(), place = { slab: 'slab.ground', room: 'room.place', post: 'post.room', door: 'door.room', pane: 'pane.room', cap: 'cap.room', roof: 'roof.place', who: 'who.yard', tree: 'tree.yard' };
  auto(idea, add(idea, 'Belief').id, 'slab'); for (let k = 0; k < 6; k++) for (const p of ['room', 'post', 'door', 'pane', 'cap']) { const i = add(idea, p + k); auto(idea, i.id, p); assert.ok(!codes(idea, i).includes(place[p]), p + k); }
  for (const p of ['roof', 'who', 'who', 'who', 'tree', 'tree']) { const i = add(idea, p); auto(idea, i.id, p); assert.ok(!codes(idea, i).includes(place[p]), p); }
  const flat = placed(idea).filter(i => !['slab', 'cap', 'roof'].includes(i.p)); for (const a of flat) for (const b of flat) if (a !== b) assert.ok(!hit(a, b), a.t + ' overlaps ' + b.t);
});
test('two foundations never overlap when placed for you', () => { const idea = newIdea(); for (const t of 'ABCD') { const s = slab(idea, t); assert.equal(solve(idea).at[s.id].y, 0); } });
test('“where it goes” reports the place each part is in', () => { const h = house(); for (const k of ['s', 'r', 'post', 'door', 'pane', 'cap', 'roof', 'who']) { const o = placeOf(h.idea, h[k]); assert.ok(placesFor(h.idea, h[k].p, h[k]).some(x => x.key === o), k); } });
test('pasting a list, a copied board and a copied build', () => {
  const idea = newIdea(); assert.equal(addLines(idea, '- one\n• two\n\n3. three\n').added, 3); assert.equal(addLines(idea, 'one\ntwo').added, 0);
  const r = addLines(idea, 'My board: x\nThe why (2)\none\nfour (Built together)'); assert.deepEqual([r.added, r.sorted], [1, 1]); assert.equal(idea.items.find(i => i.t === 'four').w, 'Built together');
  addLines(idea, 'My build: y\n\nRooms\n- five [rests on: a] [why: it matters]\n\nStructure check\n- not a thought'); const f = idea.items.find(i => i.t === 'five'); assert.deepEqual([f.s, f.n], ['room', 'it matters']); assert.ok(!idea.items.some(i => /not a thought/.test(i.t)));
});
test('no thought is ever lost, whatever the moves', () => {
  let seed = 7; const R = n => (seed = (seed * 48271) % 2147483647) % n;
  for (let run = 0; run < 30; run++) {
    const { idea } = house(); for (let k = 0; k < 10; k++) add(idea, 'thought ' + k); const a = texts(idea);
    for (let k = 0; k < 80; k++) {
      const i = idea.items[R(idea.items.length)], p = KINDS[R(KINDS.length)];
      [() => auto(idea, i.id, p), () => placeAt(idea, i.id, p, R(28) - 14, R(28) - 14), () => toTray(idea, i.id), () => setAside(idea, i.id), () => i.p && retype(idea, i.id, p), () => i.p && (slide(idea, i.id, R(28) - 14, R(28) - 14), drop(idea, i.id)), () => i.p && turn(idea, i.id), () => R(9) || clearLot(idea)][R(8)]();
      inspect(idea);
    }
    assert.deepEqual(texts(idea), a); assert.deepEqual(texts(upgrade(JSON.parse(JSON.stringify(idea)))), a);
  }
});
test('a version 1 build opens whole, with problems marked', () => {
  const v1 = { id: 'old', name: 'Old one', at: 5, items: [
    { id: 'a', t: 'A belief', w: 'Yours', s: 'slab', p: 'slab', x: -4, z: -3, r: 0, n: '' }, { id: 'b', t: 'Is this early?', w: 'Built together', s: 'door', p: 'slab', x: -7, z: 3, r: 0, n: 'a note' },
    { id: 'c', t: 'A room', w: 'Yours', s: 'room', p: 'room', x: -1, z: -3, r: 0, n: '' }, { id: 'd', t: 'A loose one', w: 'Suggested', s: 'pane', p: '', x: 0, z: 0, r: 0, n: '' }, { id: 'e', t: 'Near', s: 'door', p: 'door', x: 0, z: -1, r: 0, n: '' }] };
  const o = upgrade(JSON.parse(JSON.stringify(v1)));
  for (const i of v1.items) { const k = o.items.find(q => q.id === i.id); for (const f of ['t', 'p', 'x', 'z', 'r', 'n', 's']) assert.equal(k[f], i[f]); }
  const b = o.items.find(i => i.id === 'b'); assert.ok(codes(o, b).includes('slab.statement')); assert.ok(codes(o, o.items[2]).includes('room.belief')); assert.equal(o.items[4].room, 'c'); assert.equal(o.name, 'Old one');
});
