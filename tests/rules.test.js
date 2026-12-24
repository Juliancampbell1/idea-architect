// Every rule gets a good move and a bad move.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newIdea, putAt, toTray, slide, drop, setAside } from '../src/js/build.js';
import { RULES, inspect, stageOf, isQuestion, beliefsKey } from '../src/js/rules.js';
import { PARTS } from '../src/js/parts.js';
import { add, codes, put, at, slab, room, furnish, house } from './helpers.js';

const covered = new Set();
const rule = (code, good, bad) => {
  covered.add(code);
  test(`${code}: good move passes`, () => { const [idea, i] = good(); assert.ok(!codes(idea, i).includes(code), codes(idea, i).join()); });
  test(`${code}: bad move is marked but stays put`, () => {
    const [idea, i] = bad(); assert.ok(codes(idea, i).includes(code), 'expected ' + code + ', got ' + codes(idea, i));
    assert.ok(i.p, 'the part is still on the lot');
    const f = inspect(idea).flags.find(f => f.id === i.id && f.code === code);
    for (const k of ['say', 'why', 'fix']) assert.ok(f[k] && !/undefined/.test(f[k]), `${code} has words for ${k}`);
    assert.equal(inspect(idea).ready, false);
  });
};
const H = k => () => { const h = house(); return [h.idea, h[k]]; };
const H2 = (k, f) => () => { const h = house(); f(h[k], h); return [h.idea, h[k]]; };

test('a finished house passes inspection', () => { const { idea } = house(), r = inspect(idea); assert.deepEqual(r.flags, []); assert.deepEqual(r.missing, []); assert.deepEqual(r.blanks, []); assert.ok(r.ready); assert.deepEqual(r.count, { solid: 8, total: 8 }); });

rule('thought', H('s'), H2('s', i => { i.t = '  '; }));
rule('reason', H('r'), H2('r', i => { i.n = ''; }));
rule('slab.ground', H('s'), () => { const idea = newIdea(); slab(idea); return [idea, at(idea, 'slab', 'Tools are for sharing', 1, 1)]; });
rule('slab.statement', H('s'), H2('s', i => { i.t = 'Do neighbors want to help?'; }));
rule('slab.sure', H('s'), H2('s', i => { i.sure = 'no'; }));
rule('slab.count', () => { const idea = newIdea(); slab(idea); return [idea, slab(idea, 'Tools last longer when shared')]; },
  () => { const idea = newIdea(); let s; for (const t of ['A', 'B', 'C', 'D']) s = slab(idea, t); return [idea, s]; });
rule('room.place', H('r'), () => { const idea = newIdea(); slab(idea); return [idea, at(idea, 'room', 'The shelf', -10, -10)]; });
rule('room.belief', H('r'), H2('r', i => { i.from = ''; }));
for (const p of ['post', 'door', 'pane']) rule(p + '.room', H(p), () => { const h = house(); return [h.idea, at(h.idea, p, 'Is it far away?', 12, 12)]; });
rule('post.how', H('post'), H2('post', i => { i.n = ''; }));
rule('door.question', H('door'), H2('door', i => { i.t = 'Tell me what you bought'; }));
rule('pane.when', H('pane'), H2('pane', i => { i.when = ''; }));
rule('cap.room', H('cap'), () => { const h = house(); return [h.idea, at(h.idea, 'cap', 'Floating line', 12, 12)]; });
rule('cap.ready', H('cap'), H2('cap', (_, h) => toTray(h.idea, h.door.id)));
rule('roof.place', H('roof'), () => { const h = house(); toTray(h.idea, h.roof.id); return [h.idea, at(h.idea, 'roof', 'One street', -11, -11)]; });
rule('roof.one', H('roof'), H2('roof', (_, h) => put(h.idea, 'roof', 'Another line', 'house', { n: 'x' })));
rule('roof.rooms', H('roof'), H2('roof', (_, h) => { h.post.n = ''; }));
rule('who.yard', H('who'), () => { const h = house(); return [h.idea, at(h.idea, 'who', 'Lee', h.s.x + .5, h.s.z + 5.5, { n: 'Helps' })]; });
rule('who.role', H('who'), H2('who', i => { i.n = ''; }));
rule('tree.yard', () => { const h = house(); return [h.idea, put(h.idea, 'tree', 'Repair class', 'yard', { n: 'Ten people ask' })]; }, () => { const h = house(); return [h.idea, at(h.idea, 'tree', 'Repair class', h.s.x + .5, h.s.z + 5.5, { n: 'Later' })]; });
rule('tree.back', () => { const h = house(); return [h.idea, put(h.idea, 'tree', 'Repair class', 'yard', { n: 'Ten people ask' })]; }, () => { const h = house(); return [h.idea, put(h.idea, 'tree', 'Repair class', 'yard')]; });
rule('fit.stale', H('roof'), H2('roof', i => { i.stale = 'You changed the finish line.'; }));
rule('fit.place', H('door'), () => { const h = house(); return [h.idea, put(h.idea, 'door', 'Who else?', h.r.id, { n: 'x' })]; });

test('no rule is left without a good and a bad move', () => assert.deepEqual(RULES.map(r => r.code).filter(c => !covered.has(c)), []));
test('every part shows its meaning and an example', () => { for (const p of Object.values(PARTS)) assert.ok(p.mean && p.eg && p.q); });

test('made up counts as saying when a window happened', () => { const h = house(); h.pane.when = ''; h.pane.madeUp = true; assert.deepEqual(codes(h.idea, h.pane), []); });
test('question marks are found inside closing quotes', () => { assert.ok(isQuestion('Why “now?”')); assert.ok(isQuestion('Why now? ')); assert.ok(!isQuestion('Why? Because.')); });
test('saying four beliefs are separate clears the flag, and a new one brings it back', () => {
  const idea = newIdea(); let s; for (const t of ['A', 'B', 'C', 'D']) s = slab(idea, t);
  idea.apart = beliefsKey(idea); assert.deepEqual(codes(idea, s), []);
  const e = slab(idea, 'E'); assert.ok(codes(idea, e).includes('slab.count'));
});
test('every room needs a support, door, window and small roof', () => {
  const idea = newIdea(), r = room(idea, slab(idea)); assert.deepEqual(inspect(idea).missing.filter(m => m.room === r.id).map(m => m.p), ['post', 'door', 'pane', 'cap']);
  assert.ok(!inspect(idea).striped.has(r.id), 'a room waiting for parts is not striped'); furnish(idea, r); assert.equal(inspect(idea).missing.filter(m => m.room).length, 0);
});
test('a sketch needs one foundation, room names and a main roof line, and never passes', () => {
  const idea = newIdea(); assert.equal(stageOf(idea), 'empty'); slab(idea); assert.equal(stageOf(idea), 'started');
  idea.model.rooms = [{ id: 'a', name: 'Shelf' }]; idea.model.set = true; put(idea, 'roof', 'One street', 'house'); assert.equal(stageOf(idea), 'sketch'); assert.equal(inspect(idea).ready, false);
});
test('inspection only reads', () => { const { idea } = house(), a = JSON.stringify(idea); inspect(idea); assert.equal(JSON.stringify(idea), a); });
