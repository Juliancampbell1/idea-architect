// The app: what's on screen, what's selected, undo, and wiring the screens to the moves.
import { PARTS, KINDS } from './parts.js';
import { APP_NAME } from './words.js';
import { byId, placed, solve } from './geometry.js';
import * as build from './build.js';
import { upgrade } from './migrate.js';
import { draftOf } from './model.js';
import { inspect, stageOf } from './rules.js';
import { outline } from './outline.js';
import { createLot } from './lot3d.js';
import { createStore } from './store.js';
import { $, el, btn, dialog, closeDialog, dialogOpen, copyText, day } from './ui.js';
import { screens, tabsLeft, tabsRight, tabName } from './screens.js';
import { partPanel, flagBox } from './part.js';
import { listView } from './list.js';
import { buildText } from './text.js';

export const S = { sel: null, arm: null, tab: 'dump', left: 'dump', right: 'inspect', tall: false, plan: false, labels: true, list: false, watch: null, past: null, draft: null, why: '', duck: null, hist: [], text: {}, opened: false, sandbox: null, tour: null };
let lot = null, no3d = false, typing = null; const wide = matchMedia('(min-width:1000px)');
export const store = createStore({ onChange: arrived, onStatus: said, onConflict: () => { if (S.opened) askConflict(); } });

export const idea = () => S.sandbox || store.get(store.cur);
export const shown = () => S.past ? { ...idea(), ...S.past, ver: S.past.n, versions: [] } : idea();
export const locked = () => !!S.past || !!idea().moved;
export const parentOf = () => S.sandbox ? null : store.list().find(I => I.items.some(i => i.link === store.cur));
export const isWide = () => wide.matches;
let memo = null; export const report = () => memo ||= inspect(shown());
const stale = () => { memo = null; };

// ---- changing things: every action goes through here, so every action can be undone
const mark = made => { S.hist.push({ id: idea().id, was: JSON.stringify(idea()), made: made || [], draft: JSON.stringify([S.draft, S.why, S.duck]) }); if (S.hist.length > 80) S.hist.shift(); };
const keep = () => { if (!S.sandbox) store.save(idea()); };
export function act(fn, { made } = {}) { typing = null; mark(made); const r = fn(idea()); stale(); keep(); render(); return r; }
// Typing is one undo step per field visit.
export function type(key, fn) { if (typing !== key) { mark(); typing = key; } fn(idea()); stale(); keep(); bits(); }
// Changes to a model you haven't saved yet. They undo like everything else.
export function sketchModel(key, fn) { if (!key || typing !== key) mark(); typing = key; S.draft ||= draftOf(idea().model); fn(S.draft); remember(); if (key) bits(); else render(); }
export function undo() {
  if (S.tour) return;
  const h = S.hist.pop(); if (!h) return; typing = null; const I = upgrade(JSON.parse(h.was));
  if (S.sandbox) S.sandbox = I; else { I.rev = undefined; store.save(I); for (const id of h.made) { const m = store.get(id); if (m) { m.gone = true; store.save(m); } } store.cur = I.id; }
  S.past = null; S.arm = null; [S.draft, S.why, S.duck] = h.draft ? JSON.parse(h.draft) : [null, '', null]; remember(); if (S.sel && !byId(I, S.sel)) S.sel = null; stale(); render(); say('Undone');
}

// ---- moving around
export const say = t => { $('hint').textContent = t || ''; };
export function go(tab, keepSel) { typing = null; S.tab = tab; if (tabsLeft.includes(tab)) S.left = tab; else S.right = tab; if (!keepSel) S.sel = null; S.big = false; if (tab !== 'build') S.arm = null; if (tab !== 'model') S.past = null; remember(); stale(); render(true); }
export function pick(id) { typing = null; S.sel = id; S.arm = null; if (id) lot?.focus(id); render(true); }
export function arm(id, p, slot) { S.arm = id ? { id, p, slot } : null; S.sel = null; if (id) { S.tab = S.left = 'build'; idea().step = KINDS.indexOf(p); } render(); }
export function step(p) { idea().step = KINDS.indexOf(p); S.arm = null; go('build'); }
export function open(id) { store.cur = id; Object.assign(S, { sel: null, arm: null, past: null, draft: null, why: '', duck: null, watch: null }); recall(); typing = null; stale(); render(true); lot?.center(); }
export function openNew(name, extra) { const I = Object.assign(build.newIdea(name), extra); S.hist.push({ id: store.cur, was: JSON.stringify(idea()), made: [I.id] }); store.save(I); open(I.id); go('dump'); return I; }
export const center = () => lot?.center();
export const remember = () => { if (S.sandbox) return; const d = { ...store.getUi().drafts }; if (S.draft) d[idea().id] = [S.draft, S.why, S.duck]; else delete d[idea().id]; store.setUi({ tab: S.tab, left: S.left, right: S.right, list: S.list, labels: S.labels, drafts: d, text: S.text }); };
const recall = () => { const d = store.getUi().drafts?.[store.cur]; if (d) [S.draft, S.why, S.duck] = d; };   // an unsaved model is still there next time

// ---- placing
export function land(p, fn) { const a = S.arm; act(I => { fn(I, a); S.arm = null; S.sel = a.id; }); const n = report().flags.filter(f => f.id === a.id).length; say(n ? 'Placed. It’s striped until it’s finished.' : 'Placed'); S.tour?.landed?.(); }
function tap({ x, z, slot, id }) {
  if (S.arm) return land(S.arm.p, (I, a) => { const s = a.p === 'room' ? a.slot || (slot && !slot.includes(':') ? slot : '') : ''; build.placeAt(I, a.id, a.p, x, z, s); });
  if (S.tour) return;
  const i = id && byId(shown(), id); if (id && id === S.sel && i.link && store.get(i.link)) return open(i.link);   // tap a room again to go inside
  pick(id && id !== S.sel ? id : null);
}
let grabbed = false;
const hands = {
  onTap: tap, onGrab: () => { typing = null; mark(); grabbed = true; },
  onDrag: (id, x, z) => build.slide(idea(), id, x, z),
  onDrop: id => { if (!grabbed) return; grabbed = false; build.drop(idea(), id); stale(); keep(); render(); },
  look: () => { const I = shown(), r = report(); return { idea: I, striped: r.striped, outline: S.draft && !S.past && (isWide() ? S.right : S.tab) === 'model' ? outline({ ...I, model: { ...S.draft, set: true, rooms: S.draft.rooms.filter(m => m.name.trim()) } }) : outline(I), sel: S.sel, arm: S.arm, plan: S.plan, labels: S.labels, watch: S.watch, locked: locked() }; }
};

// ---- watch it build
export function play() {
  const I = shown(), L = solve(I), o = [...L.order].sort((a, b) => (a.p === 'who' || a.p === 'tree') - (b.p === 'who' || b.p === 'tree') || L.at[a.id].y - L.at[b.id].y || KINDS.indexOf(a.p) - KINDS.indexOf(b.p)); if (!o.length) return say('Place a part first');
  S.sel = S.arm = null; const items = new Map(o.map(i => [i.id, i]));
  S.watch = { ids: o.map(i => i.id), k: 0, t: 0, hold: false, get now() { return this.ids[this.k]; }, tick(dt) { if (this.hold || this.k >= this.ids.length - 1) return; this.t += dt; const i = items.get(this.now); if (this.t > 2 + (i.t.length + i.n.length) * .03) this.to(1); }, to(d) { this.k = Math.max(0, Math.min(this.ids.length - 1, this.k + d)); this.t = 0; render(); } };
  lot?.center(); lot?.restart(); render(true);
}
export function stopWatch() { S.watch = null; lot?.drop(); lot?.center(); render(true); }

// ---- drawing
const STAGE = { empty: 'Empty lot', loose: 'Loose thoughts', started: 'Building', sketch: 'Sketch done', ready: 'Ready to move in', moved: 'Moved in' };
export const stageName = () => STAGE[stageOf(shown(), report())];
function fixes() { const r = report(); return r.flags.length + r.missing.length + r.blanks.length; }
function bits() {   // the parts of the screen that follow along while you type
  const r = report(), n = r.striped.size; $('undo').disabled = !S.hist.length;
  $('pill').textContent = `${S.past ? `Version ${S.past.n}` : stageName()} · ${r.count.solid} of ${r.count.total} parts solid`; $('pill').setAttribute('aria-label', $('pill').textContent + '. Open the inspection list');
  document.querySelectorAll('[data-badge]').forEach(d => { d.textContent = n; d.hidden = !n; d.title = n + ' under construction'; });
  const f = $('flags'), i = S.sel && byId(shown(), S.sel); if (f && i) f.replaceWith(flagBox(i)); if (i?.p === 'slab') for (const v of ['yes', 'no']) $('sure-' + v)?.setAttribute('aria-pressed', i.sure === v); if (S.list) $('list').replaceChildren(listView()); lot?.sync();
}
const tabs = list => list.map(t => { const b = btn(tabName(t), () => go(t), '', 'tab-' + t); if (t === 'inspect') { const d = el('span', { className: 'dot' }); d.dataset.badge = 1; b.append(d); } return b; });
function fill(host, node) { const y = host.scrollTop; host.replaceChildren(...[node].flat().filter(Boolean)); host.scrollTop = y; }
let lastKey = '';
export function render(top) {
  if (!idea()) return; const w = isWide(), a = document.activeElement, id = a?.id, at = a && 'selectionStart' in a ? [a.selectionStart, a.selectionEnd] : null, app = $('app'), I = idea();
  const part = S.sel && byId(shown(), S.sel); if (S.sel && !part) S.sel = null;
  app.className = [w ? 'wide' : 'phone', S.tour ? 'touring' : '', S.list ? 'listing' : '', S.big ? 'biglot' : !w && !part && !S.watch && S.tab === 'plan' ? 'tall' : ''].join(' ');
  const cover = S.tour ? screens.tour : S.watch ? screens.watch : part ? () => partPanel(part) : null;
  if (w) { fill($('lpanel'), screens[S.left]()); fill($('rpanel'), cover ? cover() : screens[S.right]()); $('ltabs').replaceChildren(...tabs(tabsLeft)); $('rtabs').replaceChildren(...tabs(tabsRight)); $('nav').replaceChildren(); }
  else { const r = !!cover || tabsRight.includes(S.tab); $('left').classList.toggle('show', !r); $('right').classList.toggle('show', r); $(r ? 'lpanel' : 'rpanel').replaceChildren(); fill($(r ? 'rpanel' : 'lpanel'), cover ? cover() : screens[S.tab]()); $('ltabs').replaceChildren(); $('rtabs').replaceChildren(); $('nav').replaceChildren(...tabs([...tabsLeft, ...tabsRight])); }
  const cur = w ? cover ? [S.left] : [S.left, S.right] : cover ? [] : [S.tab]; for (const t of cur) $('tab-' + t)?.setAttribute('aria-current', 'step');
  if (document.activeElement !== $('name')) $('name').value = I.name; $('name').disabled = !!S.past || !!S.sandbox;
  $('lab').setAttribute('aria-pressed', S.labels); $('plan').setAttribute('aria-pressed', S.plan); $('big').setAttribute('aria-pressed', !!S.big); $('tools').hidden = !!S.watch; for (const t of ['cen', 'lab', 'plan']) $(t).hidden = S.list;
  $('list').hidden = !S.list; const key = [S.tab, S.left, S.right, S.sel, !!S.watch, I.id].join(); if (top || key !== lastKey) { $('rpanel').scrollTop = 0; if (!w || lastKey.split(',')[1] !== S.left) $('lpanel').scrollTop = 0; } lastKey = key;
  $('left').inert = !!S.tour;
  if (S.arm) say(S.list ? 'Pick where it goes' : S.arm.p === 'slab' ? 'Tap the lot to set it down' : ['post', 'door', 'pane', 'cap'].includes(S.arm.p) ? 'Tap the room it belongs to' : 'Tap the lot to set it down'); else if (S.watch) say(`Building ${S.watch.k + 1} of ${S.watch.ids.length}`); else if (part) say(locked() ? '' : part.p && !S.list ? 'Drag it to move it' : ''); else say(placed(shown()).length && !S.list ? 'Tap a part to open it' : '');
  const up = parentOf(); $('out').hidden = !up; if (up) { $('out').textContent = `Back to ${up.name || 'Untitled idea'}`; $('out').onclick = () => { const r = up.items.find(i => i.link === I.id); open(up.id); if (r) pick(r.id); }; }
  $('stat').textContent = savedText();
  lot?.setPlan(S.plan); bits();
  if (id && document.activeElement?.id !== id && !dialogOpen()) { const n = $(id); if (n) { n.focus({ preventScroll: true }); if (at && n.setSelectionRange) try { n.setSelectionRange(...at); } catch { /* not a text box */ } } }
}
export function setList(on) { S.list = on || no3d; remember(); if (!S.list) requestAnimationFrame(() => { lot?.size(); lot?.center(true); }); render(); }
export const has3d = () => !no3d;
function lose3d() { no3d = true; S.list = true; lot = null; render(); }

// ---- saving messages
let saved = 'device'; const SAID = { account: 'Saved to your account', device: 'Saved on this device only', none: 'Couldn’t save. Copy your build from the menu.' };
export const savedText = () => S.sandbox ? 'Sample, not saved' : SAID[saved];
function said(s) { saved = s; const t = $('stat'); if (t) t.textContent = savedText(); }
function arrived(id) {
  const I = S.opened && !S.sandbox && idea(); if (I?.fresh && !I.items.length && !I.model.set && I.name === 'New idea' && !S.draft && I.id !== id && !store.get(id).gone) { I.gone = true; store.save(I); return open(id); }   // your ideas came in late: drop the blank stand-in
  if (id !== store.cur || !S.opened) return; const p = document.activeElement; if (p?.closest?.('.panel')) p.blur(); S.hist = S.hist.filter(h => h.id !== id); stale(); if (!S.sandbox) { render(); say('Updated from your other device'); } }
function askConflict() {
  const c = store.conflicts[0]; if (!c || S.sandbox) return; const m = store.get(c.id), box = (t, I, theirs) => el('div', { className: 'card' }, el('h3', { textContent: t }), el('p', { textContent: `Last changed ${new Date(I.at).toLocaleString()}. ${placed(I).length} of ${I.items.length} thoughts on the lot, version ${I.ver}.` }), el('div', { className: 'r top' }, btn('Use this one', () => { const o = store.resolve(c.id, theirs); closeDialog(); open(c.id); say(`The other is saved as “${o.name}”`); askConflict(); }, 'go')));
  dialog(`“${m.name}” changed in two places`, [el('p', { textContent: 'Pick the one to keep working on. The other is kept too, as its own idea in your list.' }), box('On this device', m, false), box('On your other device', c.theirs, true)], { closable: false });
}

// ---- menu
export const menuExtra = [];
function menu() {
  const list = store.list().sort((a, b) => b.at - a.at), sel = el('select', { id: 'pick', onchange: e => { closeDialog(); open(e.target.value); } }, ...list.map(I => el('option', { value: I.id, textContent: I.name || 'Untitled idea', selected: I.id === store.cur })));
  const paste = el('textarea', { id: 'paste', rows: 4, placeholder: 'One thought per line, or a board you copied' }), copy = btn('Copy my build', () => copyText(copy, buildText(shown(), report())));
  dialog('Menu', [el('label', { htmlFor: 'pick', textContent: 'Your ideas' }), sel, el('div', { className: 'r top' }, btn('New idea', () => { closeDialog(); openNew('New idea'); $('name').focus(); $('name').select(); }, 'go'), ...menuExtra.filter(m => m.near === 'new').map(m => btn(m.t(), () => { closeDialog(); m.f(); }))),
    ...locked() ? [] : [el('label', { htmlFor: 'paste', textContent: 'Bring in thoughts' }), paste, el('div', { className: 'r top' }, btn('Add to my tray', () => { const v = paste.value; if (!v.trim()) return paste.focus(); closeDialog(); addThoughts(v); }))],
    el('div', { className: 'lb', textContent: 'This build' }), el('div', { className: 'r' }, copy, !locked() && placed(idea()).length ? btn('Clear the lot', () => { closeDialog(); act(build.clearLot); S.sel = null; render(); say('Everything is back in your tray. Undo puts it back.'); }) : null, has3d() ? btn(S.list ? 'Show the 3D lot' : 'Show as a list', () => { closeDialog(); setList(!S.list); }) : null, ...menuExtra.filter(m => m.near !== 'new').map(m => btn(m.t(), () => { closeDialog(); m.f(); }))),
    el('p', { className: 'mu top', textContent: savedText() + (saved === 'device' ? '. It moves to your account when it can connect.' : '') })]);
}
export function addThoughts(v) { const r = act(I => build.addLines(I, v)); say(`${r.added} ${r.added === 1 ? 'thought' : 'thoughts'} added${r.sorted ? `, ${r.sorted} sorted to match your board` : ''}${!r.added && !r.sorted ? '. They’re already here' : ''}`); return r; }

// ---- start
export const onOpen = [];
function start(hot) {
  store.load(hot); const u = store.getUi(); Object.assign(S, { tab: u.tab || 'dump', left: u.left || 'dump', right: u.right || 'inspect', list: !!u.list, labels: u.labels !== false, text: u.text || {} });
  if (!screens[S.tab]) S.tab = 'dump'; if (!screens[S.right]) S.right = 'inspect';
  $('undo').onclick = undo; $('cen').onclick = () => lot?.center(); $('mbtn').onclick = menu; $('pill').onclick = () => { if (!S.tour) go('inspect'); };
  $('lab').onclick = () => { S.labels = !S.labels; remember(); render(); }; $('plan').onclick = () => { S.plan = !S.plan; render(); }; $('big').onclick = () => { S.big = !S.big; render(); requestAnimationFrame(() => { lot?.size(); lot?.center(); }); };
  $('name').oninput = e => type('name', I => { I.name = e.target.value; }); $('name').onblur = () => { typing = null; }; $('name').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
  addEventListener('focusout', e => { if (e.target.closest?.('.panel')) typing = null; });
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && !dialogOpen()) { e.preventDefault(); undo(); } if (e.key === 'Escape' && !dialogOpen() && !S.tour) { if (S.watch) stopWatch(); else if (S.arm) arm(null); else if (S.sel) pick(null); } });
  wide.addEventListener('change', () => render());
  const opened = first => { if (!store.get(store.cur) || store.get(store.cur).gone) store.cur = store.list().sort((a, b) => b.at - a.at)[0]?.id || ''; if (!store.cur) { const I = build.newIdea(); I.fresh = true; store.save(I); store.cur = I.id; } S.opened = true; recall(); begin(); if (first) onOpen.forEach(f => f()); askConflict(); };
  const local = store.get(store.cur) || store.list()[0]; if (local) opened(false);
  store.connect(ok => { if (!S.opened) { opened(true); if (!ok && window.claude) say('Couldn’t reach your account. Anything you make here is saved on this device.'); } else { onOpen.forEach(f => f()); askConflict(); } said(saved); });
}
function begin() {
  if (!lot && !no3d) { lot = createLot($('lot'), $('labs'), hands); if (!lot) { no3d = true; S.list = true; } else $('lot').addEventListener('lost3d', lose3d); }
  if (lot) { lot.sync(true); lot.size(); lot.center(true); } render(true); said(saved);
}
export function boot() { const hot = window.claude?.hot; hot?.snapshot?.(() => store.dump()); if (hot?.ready) hot.ready(start); else start(hot?.data); }
window.__idea = { S, idea, report, lot: () => lot, store };   // for tests
