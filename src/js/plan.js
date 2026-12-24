// The one-page plan, made only from what's in the house. Pure: the screen and the copied text both use it.
import { inspect } from './rules.js';
import { PARTS } from './parts.js';
const ends = t => /[.!?…]["'”’)]*$/.test(t.trim()) ? t.trim() : t.trim() + '.', with_ = (t, n) => n && n.trim() ? `${ends(t)} ${ends(n)}` : t.trim();

export function planOf(I, r = inspect(I)) {
  const c = r.c, of = p => c.on.filter(i => i.p === p).sort((a, b) => a.seq - b.seq), m = I.model, S = [], add = (h, lines) => { lines = lines.filter(Boolean); if (lines.length) S.push({ h, lines }); };
  add('The finish line', [m.small && ['Smallest version', m.small], m.hands && ['In your hands', m.hands]]);
  add('In one line', of('roof').map(i => ['', i.t]));
  add('Who it’s for and what changes', [m.who && ['For', m.who], m.change && ['What changes', m.change]]);
  add('What it rests on', of('slab').map(i => ['', with_(i.t, i.n)]));
  const order = i => { const k = m.rooms.findIndex(x => x.id === i.slot); return k < 0 ? 99 : k; };
  const rooms = of('room').sort((a, b) => order(a) - order(b)).map(q => {
    const on = p => of(p).filter(i => c.roomOf(i) === q), belief = I.items.find(i => i.id === q.from && i.p === 'slab');
    return { name: q.t, lines: [...on('cap').map(i => ['In one line', i.t]), q.n.trim() && ['Why it’s here', q.n], belief && ['Comes from', belief.t], ...on('post').map(i => ['Holds up because', with_(i.t, i.n)]), ...on('door').map(i => ['Ask', i.t]), ...on('pane').map(i => ['Example', `${ends(i.t)}${i.madeUp ? ' (Made up)' : i.when.trim() ? ` (${i.when.trim()})` : ''}`])].filter(Boolean) };
  });
  const todo = m.rooms.filter(x => !of('room').some(q => q.slot === x.id)).map(x => ({ name: x.name, lines: [['', 'Not built yet.']] }));
  if (rooms.length || todo.length) S.push({ h: 'The rooms', rooms: [...rooms, ...todo] });
  add('The people', of('who').map(i => ['', with_(i.t, i.n)]));
  add('What’s waiting', of('tree').map(i => ['', `${ends(i.t)}${i.n.trim() ? ` Come back when: ${ends(i.n)}` : ''}`]));
  add('Next step', [I.next.trim() && ['', I.next.trim()]]);
  const gaps = [...r.flags.map(f => `${PARTS[f.p].n} “${f.t || 'blank'}”: ${f.say}`), ...r.missing.map(x => x.say), ...r.blanks.map(b => b.say), ...(r.needsNext ? ['There’s no next step yet.'] : [])];
  return { title: I.name || 'Untitled idea', ver: I.ver, draft: !I.moved, gaps, sections: S };
}
export function planText(p) {
  const o = [p.title, p.draft ? `DRAFT of version ${p.ver}` : `Version ${p.ver}`], line = ([k, t], pad = '') => `${pad}- ${k ? k + ': ' : ''}${t}`;
  if (p.draft && p.gaps.length) o.push('', 'Still missing', ...p.gaps.map(g => '- ' + g));
  for (const s of p.sections) { o.push('', s.h); if (s.rooms) for (const q of s.rooms) o.push(q.name, ...q.lines.map(l => line(l, '  '))); else o.push(...s.lines.map(l => line(l))); }
  return o.join('\n');
}
