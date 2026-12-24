// The first-time walkthrough: one tiny sample house, built with the real moves. Nothing here is saved.
import { MODEL_NAME } from './words.js';
import * as build from './build.js';
import * as model from './model.js';
import { byId } from './geometry.js';
import { el, btn } from './ui.js';
import { screens } from './screens.js';
import { S, idea, act, render, go, say, center, onOpen, menuExtra, remember, isWide } from './app.js';

const KEY = 'idea-architect-toured'; let kept = null;
const seen = () => { try { return !!localStorage.getItem(KEY); } catch { return true; } }, note = () => { try { localStorage.setItem(KEY, '1'); } catch { /* it will offer again */ } };
const T = { slab: ['Neighbors want to help each other', 'They already lend me things'], room: ['The tool shelf', 'It’s where the sharing happens'], post: ['Most drills get used once a year', 'Nobody needs their own'], door: ['Tell us about your tools', 'It starts the talk'], pane: ['Sam borrowed a saw and stayed for dinner', 'It shows what sharing does'], cap: ['Borrow it, don’t buy it', 'It’s easy to repeat'], roof: ['One street, one shared toolbox', 'It says the whole thing'], who: ['Sam, who just moved in', 'It’s for new neighbors'] };
const find = p => idea().items.find(i => i.s === p), place = (...kinds) => { act(I => { for (const p of kinds) { const i = I.items.find(k => k.s === p); build.auto(I, i.id, p); i.n = T[p][1]; if (p === 'slab') i.sure = 'yes'; if (p === 'room') i.from = I.items.find(k => k.p === 'slab').id; if (p === 'pane') i.when = 'Last June'; } }); S.sel = null; };

const STEPS = [
  { h: 'Build an idea like a house', t: 'This is a one-minute sample. You’ll build a tiny house for an idea about sharing tools.', b: 'Start' },
  { h: 'First, picture it', t: `Five questions set your ${MODEL_NAME}: who it’s for, what changes, the smallest version, the main rooms and what you’ll have at the end. Your answers draw a faint outline.`, b: 'Draw the outline', f: () => act(I => model.saveModel(I, { who: 'New neighbors', change: 'They borrow before they buy', small: 'One shelf on one porch', hands: 'A list taped inside a door', rooms: [{ id: 'shelf', name: 'The tool shelf' }] })) },
  { h: 'Lay the foundation', t: '“Neighbors want to help each other” is a belief, so it goes on the bottom. Tap the lot to set it down.', enter: () => { const i = find('slab'); S.arm = { id: i.id, p: 'slab' }; }, tap: true, b: 'Place it for me', f: () => place('slab') },
  { h: 'Add a room', t: 'A room is one main part. It sits on the belief it comes from.', b: 'Build the room', f: () => place('room') },
  { h: 'Hold it up, and let people in', t: 'A support is a reason the room holds up. A door is a question that lets someone in.', b: 'Add both', f: () => place('post', 'door') },
  { h: 'See the stripes?', t: 'Stripes mean under construction. “Tell us about your tools” isn’t a question, so it can’t be a door yet. You can put anything anywhere, but the house won’t pass until it’s fixed.', b: 'Make it a question', f: () => act(I => build.reword(I, find('door').id, 'What tool did you last buy for one job?')) },
  { h: 'Show an example, then roof it', t: 'A window is a story people can see into. The small roof says the room in one line.', b: 'Add both', f: () => place('pane', 'cap') },
  { h: 'Finish the house', t: 'The main roof is the whole idea in one line. People go in the yard, and so does anything that can wait.', b: 'Raise the roof', f: () => place('roof', 'who') },
  { h: 'It passes inspection', t: 'Every part is solid. Moving in turns the house into a one-page plan. When the idea grows, you renovate, and this version stays saved.', b: 'Move in', f: () => act(I => { I.next = 'Ask three neighbors'; model.moveIn(I); }) },
  { h: 'Your turn', t: 'You can replay this from the menu.', b: 'Go to my idea', f: () => end() }
];
function enter(k) { S.tour.k = k; S.arm = null; S.sel = null; STEPS[k].enter?.(); render(true); center(); say(STEPS[k].tap && !S.list ? 'Tap the lot' : ''); document.getElementById('tnext')?.focus({ preventScroll: true }); }
function next() { const s = STEPS[S.tour.k]; s.f?.(); if (S.tour) enter(S.tour.k + 1); }
export function startTour() {
  kept = { hist: S.hist, tab: S.tab, left: S.left, right: S.right, draft: S.draft, why: S.why, duck: S.duck, plan: S.plan }; const I = build.newIdea('Sample: tool library'); for (const p in T) I.items.push(build.thought(T[p][0], 'Sample', p));
  Object.assign(S, { sandbox: I, hist: [], sel: null, arm: null, past: null, watch: null, draft: null, duck: null, plan: false, big: false, tour: { k: 0, landed() { const i = find('slab'); act(() => { i.n = T.slab[1]; i.sure = 'yes'; }); enter(S.tour.k + 1); } } }); enter(0);
}
function end() { note(); Object.assign(S, kept, { sandbox: null, tour: null, sel: null, arm: null, past: null }); kept = null; go(isWide() ? S.right : S.tab); center(); remember(); }
screens.tour = () => { const k = S.tour.k, s = STEPS[k], last = k === STEPS.length - 1, bar = el('progress', { max: STEPS.length, value: k + 1 }); bar.setAttribute('aria-label', `Step ${k + 1} of ${STEPS.length}`);
  return [bar, el('h1', { textContent: s.h }), el('p', { textContent: s.t }), el('div', { className: 'r top' }, btn(s.b, next, 'go f', 'tnext'), last ? null : btn('Skip', end, '', 'tskip'))]; };
onOpen.push(() => { if (!seen() && !S.tour) startTour(); });
menuExtra.push({ near: 'build', t: () => 'Replay the walkthrough', f: startTour });
