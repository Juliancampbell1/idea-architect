// The one-page plan, moving in, and what's left before you can.
import { planOf, planText } from './plan.js';
import { moveIn } from './model.js';
import { el, btn, field, copyText, dialog } from './ui.js';
import { screens, extra } from './screens.js';
import { renovate, pastExtra } from './screens-model.js';
import { S, idea, shown, report, act, type, go, say, render, locked, center } from './app.js';

const page = p => el('article', { className: 'page' }, el('p', { className: 'mu', textContent: p.draft ? `Draft of version ${p.ver}` : `Version ${p.ver}` }), el('h1', { textContent: p.title }),
  ...p.sections.map(s => el('section', {}, el('h2', { textContent: s.h }), ...(s.rooms ? s.rooms.map(q => el('div', { className: 'rm' }, el('h3', { textContent: q.name }), ...q.lines.map(line))) : s.lines.map(line)))));
const line = ([k, t]) => el('p', {}, k ? el('b', { textContent: k + ': ' }) : null, t);
const copy = p => { const b = btn('Copy the plan', () => copyText(b, planText(p)), 'f', 'pcopy'); return b; };

function enter() { act(moveIn); go('plan'); center(); say('Moved in. The house is finished.'); }
screens.plan = () => {
  const I = idea(), r = report(), p = planOf(shown(), r), out = [];
  if (I.moved) out.push(el('p', { className: 'note', textContent: `Version ${I.ver} is finished. When the idea grows, renovate: this version stays saved and the next one gets its own finish line.` }), el('div', { className: 'r top' }, copy(p), btn('Renovate', renovate, 'go f', 'prenovate')));
  else {
    if (p.gaps.length) out.push(el('div', { className: 'flag' }, el('div', {}, el('b', { textContent: `This is a draft. ${p.gaps.length} ${p.gaps.length === 1 ? 'thing is' : 'things are'} missing.` }), ...p.gaps.slice(0, 3).map(g => el('p', { textContent: g })), p.gaps.length > 3 ? el('p', { textContent: `And ${p.gaps.length - 3} more.` }) : null)));
    out.push(...field('What’s the next step?', 'next', 'input', { value: I.next, placeholder: 'The first thing you’ll do', oninput: e => { type('next', X => { X.next = e.target.value; }); ready(); } }));
    const row = el('div', { className: 'r top' }), ready = () => { const ok = report().ready; if (row.dataset.ok === String(ok)) return; row.dataset.ok = String(ok); row.replaceChildren(ok ? btn('Move in', enter, 'go f', 'movein') : btn('See what’s left', () => go('inspect'), 'go f', 'seeleft'), copyBtn); }, copyBtn = btn('Copy the draft', () => copyText(copyBtn, planText(planOf(idea(), report()))), 'f', 'pcopy'); ready(); out.push(row);
  }
  return [...out, page(p)];
};
pastExtra.push(v => btn(v.moved ? 'See its plan' : 'See its draft plan', () => { const p = planOf(shown(), report()); dialog(`Version ${v.n}`, [el('div', { className: 'r top' }, copy(p)), page(p)]); }, '', 'vplan'));

const blanks = extra.next;
extra.next = (r, I) => [...blanks(r, I), ...(r.needsNext && !locked() ? [el('h2', { textContent: 'Your plan' }), (() => { const b = btn('', () => { go('plan'); document.getElementById('next')?.focus(); }, 'row', 'needsnext'); b.append('There’s no next step yet.', el('small', { textContent: 'A finished plan says what you’ll do first.' })); return b; })()] : [])];
extra.inspect.push((r, I) => I.moved ? [el('p', { className: 'note', textContent: 'This version passed inspection.' })] : r.ready ? [el('p', { className: 'note', textContent: 'Everything is solid. The house is ready.' }), el('div', { className: 'r top' }, btn('Move in', enter, 'go f', 'imovein'))] : []);
