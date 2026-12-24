// The whole build as text, for pasting somewhere else.
import { PARTS, KINDS } from './parts.js';
import { roomOf } from './geometry.js';
export function buildText(I, r) {
  const o = [`My build: ${I.name}`], L = r.c.L;
  for (const p of KINDS) { const a = L.order.filter(i => i.p === p); if (a.length) o.push('', PARTS[p].many, ...a.map(i => { const on = roomOf(I, i, L) || (i.p === 'room' && I.items.find(k => k.id === i.from)); return `- ${i.t}${on ? ` [on: ${on.t}]` : ''}${i.n ? ` [why: ${i.n}]` : ''}`; })); }
  const loose = I.items.filter(i => !i.p && !i.aside), aside = I.items.filter(i => i.aside);
  if (loose.length) o.push('', 'Still loose', ...loose.map(i => '- ' + i.t)); if (aside.length) o.push('', 'Set aside', ...aside.map(i => '- ' + i.t));
  o.push('', 'Inspection', `${r.count.solid} of ${r.count.total} parts solid`, ...r.flags.map(f => `- “${f.t}”: ${f.say} ${f.fix}`), ...r.missing.map(m => '- ' + m.say), ...r.blanks.map(b => '- ' + b.say)); return o.join('\n');
}
