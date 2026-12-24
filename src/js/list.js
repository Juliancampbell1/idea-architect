// The same house as a list, for a device that can't show 3D or anyone who prefers it.
import { PARTS, BESIDE } from './parts.js';
import { placed } from './geometry.js';
import { el, btn, icon } from './ui.js';
import { S, shown, report, pick } from './app.js';

export function listView() {
  const I = shown(), r = report(), on = placed(I), seen = new Set();
  const row = (i, kids) => { seen.add(i.id); const b = btn('', () => pick(i.id), '', 'li-' + i.id); b.append(icon(i.p), el('span', { textContent: i.t || 'Blank thought' })); if (r.striped.has(i.id)) b.append(el('em', { textContent: 'Under construction' })); if (S.sel === i.id) b.setAttribute('aria-pressed', 'true'); return el('li', {}, b, kids?.length ? el('ul', {}, ...kids) : null); };
  const empty = t => el('li', { className: 'empty', textContent: t });
  const rooms = s => on.filter(i => i.p === 'room' && r.c.L.at[i.id].under[0] === s).map(q => row(q, [...on.filter(k => (BESIDE.includes(k.p) || k.p === 'cap') && r.c.roomOf(k) === q).map(k => row(k)), ...r.missing.filter(m => m.room === q.id).map(m => empty(`Needs ${m.p === 'cap' ? 'a small roof' : 'a ' + PARTS[m.p].n.toLowerCase()}`))]));
  const house = [...on.filter(i => i.p === 'roof').map(i => row(i)), ...on.filter(i => i.p === 'slab').map(s => row(s, rooms(s)))], yard = on.filter(i => i.p === 'who' || i.p === 'tree').map(i => row(i)), rest = on.filter(i => !seen.has(i.id)).map(i => row(i));
  const todo = r.missing.filter(m => !m.room).map(m => empty(m.say));
  const sec = (t, k) => k.length ? [el('h2', { textContent: t }), el('ul', { style: 'padding:0;border:0' }, ...k)] : [];
  return el('div', {}, ...sec('The house', house), ...sec('The yard', yard), ...sec('Not attached to anything', rest), ...sec('Still to build', todo), on.length || todo.length ? null : el('p', { textContent: 'The lot is empty.' }));
}
