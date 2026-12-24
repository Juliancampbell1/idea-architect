// The screens in the side panels. Each returns the elements to show.
import { PARTS, KINDS, ON_ROOM } from './parts.js';
import { placed, byId } from './geometry.js';
import * as build from './build.js';
import { stageOf } from './rules.js';
import { el, btn, icon, tint, quote } from './ui.js';
import { S, idea, shown, report, act, arm, step, pick, go, land, locked, play, stopWatch, addThoughts, say, render, stageName, remember } from './app.js';

export const tabsLeft = ['dump', 'build'], tabsRight = ['model', 'inspect', 'plan'];
const NAMES = { dump: 'Thoughts', build: 'Build', inspect: 'Inspect', model: 'Model', plan: 'Plan' };
export const tabName = t => NAMES[t];
export const extra = { build: [], inspect: [], dump: [], next: null };   // later stages add to these
const lockNote = () => el('p', { className: 'note', textContent: S.past ? 'You’re looking at an earlier version.' : 'This version is finished and locked. Renovate it from the Plan to change it.' });

export const screens = {
  dump() {
    const I = shown(), loose = I.items.filter(i => !i.p && !i.aside), aside = I.items.filter(i => i.aside), t = S.text;
    const box = el('textarea', { id: 'dump', rows: 3, value: t.dump || '', placeholder: 'Type, paste or use your keyboard’s mic. One thought per line.', oninput: e => { t.dump = e.target.value; remember(); } });
    box.setAttribute('aria-label', 'Your thoughts, one per line');
    const row = i => { const b = btn('', () => pick(i.id), 'row', 'th-' + i.id); b.append(i.t || 'Blank thought'); if (i.w && i.w !== 'Yours') b.append(el('small', { textContent: i.w })); return b; };
    return [el('h1', { textContent: 'Empty your head' }), el('p', { textContent: 'Get every loose thought down. No rules here.' }), ...(locked() ? [lockNote()] : [box, el('div', { className: 'r top' }, btn('Add to my tray', () => { if (!(t.dump || '').trim()) return document.getElementById('dump').focus(); const v = t.dump; t.dump = ''; addThoughts(v); }, 'go f', 'dumpadd'), ...extra.dump.map(f => f()))]),
      el('h2', { textContent: loose.length ? `In your tray (${loose.length})` : 'Your tray is empty' }), ...loose.map(row), ...(aside.length ? [el('h2', { textContent: `Set aside (${aside.length})` }), ...aside.map(row)] : [])];
  },
  build() {
    const I = idea(), p = S.arm?.p || KINDS[I.step] || 'slab', P = PARTS[p], loose = I.items.filter(i => !i.p && !i.aside).sort((a, b) => (b.s === p) - (a.s === p)), n = placed(I).filter(i => i.p === p).length, r = report();
    const strip = el('div', { className: 'steps' }, KINDS.map(k => { const b = btn('', () => step(k), '', 'step-' + k); b.append(icon(k)); b.setAttribute('aria-label', PARTS[k].n); b.title = PARTS[k].n; if (k === p) b.setAttribute('aria-current', 'step'); return b; }));
    const out = [strip, el('h1', { textContent: P.h }), el('p', { textContent: P.q }), el('p', { className: 'mu', textContent: `${P.mean} For example: ${P.eg}${n ? ` ${n} placed.` : ''}` })];
    if (locked()) return [...out, lockNote(), el('div', { className: 'r' }, btn('Watch it build', play, 'go f'))];
    if (S.arm) {
      const a = S.arm, k = byId(I, a.id), places = build.placesFor(I, p, k), blocked = !places.length;
      out.push(el('p', { className: 'big', textContent: k.t }));
      if (blocked) out.push(el('p', { className: 'note', textContent: p === 'room' ? 'There’s no foundation yet. You can still put this down, but it will be under construction.' : 'There are no rooms yet. You can still put this down, but it will be under construction.' }));
      if (S.list) out.push(el('div', { className: 'chips' }, places.map((q, j) => btn(q.label, () => land(p, (I, a) => build.putAt(I, a.id, a.p, q.key, a.slot)), j ? '' : 'go', 'to-' + q.key)), blocked ? btn('Put it down anyway', () => land(p, (I, a) => build.auto(I, a.id, a.p, a.slot))) : null));
      else out.push(el('div', { className: 'r' }, btn('Place it for me', () => land(p, (I, a) => build.auto(I, a.id, a.p, a.slot)), 'go', 'auto')));
      out.push(el('div', { className: 'r top' }, btn(k.p ? 'Never mind' : 'Put it back', () => arm(null), '', 'putback'), k.p ? null : btn('Set it aside', () => { act(I => build.setAside(I, a.id)); arm(null); say('Set aside. It’s kept under Thoughts.'); })));
      return out;
    }
    const need = r.missing.filter(m => m.p === p && m.room).map(m => byId(I, m.room)); if (ON_ROOM.includes(p) && need.length) out.push(el('p', { className: 'note', textContent: `Still needed on ${need.map(q => quote(q.t)).join(', ')}.` }));
    for (const f of extra.build) out.push(...f(p, I).filter(Boolean));
    const tray = el('div', { className: 'tray' }, loose.map(k => { const b = tint(btn('', () => arm(k.id, p), k.s === p ? 'fit' : '', 'tr-' + k.id), p); b.append(el('span', { textContent: k.t || 'Blank thought' }), el('small', { textContent: k.w })); return b; }));
    out.push(loose.length ? el('div', { className: 'lb', textContent: 'Tap a thought, then tap the lot' }) : null, loose.length ? tray : null);
    const inp = el('input', { id: 'new', placeholder: 'Add a new thought', value: S.text.new || '', autocomplete: 'off', oninput: e => { S.text.new = e.target.value; remember(); } }); inp.setAttribute('aria-label', 'Add a new thought');
    const add = e => { e.preventDefault(); const v = (S.text.new || '').trim(); if (!v) return inp.focus(); S.text.new = ''; inp.blur(); const k = build.thought(v, 'Yours', p); act(I => { I.items.unshift(k); }); arm(k.id, p); };
    const at = KINDS.indexOf(p); out.push(el('form', { className: 'r n', onsubmit: add }, inp, el('button', { textContent: 'Add', id: 'newadd' })),
      el('div', { className: 'r top' }, at ? btn('Back', () => step(KINDS[at - 1]), '', 'sback') : null, at < KINDS.length - 1 ? btn('Next: ' + PARTS[KINDS[at + 1]].n, () => step(KINDS[at + 1]), 'f', 'snext') : btn('Inspect it', () => go('inspect'), 'f', 'snext'), placed(I).length ? btn('Watch it build', play, '', 'watch') : null));
    return out.filter(Boolean);
  },
  inspect() {
    const r = report(), I = shown(), st = stageOf(I, r), out = [el('h1', { textContent: 'Inspection' }), el('p', { textContent: `${stageName()}. ${r.count.solid} of ${r.count.total} parts solid.` }), el('progress', { max: r.count.total || 1, value: r.count.solid })];
    out[2].setAttribute('aria-label', `${r.count.solid} of ${r.count.total} parts solid`);
    if (st === 'sketch') out.push(el('p', { className: 'note', textContent: 'Your sketch is done. It can stay a sketch, or you can grow it into a full house by finishing this list.' }));
    for (const f of extra.inspect) out.push(...f(r, I).filter(Boolean));
    if (r.flags.length) out.push(el('h2', { textContent: `Under construction (${r.striped.size})` }));
    const by = new Map(); for (const f of r.flags) by.set(f.id, [...by.get(f.id) || [], f]);
    for (const [id, fs] of by) { const b = btn('', () => pick(id), '', 'fl-' + id); b.append(el('b', { textContent: `${PARTS[fs[0].p].n}: ${fs[0].t || 'Blank thought'}` }), ...fs.map(f => el('p', {}, f.say, el('small', { textContent: f.why }), el('small', { textContent: 'To fix it: ' + f.fix })))); out.push(el('div', { className: 'flag' }, b)); }
    if (r.missing.length) out.push(el('h2', { textContent: `Still to build (${r.missing.length})` }), ...r.missing.map(m => { const b = btn('', () => step(m.p), 'row', 'ms-' + m.key.replace(/\W/g, '_')); b.append(m.say, el('small', { textContent: m.why })); b.disabled = locked(); return b; }));
    if (extra.next) out.push(...extra.next(r, I));
    return out;
  },
  watch() {
    const w = S.watch, I = shown(), i = byId(I, w.now), end = w.k === w.ids.length - 1, u = report().c.L.at[i.id].under, b = el('div', { className: 'r' }, btn('Back', () => { w.hold = true; w.to(-1); }, '', 'wback'), end ? btn('Watch again', play, '', 'wagain') : btn(w.hold ? 'Keep building' : 'Pause', () => { w.hold = !w.hold; render(); }, '', 'whold'), end ? null : btn('Next', () => w.to(1), '', 'wnext'), btn(end ? 'Back to building' : 'Stop', stopWatch, end ? 'go' : '', 'wstop'));
    b.firstChild.disabled = !w.k; return [el('progress', { max: w.ids.length, value: w.k + 1 }), el('div', { className: 'mu', textContent: PARTS[i.p].n + (u.length ? `, resting on ${u.map(k => quote(k.t)).join(' and ')}` : '') }), el('p', { className: 'big', textContent: i.t }), i.n ? el('p', { textContent: i.n }) : null, b];
  }
};
