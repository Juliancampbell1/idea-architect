import test from 'node:test';
import assert from 'node:assert/strict';
import { planOf, planText } from '../src/js/plan.js';
import { moveIn, saveModel, draftOf } from '../src/js/model.js';
import { buildText } from '../src/js/text.js';
import { inspect } from '../src/js/rules.js';
import { newIdea, addLines, toTray } from '../src/js/build.js';
import { house, put } from './helpers.js';
test('the plan has everything, finish line first', () => {
  const h = house(); put(h.idea, 'tree', 'A repair class', 'yard', { n: 'Ten people ask' }); moveIn(h.idea); const p = planOf(h.idea), t = planText(p);
  assert.deepEqual(p.sections.map(s => s.h), ['The finish line', 'In one line', 'Who it’s for and what changes', 'What it rests on', 'The rooms', 'The people', 'What’s waiting', 'Next step']); assert.equal(p.draft, false); assert.deepEqual(p.gaps, []);
  for (const x of ['One shelf', 'A list on a door', 'One street, one toolbox', 'New neighbors', 'They borrow first', 'Neighbors want to help each other', 'The tool shelf', 'Most drills', 'What did you last buy', 'Sam borrowed a saw', 'Last June', 'Borrows first', 'Ten people ask', 'Ask three neighbors', 'Borrow it']) assert.ok(t.includes(x), x); assert.ok(!/DRAFT|missing/.test(t));
});
test('a half-built idea makes a draft that says what is missing', () => { const h = house(); toTray(h.idea, h.door.id); h.idea.next = ''; const t = planText(planOf(h.idea)); assert.match(t, /DRAFT/); assert.match(t, /needs a door/); assert.match(t, /no next step/); });
test('an empty idea still makes a clean draft', () => assert.ok(!/undefined|null/.test(planText(planOf(newIdea())))));
test('a finished version keeps its plan after the idea changes', () => { const { idea } = house(); moveIn(idea); const was = planText(planOf(idea)); saveModel(idea, { ...draftOf(idea.model), who: 'Renters' }, 'Bigger'); const v = idea.versions[0]; assert.equal(planText(planOf({ ...idea, ...v, ver: v.n })), was); });
test('a copied build pastes back with every thought', () => { const { idea } = house(), J = newIdea(); addLines(J, buildText(idea, inspect(idea))); assert.deepEqual(J.items.map(i => i.t).sort(), idea.items.map(i => i.t).sort()); });
