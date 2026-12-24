// The Phantasia model: the five questions, talking it out, versions, parts that don't fit, sketches and inner houses.
import { MAX_ROOMS, PARTS } from './parts.js';
import { QUESTIONS, MODEL_NAME, TALK_NAME } from './words.js';
import { byId, placed } from './geometry.js';
import * as build from './build.js';
import * as model from './model.js';
import { inspect } from './rules.js';
import { slotsOf } from './slots.js';
import { el, btn, field, dialog, closeDialog, day, quote } from './ui.js';
import { screens, extra } from './screens.js';
import { partExtra, partLate } from './part.js';
import { S, idea, shown, report, act, arm, go, open, openNew, sketchModel, render, remember, say, menuExtra, store, locked } from './app.js';

const draft = () => S.draft || idea().model, filled = m => QUESTIONS.filter(q => q.k === 'rooms' ? m.rooms.some(r => r.name.trim()) : m[q.k].trim()).length;
const clear = () => { S.draft = null; S.why = ''; S.duck = null; };
const parse = t => t.split(/\n|,|;/).map(x => x.trim()).filter(Boolean);

function save() {
  const I = idea(), next = model.tidy(draft()), bump = model.isNewVersion(I, next); if (bump && !S.why.trim()) { const w = document.getElementById('mwhy'); w?.focus(); return say('Add one line on why it changed'); }
  const d = draft(), why = S.why; const r = act(X => { const out = model.saveModel(X, d, why); clear(); return out; }); remember(); render(true);
  const n = report().flags.filter(f => f.code === 'fit.stale').length;
  if (r.bump && n) { go('inspect'); say(`Version ${idea().ver}. ${n} ${n === 1 ? 'part needs' : 'parts need'} another look.`); } else if (!placed(idea()).length) { go('build'); say('Your outline is on the lot. Start with the foundation.'); } else say(r.bump ? `Saved as version ${idea().ver}` : 'Model saved');
}

function roomsEditor(d) {
  const rooms = d.rooms.length ? d.rooms : [{ id: '', name: '' }];
  const list = rooms.map((r, k) => { const i = el('input', { id: 'mroom' + k, value: r.name, placeholder: k ? 'Another room' : 'The first main part', autocomplete: 'off', oninput: e => sketchModel('room' + k, m => { if (!m.rooms[k]) m.rooms[k] = { id: build.newId(), name: '' }; m.rooms[k].name = e.target.value; }) }); i.setAttribute('aria-label', `Room ${k + 1}`);
    const x = btn('Remove', () => sketchModel('', m => { m.rooms.splice(k, 1); }), '', 'mrx' + k); x.setAttribute('aria-label', `Remove room ${k + 1}`); x.disabled = !d.rooms.length; return el('div', { className: 'r n', style: 'margin-bottom:6px' }, i, x); });
  const more = btn('Add a room', () => { sketchModel('', m => { if (!m.rooms.length) m.rooms.push({ id: build.newId(), name: '' }); m.rooms.push({ id: build.newId(), name: '' }); }); document.getElementById('mroom' + (draft().rooms.length - 1))?.focus(); }, '', 'maddroom'); more.disabled = rooms.length >= MAX_ROOMS;
  return [...list, more, rooms.length >= MAX_ROOMS ? el('p', { className: 'mu', textContent: `${MAX_ROOMS} rooms is the most one house holds. Give a big room its own house instead.` }) : null];
}
const answers = m => el('div', {}, QUESTIONS.map(q => el('div', { className: 'card' }, el('h3', { textContent: q.q }), el('p', { textContent: q.k === 'rooms' ? m.rooms.map(r => r.name).join(', ') || 'Not sure yet' : m[q.k] || 'Not sure yet' }))));

// ---- how it grew
function versions() {
  const I = idea(); if (!I.versions.length) return [];
  const n = I.versions.length, k = S.past ? I.versions.findIndex(v => v.vid === S.past.vid) : n, now = S.past || { n: I.ver, why: I.verWhy, at: I.verAt, moved: I.moved };
  const s = el('input', { id: 'vslide', type: 'range', min: 0, max: n, step: 1, value: k, oninput: e => { const j = +e.target.value; S.sel = null; S.past = j < n ? I.versions[j] : null; go('model'); } }); s.setAttribute('aria-label', 'Version'); s.setAttribute('aria-valuetext', 'Version ' + now.n);
  return [el('h2', { textContent: 'How it grew' }), s, el('p', {}, el('b', { textContent: `Version ${now.n} of ${I.ver}. ` }), now.why ? `Why it changed: ${now.why} ` : 'The first picture. ', el('span', { className: 'mu', textContent: [day(now.at), now.moved ? 'Moved in' : ''].filter(Boolean).join('. ') }))];
}
export const pastExtra = [];
function past() {
  const v = S.past, r = report(), w = el('input', { id: 'rwhy', placeholder: 'One line on why you’re going back', autocomplete: 'off' });
  return [el('h1', { textContent: `Version ${v.n}` }), ...versions(), el('p', { className: 'note', textContent: `You’re looking at how it was: ${placed(v).length} parts on the lot, ${r.count.solid} of ${r.count.total} solid.` }),
    el('div', { className: 'r top' }, btn('Back to now', () => { S.past = null; go('model'); }, 'go', 'vnow'), ...pastExtra.map(f => f(v))), answers(v.model),
    el('label', { htmlFor: 'rwhy', textContent: `Want this ${MODEL_NAME} back? Restoring it makes version ${idea().ver + 1}.` }), w, el('div', { className: 'r top' }, btn('Restore this model', () => { if (!w.value.trim()) return w.focus(); const m = v.model; S.past = null; act(I => { model.saveModel(I, m, w.value); clear(); }); remember(); go('model'); say(`Restored as version ${idea().ver}`); }, '', 'vrestore'))];
}

// ---- talking it out, one question at a time
function duck() {
  const D = S.duck, q = QUESTIONS[D.k], d = draft(), isRooms = q.k === 'rooms', at = isRooms ? D.room ?? 0 : 0, val = isRooms ? d.rooms[at]?.name || '' : d[q.k];
  const set = v => sketchModel('duck' + D.k + '.' + at, m => { if (isRooms) { if (!m.rooms[at]) m.rooms[at] = { id: build.newId(), name: '' }; m.rooms[at].name = v; } else m[q.k] = v; });
  const move = n => { sketchModel('', m => { m.rooms = m.rooms.filter(r => r.name.trim()); S.duck = n === null ? null : { k: n }; }); if (S.duck) document.getElementById('duck')?.focus(); };
  const next = () => { if (isRooms && (draft().rooms[at]?.name || '').trim() && at + 1 < MAX_ROOMS) { sketchModel('', () => { S.duck = { k: D.k, room: at + 1 }; }); return document.getElementById('duck')?.focus(); } move(D.k + 1 < QUESTIONS.length ? D.k + 1 : null); };
  const box = el('textarea', { id: 'duck', rows: 3, value: val, placeholder: 'Talk with your keyboard’s mic, or type', oninput: e => { set(e.target.value); fill(); } }); box.setAttribute('aria-label', 'Your answer');
  const so = el('div', { id: 'duckso' }), fill = () => so.replaceChildren(el('h2', { textContent: `Your ${MODEL_NAME} so far (${filled(draft())} of 5)` }), answers(draft()));
  fill(); const last = D.k === QUESTIONS.length - 1;
  return [el('div', { className: 'r n' }, el('h1', { className: 'f', textContent: TALK_NAME }), btn('Close', () => move(null), '', 'duckx')), el('progress', { max: 5, value: D.k + 1 }), el('p', { className: 'big', textContent: isRooms && at ? 'What else is in there?' : q.ask }), D.nudge ? el('p', { className: 'note', textContent: q.nudge }) : null, box,
    el('div', { className: 'r top' }, D.k ? btn('Back', () => move(D.k - 1), '', 'duckback') : null, isRooms && at ? btn('That’s all the rooms', () => move(D.k + 1), '', 'duckall') : null, btn(last ? 'See my picture' : isRooms ? 'Next room' : 'Next', next, 'go', 'ducknext'), D.nudge ? null : btn('I’m stuck', () => { S.duck.nudge = true; render(); document.getElementById('duck')?.focus(); }, '', 'ducknudge'), btn('Not sure yet', () => { sketchModel('', m => { if (isRooms) m.rooms.splice(at, 1); else m[q.k] = ''; }); move(D.k + 1 < QUESTIONS.length ? D.k + 1 : null); }, '', 'duckskip')), so].filter(Boolean);
}
export const startDuck = () => { sketchModel('', () => { S.duck = { k: 0 }; }); go('model'); document.getElementById('duck')?.focus(); };

screens.model = () => {
  if (S.past) return past(); if (S.duck) return duck();
  const I = idea(), m = I.model, d = draft();
  if (I.moved && !S.draft) return [el('h1', { textContent: MODEL_NAME }), el('p', { textContent: `Version ${I.ver} is finished. Renovate when the idea grows.` }), el('div', { className: 'r' }, btn('Renovate', renovate, 'go', 'renovate')), ...versions(), answers(m)];
  const bump = model.isNewVersion(I, model.tidy(d)), out = [el('h1', { textContent: I.moved ? `Renovate: version ${I.ver + 1}` : MODEL_NAME }), el('p', { textContent: m.set ? 'This is your finish line. Changing it makes a new version.' : 'Picture the finished house first. Your answers draw a faint outline on the lot.' }),
    el('div', { className: 'r' }, btn(`Talk it out in ${TALK_NAME}`, startDuck, '', 'toduck'))];
  for (const q of QUESTIONS) if (q.k === 'rooms') out.push(el('div', { className: 'lb', textContent: q.q }), ...roomsEditor(d)); else out.push(...field(q.q, 'm-' + q.k, 'textarea', { rows: 2, value: d[q.k], placeholder: `Not sure yet? Leave it blank. For example: ${q.eg}`, oninput: e => { sketchModel(q.k, x => { x[q.k] = e.target.value; }); foot(); } }));
  const end = el('div', { id: 'mfoot' }), foot = () => { const b = model.isNewVersion(idea(), model.tidy(draft())); if (end.dataset.b === String(b) + !!S.draft) return; end.dataset.b = String(b) + !!S.draft; end.replaceChildren(...[...(b ? field(`Why is it changing? This saves as version ${I.ver + 1}.`, 'mwhy', 'input', { value: S.why, placeholder: 'One line', oninput: e => { S.why = e.target.value; remember(); } }) : []), el('div', { className: 'r top' }, btn(b ? `Save as version ${I.ver + 1}` : m.set ? 'Save the model' : 'Draw my outline', save, 'go f', 'msave'), S.draft ? btn('Discard changes', () => { act(clear); remember(); }, '', 'mdiscard') : null)].filter(Boolean)); };
  foot(); out.push(end, ...versions()); return out.filter(Boolean);
};
export function renovate() { sketchModel('', () => {}); go('model'); }
document.addEventListener('input', e => { if (/^mroom/.test(e.target.id)) { const I = idea(), b = model.isNewVersion(I, model.tidy(draft())); if (!!document.getElementById('mwhy') !== b) { const at = e.target.id; render(); document.getElementById(at)?.focus(); } } });

// ---- parts that don't fit the model
partExtra.push((i, I) => {
  const code = c => report().flags.some(f => f.id === i.id && f.code === c);
  if (i.stale) return [el('div', { className: 'lb', textContent: i.stale }), el('div', { className: 'r' }, btn('Keep it', () => { act(X => model.keepIt(X, i.id)); say('Kept'); }, 'go', 'fkeep'), btn('Move it', () => arm(i.id, i.p), '', 'fmove'), btn('Return to the tray', () => { act(X => build.toTray(X, i.id)); S.sel = null; render(true); say('Back in your tray'); }, '', 'ftray'))];
  if (!code('fit.place')) return [];
  const free = i.p === 'room' ? slotsOf(I).filter(s => s.p === 'room' && !s.item) : [], can = model.canAdd(I, i);
  return [el('div', { className: 'lb', textContent: free.length ? 'Which room in your model is this?' : `This isn’t in your ${MODEL_NAME}. What should happen?` }), free.length ? el('div', { className: 'chips' }, free.map(s => btn(s.name, () => act(X => model.useSlot(X, i.id, s.key)), '', 'slot-' + s.key))) : null,
    el('div', { className: 'r top' }, can ? btn('Add it to the model', () => { act(X => model.addToModel(X, i.id)); say('Added to your model'); }, free.length ? '' : 'go', 'fadd') : el('p', { className: 'mu', textContent: `Your model already has ${MAX_ROOMS} rooms.` }), btn('Plant it as a tree', () => { act(X => model.plantIt(X, i.id)); say('Planted in the yard'); }, '', 'ftree'))];
});

// ---- a room with its own house
partLate.push((i, I, off) => {
  if (i.p !== 'room' || S.sandbox) return []; const J = i.link && store.get(i.link), live = J && !J.gone, others = store.list().filter(x => x.id !== I.id);
  if (live) { const r = inspect(J); return [el('div', { className: 'card' }, el('h3', { textContent: `Its own house: ${J.name || 'Untitled idea'}` }), el('p', { textContent: J.moved ? 'Finished.' : `${r.count.solid} of ${r.count.total} parts solid.` }), el('div', { className: 'r top' }, btn('Go inside', () => open(J.id), 'go', 'inside'), ...off ? [] : [btn('Unlink it', () => { act(X => { byId(X, i.id).link = ''; }); say('Unlinked. The house is still in your list.'); }, '', 'unlink')]))]; }
  if (off) return [];
  const sel = others.length ? el('select', { id: 'linkto', onchange: e => act(X => { byId(X, i.id).link = e.target.value; }) }, el('option', { value: '', textContent: 'Or link a house you have', selected: true }), ...others.map(x => el('option', { value: x.id, textContent: x.name || 'Untitled idea' }))) : null; sel?.setAttribute('aria-label', 'Link a house you already have');
  return [el('div', { className: 'lb', textContent: 'Is this room big enough for its own house?' }), el('div', { className: 'r' }, btn('Give it a house', () => { const N = build.newIdea(i.t); act(X => { byId(X, i.id).link = N.id; }, { made: [N.id] }); store.save(N); open(N.id); go('dump'); say(`This is the house inside ${quote(i.t)}`); }, '', 'givehouse')), sel];
});

// ---- rooms named in the model, ready to build
extra.build.push((p, I) => {
  if (p !== 'room') return []; const free = slotsOf(I).filter(s => s.p === 'room' && !s.item); if (!free.length) return [];
  return [el('div', { className: 'lb', textContent: 'From your model' }), el('div', { className: 'chips' }, free.map(s => btn(s.name, () => { let k = I.items.find(i => !i.p && !i.aside && i.t.trim().toLowerCase() === s.name.trim().toLowerCase()); if (!k) { k = build.thought(s.name, 'Yours', 'room'); act(X => { X.items.unshift(k); }); } arm(k.id, 'room', s.key); }, '', 'mr-' + s.key)))];
});
extra.next = r => r.blanks.length ? [el('h2', { textContent: `Your ${MODEL_NAME} (${r.blanks.length} blank)` }), ...r.blanks.map(b => { const x = btn('', () => { go('model'); document.getElementById(b.k === 'rooms' ? 'mroom0' : 'm-' + b.k)?.focus(); }, 'row', 'bl-' + b.k); b.why && x.append(b.say, el('small', { textContent: b.why })); x.disabled = locked(); return x; })] : [];
extra.dump.push(() => idea().model.set ? null : btn('Next: Picture it', () => go('model'), '', 'topic'));

// ---- quick sketch
function sketchForm() {
  const a = el('textarea', { id: 'qbelief', rows: 2, placeholder: PARTS.slab.eg }), b = el('textarea', { id: 'qrooms', rows: 3, placeholder: 'One room per line' }), c = el('textarea', { id: 'qline', rows: 2, placeholder: PARTS.roof.eg }), n = el('input', { id: 'qname', placeholder: 'Name this idea', autocomplete: 'off' });
  dialog('Quick sketch', [el('p', { textContent: 'One belief, the room names and one line. Grow it into a full house whenever you want.' }), el('label', { htmlFor: 'qname', textContent: 'Name' }), n, el('label', { htmlFor: 'qbelief', textContent: PARTS.slab.q }), a, el('label', { htmlFor: 'qrooms', textContent: 'What are the main rooms? Names are enough.' }), b, el('label', { htmlFor: 'qline', textContent: PARTS.roof.q }), c,
    el('div', { className: 'r top' }, btn('Sketch it', () => { const rooms = parse(b.value); for (const [e, ok] of [[a, a.value.trim()], [b, rooms.length], [c, c.value.trim()]]) if (!ok) return e.focus(); if (rooms.length > MAX_ROOMS) { b.focus(); return document.getElementById('qmsg').textContent = `One house holds ${MAX_ROOMS} rooms. Take out ${rooms.length - MAX_ROOMS}.`; }
      closeDialog(); openNew(n.value.trim() || c.value.trim().slice(0, 40)); act(I => model.sketch(I, a.value.trim(), rooms, c.value.trim())); go('inspect'); say('Sketched'); }, 'go f', 'qgo')), el('p', { id: 'qmsg', className: 'mu', textContent: '' })]);
}
menuExtra.push({ near: 'new', t: () => 'Quick sketch', f: sketchForm });
