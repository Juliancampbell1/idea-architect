// Stage 2: building by touch, under construction marks, the inspection list, undo, saving, conflicts, list view.
import assert from 'node:assert/strict';
import { device, account, PHONE, LAPTOP } from './kit.js';
const V1 = { id: 'old', name: 'Old build', at: 5, items: [
  { id: 'a', t: 'Neighbors want to help', w: 'Yours', s: 'slab', p: 'slab', x: -4, z: -3, r: 0, n: '' }, { id: 'b', t: 'Ask first: what do you need?', w: 'Built together', s: 'door', p: 'slab', x: -7, z: 3, r: 0, n: '' },
  { id: 'c', t: 'The shelf', w: 'Yours', s: 'room', p: 'room', x: -1, z: -3, r: 0, n: '' }, ...Array.from({ length: 20 }, (_, k) => ({ id: 'l' + k, t: 'Loose thought ' + k, w: 'Yours', s: 'pane', p: '', x: 0, z: 0, r: 0, n: '' }))] };
const texts = I => I.items.map(i => i.t).sort(), has = (R, id, c) => R.flags.some(f => f.id === id && f.code === c);

async function undoAll(shape, half) {
  const p = await device(account({ 'ideas/old': V1 }), shape), open = async id => { await p.press('#tab-inspect'); await p.press('#fl-' + id); };
  let turn = 0; const same = async (name, f) => { if (turn++ % 2 !== half) return; const a = await p.I(); await f(); const b = await p.I(); assert.notDeepEqual([b.items, b.apart], [a.items, a.apart], name + ' did something'); await p.press('#undo'); const c = await p.I(); assert.deepEqual([c.items, c.name, c.apart], [a.items, a.name, a.apart], name + ' undone'); };
  await same('type a reason', async () => { await open('a'); await p.fill('#why', 'Because'); }); await same('reword', async () => { await open('a'); await p.fill('#txt', 'New words'); });
  await same('belief yes', async () => { await open('a'); await p.press('#sure-yes'); }); await same('turn', async () => { await open('a'); await p.by('Turn it', '#rpanel'); }); await same('change type', async () => { await open('b'); await p.press('#kind-door'); });
  await same('to tray', async () => { await open('c'); await p.press('#totray'); }); await same('set aside', async () => { await open('c'); await p.by('Set it aside', '#rpanel'); }); await same('pick belief', async () => { await open('c'); await p.press('#from-a'); });
  await same('where it goes', async () => { await open('c'); await p.selectOption('#where', 'b'); }); await same('add thoughts', async () => { await p.press('#tab-dump'); await p.fill('#dump', 'x\ny'); await p.press('#dumpadd'); });
  await same('place for me', async () => { await p.press('#tab-build'); await p.press('#step-pane'); await p.press('.tray button'); await p.press('#auto'); }); await same('clear the lot', async () => { await p.press('#mbtn'); await p.by('Clear the lot', '#dlg'); });
  const n = await p.evaluate(() => window.__idea.store.list().length); await p.press('#mbtn'); await p.by('New idea', '#dlg'); assert.equal((await p.I()).items.length, 0); await p.press('#undo'); assert.equal((await p.I()).id, 'old'); assert.equal(await p.evaluate(() => window.__idea.store.list().length), n);
}

export default {
  async 'version 1 build opens with every thought, and problems marked'() {
    const p = await device(account({ 'ideas/old': V1 })), I = await p.I(), R = await p.R(); assert.deepEqual(texts(I), texts(V1)); assert.ok(has(R, 'b', 'slab.statement'));
    await p.press('#tab-inspect'); await p.press('#fl-b'); assert.match(await p.textContent('#flags'), /question/); return p;
  },
  async 'phone: build one room by tapping, fix it, and see it go solid'() {
    const p = await device(account());
    await p.fill('#dump', 'Sharing beats buying\nThe shelf\nWhat did you last borrow?'); await p.press('#dumpadd'); assert.equal((await p.I()).items.length, 3);
    await p.press('#tab-build'); await p.press('.tray button:has-text("Sharing")'); await p.lot(0, 0, 0); let I = await p.I(), s = I.items.find(i => i.p === 'slab'); assert.ok(s, 'placed by tapping the lot');
    assert.ok(has(await p.R(), s.id, 'slab.sure')); await p.press('#sure-yes'); await p.fill('#why', 'It saves money'); assert.ok(!(await p.R()).flags.some(f => f.id === s.id)); assert.equal(await p.locator('#flags .flag').count(), 0);
    await p.press('#pdone'); await p.press('#step-room'); await p.press('.tray button:has-text("The shelf")'); await p.lot(s.x + 2, .4, s.z + 1); I = await p.I(); const r = I.items.find(i => i.p === 'room'); assert.ok(r);
    await p.press('#from-' + s.id); await p.fill('#why', 'Tools live there'); assert.ok(!(await p.R()).flags.some(f => f.id === r.id));
    await p.press('#pdone'); await p.press('#step-door'); await p.press('.tray button:has-text("borrow")'); await p.lot(r.x + 1, .4, r.z + 2.6); I = await p.I(); const d = I.items.find(i => i.p === 'door'); assert.equal(d.room, r.id, 'snapped to the room');
  },
  async 'a bad move is allowed, striped, and listed'() {
    const p = await device(account()); await p.press('#tab-build'); await p.press('#step-room'); await p.fill('#new', 'Floating room'); await p.press('#newadd'); await p.lot(0, 0, 0);
    const R = await p.R(), i = (await p.I()).items[0]; assert.equal(i.p, 'room'); assert.ok(has(R, i.id, 'room.place')); await p.press('#pdone'); await p.press('#tab-inspect'); assert.match(await p.textContent('#rpanel'), /isn’t fully on a foundation/);
  },
  async 'dragging moves a part with everything on it, and undo puts it back'() {
    const p = await device(account({ 'ideas/old': V1 }), LAPTOP), was = await p.I(), at = (I, id) => I.items.find(i => i.id === id); await p.waitForTimeout(900);
    const go = async (x, y, z) => p.evaluate(a => window.__idea.lot().project(...a), [x, y, z]); let q = await go(3, .4, 1.5); await p.mouse.click(q.x, q.y); assert.equal(await p.evaluate(() => window.__idea.S.sel), 'a'); await p.waitForTimeout(1000);
    q = await go(3, .4, 1.5); const t = await go(3, .4, -4.5); await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.mouse.move((q.x + t.x) / 2, (q.y + t.y) / 2, { steps: 4 }); await p.mouse.move(t.x, t.y, { steps: 4 }); await p.mouse.up();
    const now = await p.I(); assert.notEqual(at(now, 'a').z, at(was, 'a').z); assert.equal(at(now, 'c').z - at(now, 'a').z, at(was, 'c').z - at(was, 'a').z); await p.press('#undo'); assert.deepEqual((await p.I()).items, was.items);
  },
  'undo reverses every kind of move, phone, part 1': () => undoAll(PHONE, 0),
  'undo reverses every kind of move, phone, part 2': () => undoAll(PHONE, 1),
  'undo reverses every kind of move, laptop, part 1': () => undoAll(LAPTOP, 0),
  'undo reverses every kind of move, laptop, part 2': () => undoAll(LAPTOP, 1),
  async 'a phone build opens the same on the laptop, live'() {
    const a = account(), p = await device(a), l = await device(a, LAPTOP); await p.fill('#dump', 'Made on the phone'); await p.press('#dumpadd'); await p.waitForTimeout(1500); const I = await p.I();
    const M = await device(a, LAPTOP); await M.waitForTimeout(300); const J = await M.evaluate(id => window.__idea.store.get(id), I.id); assert.deepEqual(J.items, I.items); assert.ok(await l.evaluate(id => window.__idea.store.get(id)?.items.length === 1, I.id));
  },
  async 'edits in two places keep both copies and ask'() {
    const a = account({ 'ideas/old': V1 }), p = await device(a), l = await device(a, LAPTOP); p.__off = true; await p.press('#tab-dump'); await p.fill('#dump', 'Phone only'); await p.press('#dumpadd'); assert.match(await p.textContent('#stat'), /this device only/);
    await l.press('#tab-dump'); await l.fill('#dump', 'Laptop only'); await l.press('#dumpadd'); await l.waitForTimeout(1300); assert.match(await l.textContent('#stat'), /your account/); p.__off = false; await p.tell(); await p.waitForTimeout(400);
    assert.match(await p.textContent('#dlg'), /changed in two places/); await p.press('#dlg .card:nth-of-type(2) button, #dlg .card button'); await p.waitForTimeout(1500);
    const all = [...a.docs].filter(([k]) => k.startsWith('ideas/')).map(([, v]) => v); assert.equal(all.length, 2); assert.ok(all.some(i => i.items.some(t => t.t === 'Phone only'))); assert.ok(all.some(i => i.items.some(t => t.t === 'Laptop only')));
  },
  async 'no signal: saves on the device, survives a reload, then syncs'() {
    const a = account({ 'ideas/old': V1 }), p = await device(a); p.__off = true; await p.press('#tab-dump'); await p.fill('#dump', 'Offline thought'); await p.press('#dumpadd'); await p.waitForTimeout(1200); assert.match(await p.textContent('#stat'), /this device only/);
    await p.open(); assert.ok((await p.I()).items.some(i => i.t === 'Offline thought')); p.__off = false; await p.open(); await p.waitForTimeout(1500); assert.ok(a.docs.get('ideas/old').items.some(i => i.t === 'Offline thought')); assert.match(await p.textContent('#stat'), /your account/);
  },
  async 'without 3D, the list view builds by the same rules'() {
    const p = await device(account(), PHONE, { no3d: true }); assert.ok(await p.isVisible('#list')); await p.press('#tab-build'); await p.fill('#new', 'Sharing beats buying'); await p.press('#newadd'); await p.press('#to-ground'); const s = (await p.I()).items[0]; assert.equal(s.p, 'slab'); assert.match(await p.textContent('#list'), /Under construction/);
    await p.press('#pdone'); await p.press('#step-room'); await p.fill('#new', 'The shelf'); await p.press('#newadd'); await p.press('#to-' + s.id); const r = (await p.I()).items.find(i => i.p === 'room'); await p.press('#pdone'); await p.press('#step-door'); await p.fill('#new', 'Tell me'); await p.press('#newadd'); await p.press('#to-' + r.id);
    const d = (await p.I()).items.find(i => i.p === 'door'); assert.equal(d.room, r.id); assert.ok(has(await p.R(), d.id, 'door.question'));
  },
  async 'forty parts: labels never overlap, and frames stay quick'() {
    const items = [], add = (p, x, z, t, room = '') => items.push({ id: 'i' + items.length, t, w: 'Yours', s: p, p, x, z, r: 0, n: 'x', room }); add('slab', -4, -3, 'Belief one'); add('slab', -4, 3, 'Belief two');
    for (let k = 0; k < 9; k++) { const x = -3 + (k % 3) * 3, z = -3 + Math.floor(k / 3) * 3; add('room', x, z, 'Room number ' + k); const id = items.at(-1).id; add('post', x - 1, z, 'A support for ' + k, id); add('door', x, z + 2, 'A door for room ' + k + '?', id); add('pane', x + 1, z + 2, 'A window for room ' + k, id); add('cap', x, z, 'Roof line ' + k, id); }
    const p = await device(account({ 'ideas/big': { id: 'big', v: 2, name: 'Big', at: 1, items, model: {}, versions: [] } })); assert.equal((await p.I()).items.length, 47); await p.waitForTimeout(1500);
    const bad = await p.evaluate(() => { const r = [...document.querySelectorAll('#labs div:not([hidden])')].map(e => e.getBoundingClientRect()); let n = 0; r.forEach((a, i) => r.slice(i + 1).forEach(b => { if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) n++; })); return [r.length, n]; }); assert.ok(bad[0] > 1); await p.press('#big'); await p.waitForTimeout(700); assert.ok(await p.locator('#labs div:not([hidden])').count() > 3); await p.press('#big'); assert.equal(bad[1], 0);
    const js = await p.evaluate(() => { const t = performance.now(); for (let k = 0; k < 30; k++) { window.__idea.lot().sync(); } return (performance.now() - t) / 30; }); assert.ok(js < 12, 'redraw setup ' + js + 'ms');
  },
  async 'watch it build, labels, blueprint and center all respond'() {
    const p = await device(account({ 'ideas/old': V1 })); await p.press('#lab'); assert.equal(await p.getAttribute('#lab', 'aria-pressed'), 'false'); await p.waitForTimeout(100); assert.equal(await p.locator('#labs div:not([hidden])').count(), 0); await p.press('#plan'); assert.equal(await p.getAttribute('#plan', 'aria-pressed'), 'true'); await p.press('#cen');
    await p.press('#tab-build'); await p.press('#watch'); await p.press('#wnext'); await p.press('#wback'); await p.press('#whold'); await p.press('#whold'); await p.press('#wnext'); await p.press('#wnext'); assert.match(await p.textContent('#hint'), /3 of 3/); await p.press('#wstop'); assert.ok(await p.isVisible('#nav'));
  }
};
