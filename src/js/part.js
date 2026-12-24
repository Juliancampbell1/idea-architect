// One part, opened: what's wrong with it, its thought, its reason and where it goes.
import { PARTS, KINDS, ON_ROOM } from './parts.js';
import { MODEL_NAME } from './words.js';
import { byId, placed, solve } from './geometry.js';
import * as build from './build.js';
import { beliefsKey } from './rules.js';
import { el, btn, icon, field, quote } from './ui.js';
import { S, shown, report, act, type, pick, arm, locked, say, step } from './app.js';

export const partLate = [], partExtra = [];   // later stages add sections here
export function flagBox(i) {
  const f = report().flags.filter(f => f.id === i.id);
  return el('div', { id: 'flags' }, f.length ? el('div', { className: 'flag' }, el('div', {}, el('b', { textContent: 'Under construction' }), ...f.map(k => el('p', {}, k.say + ' ', el('small', { textContent: k.fix }))))) : null);
}
export function partPanel(i) {
  const I = shown(), off = locked(), P = i.p && PARTS[i.p], id = i.id, has = c => report().flags.some(f => f.id === id && f.code === c), put = (k, v) => act(I => { byId(I, id)[k] = v; });
  const out = [el('div', { className: 'r n' }, P && icon(i.p), el('h1', { className: 'f', textContent: P ? P.n : i.aside ? 'Set aside' : 'Loose thought' }), btn('Done', () => pick(null), 'go', 'pdone'))];
  if (P) out.push(el('p', { className: 'mu', textContent: `${P.mean} For example: ${P.eg}` }), flagBox(i));
  if (off) out.push(el('p', { className: 'note', textContent: S.past ? 'You’re looking at an earlier version, so nothing here can change.' : 'This version is finished, so it’s locked. Renovate it from the Plan to change anything.' }));
  if (P && !off) for (const f of partExtra) out.push(...f(i, I).filter(Boolean));
  out.push(...field('The thought', 'txt', 'textarea', { rows: 2, value: i.t, disabled: off, oninput: e => type('txt' + id, I => build.reword(I, id, e.target.value)) }));
  if (!P) {
    if (!off) out.push(i.aside ? el('div', { className: 'r top' }, btn('Bring it back', () => { act(I => build.bringBack(I, id)); pick(null); say('Back in your tray'); }, 'go')) : null, el('div', { className: 'lb', textContent: 'What could this be?' }), el('div', { className: 'parts' }, KINDS.map(k => { const b = btn('', () => { if (i.aside) act(I => build.bringBack(I, id)); arm(id, k); }); b.append(icon(k), PARTS[k].n); return b; })), i.aside ? null : el('div', { className: 'r' }, btn('Set it aside', () => { act(I => build.setAside(I, id)); pick(null); say('Set aside. It’s kept under Thoughts.'); })));
    return out;
  }
  if (i.p === 'slab') {
    out.push(el('div', { className: 'lb', textContent: 'Is this really a belief?' }), el('div', { className: 'r' }, ['yes', 'no'].map(v => { const b = btn(v === 'yes' ? 'Yes, I believe it' : 'No', () => put('sure', v), '', 'sure-' + v); b.disabled = off; b.setAttribute('aria-pressed', i.sure === v); return b; })));
    if (has('slab.count')) out.push(el('div', { className: 'lb', textContent: 'Could two of these be one belief?' }), el('div', { className: 'r' }, btn('No, they’re separate', () => act(I => { I.apart = beliefsKey(I); }))), el('p', { className: 'mu', textContent: 'If two are the same, send one back to the tray.' }));
  }
  out.push(...field(P.why, 'why', 'textarea', { rows: 2, value: i.n, disabled: off, placeholder: i.p === 'who' ? 'It’s for them, or they help by…' : i.p === 'tree' ? 'When this happens' : 'Your reason, in your words', oninput: e => type('why' + id, I => { byId(I, id).n = e.target.value; }) }));
  if (i.p === 'room') {
    const beliefs = placed(I).filter(k => k.p === 'slab'), under = solve(I).at[id].under[0]?.id;
    out.push(el('div', { className: 'lb', textContent: 'Which belief does it come from?' }), beliefs.length ? el('div', { className: 'chips' }, beliefs.sort((a, b) => (b.id === under) - (a.id === under)).map(b => { const c = btn(i.from !== b.id && !i.from && b.id === under ? `Yes, ${quote(b.t)}` : quote(b.t), () => put('from', b.id), i.from !== b.id && !i.from && b.id === under ? 'go' : '', 'from-' + b.id); c.disabled = off; c.setAttribute('aria-pressed', i.from === b.id); return c; })) : el('p', { className: 'mu', textContent: 'There’s no foundation yet. Lay one first.' }));
  }
  if (i.p === 'pane') {
    const m = btn('It’s made up', () => put('madeUp', !i.madeUp), '', 'made'); m.setAttribute('aria-pressed', i.madeUp); m.disabled = off;
    out.push(...field('When or where did it happen?', 'when', 'input', { value: i.when, disabled: off, placeholder: i.madeUp ? 'Marked as made up' : 'Last June, at the shop', oninput: e => type('when' + id, I => { byId(I, id).when = e.target.value; }) }), el('div', { className: 'r top' }, m));
  }
  for (const f of partLate) out.push(...f(i, I, off).filter(Boolean));
  if (off) return out;
  const places = build.placesFor(I, i.p, i), now = build.placeOf(I, i);
  const w = el('select', { id: 'where', onchange: e => act(I => build.putAt(I, id, i.p, e.target.value)) }, now ? null : el('option', { value: '', textContent: places.length ? 'Pick a place' : i.p === 'room' ? 'Lay a foundation first' : 'Build a room first', selected: true, disabled: true }), ...places.map(p => el('option', { value: p.key, textContent: p.label, selected: p.key === now })));
  out.push(el('label', { htmlFor: 'where', textContent: 'Where it goes' }), w, el('div', { className: 'lb', textContent: 'Change what it is' }), el('div', { className: 'parts' }, KINDS.map(k => { const b = btn('', () => { if (k !== i.p) act(I => build.retype(I, id, k)); }, '', 'kind-' + k); b.append(icon(k), PARTS[k].n); b.setAttribute('aria-pressed', i.p === k); return b; })),
    el('div', { className: 'r' }, ['who', 'tree', 'post'].includes(i.p) || S.list ? null : btn('Turn it', () => act(I => build.turn(I, id))), btn('Back to the tray', () => { const n = ON_ROOM.length && i.p === 'room' ? I.items.filter(k => k.room === id).length : 0; act(I => build.toTray(I, id)); pick(null); say(n ? `Back in your tray, with its ${n} ${n === 1 ? 'part' : 'parts'}` : 'Back in your tray'); }, '', 'totray'), btn('Set it aside', () => { act(I => build.setAside(I, id)); pick(null); say('Set aside. It’s kept under Thoughts.'); })));
  return out;
}
