// The rules of the house. This file only reads a build and reports; it never changes one.
// Each rule: which parts it covers, `ok` (true when the part is fine), and the words shown when it isn't.
import { PARTS } from './parts.js';
import { placed, solve, roomOf, onFoundation, byId, hit } from './geometry.js';
import { slotsOf, slotIsReal } from './slots.js';
import { QUESTIONS, MODEL_NAME } from './words.js';

const said = s => !!String(s || '').trim();
export const isQuestion = t => /[?？]["'”’)\]]*\s*$/.test(String(t || ''));
const q = t => `“${String(t).length > 46 ? String(t).slice(0, 44).trim() + '…' : t}”`;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

export const NEEDS = { post: 'a support', door: 'a door', pane: 'a window', cap: 'a small roof' };
const partsOn = (c, room, p) => c.on.filter(i => i.p === p && c.roomOf(i) === room);
export const missingFrom = (c, room, kinds = ['post', 'door', 'pane', 'cap']) => kinds.filter(p => !partsOn(c, room, p).length);
export const beliefsKey = idea => placed(idea).filter(i => i.p === 'slab').map(i => i.id).sort().join();

const attach = p => ({ code: p + '.room', part: [p], ok: (c, i) => !!c.roomOf(i), field: 'where',
  say: `This ${PARTS[p].n.toLowerCase()} isn’t ${p === 'cap' ? 'on top of' : 'attached to'} a room.`,
  why: p === 'post' ? 'A reason has to hold something up.' : p === 'door' ? 'A door with no room leads nowhere.' : p === 'pane' ? 'An example has to show one part of the idea.' : 'It sums up one room, so it has to sit on that room.',
  fix: `Drag it to a room, or pick one under “Where it goes.”` });

export const RULES = [
  { code: 'thought', part: Object.keys(PARTS), ok: (c, i) => said(i.t), field: 'txt',
    say: 'This part has no thought in it.', why: 'Every part stands for something you think.', fix: 'Write the thought.' },
  { code: 'reason', part: ['slab', 'room', 'door', 'pane', 'cap', 'roof'], ok: (c, i) => said(i.n), field: 'why',
    say: 'This part has no reason yet.', why: 'The reason is what you’ll need when you come back later.', fix: i => `Answer: ${PARTS[i.p].why}` },

  { code: 'slab.ground', part: ['slab'], ok: (c, i) => c.L.at[i.id].y === 0, field: 'where',
    say: 'This foundation is on top of another one.', why: 'Each belief has to stand by itself.', fix: 'Drag it to open ground.' },
  { code: 'slab.statement', part: ['slab'], ok: (c, i) => !isQuestion(i.t), field: 'txt',
    say: 'This foundation is a question.', why: 'You can’t build on something you’re still asking.', fix: 'Reword it as a belief, or change it to a door.' },
  { code: 'slab.sure', part: ['slab'], ok: (c, i) => i.sure === 'yes', field: 'sure',
    say: i => i.sure === 'no' ? 'You said this isn’t really a belief.' : 'You haven’t said if this is really a belief.',
    why: 'Only you can judge what you believe.', fix: i => i.sure === 'no' ? 'Reword it, or change it to another part.' : 'Answer: Is this really a belief?' },
  { code: 'slab.count', part: ['slab'], ok: (c, i) => { const s = c.on.filter(k => k.p === 'slab'); return s.length < 4 || c.idea.apart === beliefsKey(c.idea) || i !== c.newest(s); }, field: 'apart',
    say: 'That’s four or more foundations.', why: 'Many beliefs under one idea often means two of them say the same thing.', fix: 'Could two of these be one belief? Combine them, or say they’re separate.' },

  { code: 'room.place', part: ['room'], ok: (c, i) => onFoundation(c.idea, i, c.L), field: 'where',
    say: 'This room isn’t fully on a foundation.', why: 'A main part needs a belief under it.', fix: 'Drag it onto a foundation, or pick one under “Where it goes.”' },
  { code: 'room.belief', part: ['room'], ok: (c, i) => { const b = i.from && byId(c.idea, i.from); return !!b && b.p === 'slab'; }, field: 'from',
    say: 'You haven’t said which belief this room comes from.', why: 'It shows why this part belongs in the idea at all.', fix: 'Pick the belief it comes from.' },

  attach('post'),
  { code: 'post.how', part: ['post'], ok: (c, i) => said(i.n), field: 'why',
    say: 'You haven’t said how this holds the room up.', why: 'Without the “how,” it’s just another thought.', fix: 'Answer: How does it hold that room up?' },

  attach('door'),
  { code: 'door.question', part: ['door'], ok: (c, i) => isQuestion(i.t), field: 'txt',
    say: 'This door isn’t a question.', why: 'A question gives someone else a way in. A statement doesn’t.', fix: 'Reword it so it ends in a question mark.' },

  attach('pane'),
  { code: 'pane.when', part: ['pane'], ok: (c, i) => said(i.when) || i.madeUp === true, field: 'when',
    say: 'You haven’t said when or where this happened.', why: 'People trust an example more when they know if it’s real.', fix: 'Add when or where, or mark it made up.' },

  attach('cap'),
  { code: 'cap.ready', part: ['cap'], ok: (c, i) => { const r = c.roomOf(i); return !r || !missingFrom(c, r, ['post', 'door', 'pane']).length; }, field: 'where',
    say: (i, c) => `Its room still needs ${list(missingFrom(c, c.roomOf(i), ['post', 'door', 'pane']).map(p => NEEDS[p]))}.`,
    why: 'A roof goes on after the walls are up.', fix: 'Finish the room under it.' },

  { code: 'roof.place', part: ['roof'], ok: (c, i) => c.L.at[i.id].under.length > 0 && c.on.some(k => (k.p === 'room' || k.p === 'slab') && c.covers(i, k)), field: 'where',
    say: 'The main roof isn’t over the house.', why: 'It’s the whole idea in one line, so it goes over all of it.', fix: 'Drag it over the house.' },
  { code: 'roof.one', part: ['roof'], ok: c => c.on.filter(k => k.p === 'roof').length === 1, field: 'where',
    say: 'There’s more than one main roof.', why: 'If the idea needs two lines, it isn’t settled yet.', fix: 'Keep the real one and send the other back to the tray.' },
  { code: 'roof.rooms', part: ['roof'], ok: c => c.roomsDone(), field: 'where',
    say: 'Some rooms under this roof aren’t finished.', why: 'The main roof goes on last.', fix: 'Finish every room first.' },

  { code: 'who.yard', part: ['who'], ok: (c, i) => c.L.at[i.id].y === 0, field: 'where',
    say: 'This person isn’t in the yard.', why: 'People come to the house. They aren’t part of the building.', fix: 'Drag them to open ground.' },
  { code: 'who.role', part: ['who'], ok: (c, i) => said(i.n), field: 'why',
    say: 'This person has no role yet.', why: 'You need to know if it’s for them or if they help.', fix: 'Say what their role is.' },
  { code: 'tree.yard', part: ['tree'], ok: (c, i) => c.L.at[i.id].y === 0, field: 'where',
    say: 'This tree isn’t in the yard.', why: 'Things that can wait stay outside the house.', fix: 'Drag it to open ground.' },
  { code: 'tree.back', part: ['tree'], ok: (c, i) => said(i.n), field: 'why',
    say: 'This tree has no “come back when.”', why: 'Without one, waiting turns into forgetting.', fix: 'Say when to come back to it.' },

  { code: 'fit.stale', part: Object.keys(PARTS), ok: (c, i) => !i.stale, field: 'stale',
    say: i => i.stale, why: `The ${MODEL_NAME} changed after you placed this.`, fix: 'Choose keep, move or return to the tray.' },
  { code: 'fit.place', part: Object.keys(PARTS).filter(p => p !== 'tree'), ok: (c, i) => !c.idea.model.set || !!i.stale || slotIsReal(c.idea, i, c.L), field: 'fit',
    say: `This has no place in your ${MODEL_NAME} yet.`, why: 'The model is your finish line, so extra parts move it.', fix: 'Add it to the model, or plant it as a tree.' }
];

const word = (f, i, c) => typeof f === 'function' ? f(i, c) : f;

export function context(idea) {
  const L = solve(idea), on = placed(idea);
  const c = { idea, L, on, roomOf: i => roomOf(idea, i, L),
    covers: (a, b) => hit(a, b) && L.at[a.id].y >= L.at[b.id].top - .01,
    newest: s => s.reduce((a, b) => (b.seq || 0) >= (a.seq || 0) ? b : a) };
  const memo = new Map();
  c.broken = i => { if (!memo.has(i.id)) { memo.set(i.id, []); memo.set(i.id, RULES.filter(r => r.part.includes(i.p) && !r.ok(c, i))); } return memo.get(i.id); };
  c.roomDone = room => !c.broken(room).length && !missingFrom(c, room).length && on.filter(i => c.roomOf(i) === room).every(i => !c.broken(i).length);
  c.roomsDone = () => { const rooms = on.filter(i => i.p === 'room'); return rooms.length > 0 && rooms.every(c.roomDone) && idea.model.rooms.every(m => rooms.some(r => r.slot === m.id)); };
  return c;
}

// The whole inspection: what is striped, what is missing, what is blank, and the count.
export function inspect(idea) {
  const c = context(idea), flags = [], missing = [], blanks = [];
  for (const i of c.L.order) for (const r of c.broken(i))
    flags.push({ id: i.id, p: i.p, t: i.t, code: r.code, field: r.field, say: word(r.say, i, c), why: word(r.why, i, c), fix: word(r.fix, i, c) });

  const slots = slotsOf(idea, c.L), solid = i => !c.broken(i).length;
  const names = new Set();
  const need = (p, key, say, why, room) => { if (!names.has(key)) { names.add(key); missing.push({ p, key, say, why, room: room || null }); } };
  for (const s of slots) if (!s.item) {
    if (s.p === 'slab') need('slab', 'slab', 'There’s no foundation yet.', 'Everything else rests on one belief.');
    else if (s.p === 'roof') need('roof', 'roof', 'There’s no main roof yet.', 'You need the whole idea in one line.');
    else if (s.p === 'who') need('who', 'who', 'Nobody is in the yard yet.', 'An idea is for someone.');
    else if (s.p === 'room') need('room', s.key, `The room ${q(s.name)} isn’t built yet.`, 'It’s in your model.');
    else if (s.roomItem) need(s.p, s.roomItem.id + ':' + s.p, `${q(s.roomItem.t)} needs ${NEEDS[s.p]}.`, 'Every room needs a support, a door, a window and a small roof.', s.roomItem.id);
  }
  for (const r of c.on.filter(i => i.p === 'room')) for (const p of missingFrom(c, r))
    need(p, r.id + ':' + p, `${q(r.t)} needs ${NEEDS[p]}.`, 'Every room needs a support, a door, a window and a small roof.', r.id);
  if (!c.on.some(i => i.p === 'room') && !idea.model.rooms.length) need('room', 'room', 'There are no rooms yet.', 'An idea needs at least one main part.');

  for (const a of QUESTIONS) if (a.k === 'rooms' ? !idea.model.rooms.length : !said(idea.model[a.k]))
    blanks.push({ k: a.k, say: `“${a.q}” isn’t answered yet.`, why: `It’s part of your ${MODEL_NAME}, which is the finish line.` });

  const extra = c.on.filter(i => i.slot === '+');
  const count = { solid: slots.filter(s => s.item && solid(s.item)).length + extra.filter(solid).length, total: slots.length + extra.length };
  const striped = new Set(flags.map(f => f.id));
  const structure = !flags.length && !missing.length && !blanks.length;
  return { flags, missing, blanks, count, striped, structure, needsNext: !said(idea.next), ready: structure && said(idea.next), c, slots };
}

// A quick sketch needs one foundation, the room names and a main roof line.
export function stageOf(idea, r = inspect(idea)) {
  if (idea.moved) return 'moved';
  if (r.ready) return 'ready';
  const on = p => placed(idea).some(i => i.p === p && said(i.t));
  if (on('slab') && on('roof') && (idea.model.rooms.length || on('room'))) return 'sketch';
  return placed(idea).length || idea.model.set ? 'started' : idea.items.length ? 'loose' : 'empty';
}
