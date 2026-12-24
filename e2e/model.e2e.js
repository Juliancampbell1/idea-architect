// Stage 3: the model, talking it out, versions, parts that no longer fit, sketches and inner houses.
import assert from 'node:assert/strict';
import { device, account, PHONE, LAPTOP } from './kit.js';
import { house } from '../tests/helpers.js';
export const twoRooms = () => { const h = house(); h.idea.id = 'tools'; h.idea.at = 1; return JSON.parse(JSON.stringify(h.idea)); };
const cloud = I => { const { versions, ...o } = I; return { ...o, vers: [] }; }, stale = R => R.flags.filter(f => f.code === 'fit.stale').map(f => f.t).sort();
export const fillModel = async (p, rooms = ['The shelf']) => { await p.press('#tab-model'); for (const [k, v] of [['who', 'New neighbors'], ['change', 'They borrow first'], ['small', 'One shelf'], ['hands', 'A list on a door']]) await p.fill('#m-' + k, v); for (let k = 0; k < rooms.length; k++) { if (k) await p.press('#maddroom'); await p.fill('#mroom' + k, rooms[k]); } await p.press('#msave'); };

export default {
  async 'the five questions draw an outline, and building fills it in'() {
    const p = await device(account()); await fillModel(p, ['The shelf', 'The porch', 'The shed']); let R = await p.R(); assert.deepEqual(R.count, { solid: 0, total: 18 }); assert.equal(await p.getAttribute('#tab-build', 'aria-current'), 'step');
    await p.fill('#new', 'Sharing beats buying'); await p.press('#newadd'); await p.press('#auto'); await p.press('#sure-yes'); await p.fill('#why', 'It saves money'); assert.equal((await p.R()).count.solid, 1); await p.press('#pdone');
    await p.press('#step-room'); await p.by('The porch', '.chips'); await p.press('#auto'); const I = await p.I(), r = I.items.find(i => i.p === 'room'); assert.equal(r.slot, I.model.rooms[1].id); assert.match(await p.textContent('#pill'), /of 18 parts solid/);
  },
  async 'tapping a faint room outline builds that room'() {
    const p = await device(account()); await fillModel(p, ['The shelf', 'The porch']); await p.fill('#new', 'Belief'); await p.press('#newadd'); await p.press('#auto'); await p.press('#pdone'); await p.press('#step-room'); await p.fill('#new', 'Where people sit'); await p.press('#newadd'); await p.waitForTimeout(900);
    const o = await p.evaluate(() => { const l = window.__idea.idea(), s = l.items.find(i => i.p === 'slab'); return [s.x + 5, .5, s.z + 1]; }); await p.lot(...o); const I = await p.I(), r = I.items.find(i => i.p === 'room'); assert.equal(r.slot, I.model.rooms[1].id);
  },
  async 'talking it out fills the model one question at a time'() {
    for (const shape of [PHONE, LAPTOP]) {
      const p = await device(account(), shape); await p.press('#tab-model'); await p.press('#toduck'); await p.press('#ducknudge'); assert.match(await p.textContent('#rpanel'), /last person who needed it/);
      await p.fill('#duck', 'Point guards'); assert.match(await p.textContent('#duckso'), /Point guards/); await p.press('#ducknext'); await p.fill('#duck', 'They read the screen'); await p.press('#ducknext'); await p.press('#duckskip'); await p.fill('#duck', 'The setup'); await p.press('#ducknext'); await p.fill('#duck', 'The cut'); await p.press('#ducknext'); await p.press('#duckall'); await p.press('#duckback'); await p.press('#duckskip');
      await p.press('#undo'); await p.press('#undo'); await p.press('#duckskip').catch(() => {}); if (await p.locator('#duck').count()) { await p.fill('#duck', 'A play card'); await p.press('#ducknext'); }
      assert.equal(await p.inputValue('#m-who'), 'Point guards'); await p.press('#msave'); const m = (await p.I()).model; assert.equal(m.set, true); assert.equal(m.who, 'Point guards'); assert.equal(m.small, ''); assert.ok(m.rooms.length >= 1);
    }
  },
  async 'changing the model makes version 2, flags the right parts, and undo restores version 1'() {
    for (const shape of [PHONE, LAPTOP]) {
      const I0 = twoRooms(), p = await device(account({ 'ideas/tools': cloud(I0) }), shape); assert.equal((await p.R()).flags.length, 0); await p.press('#tab-model'); await p.fill('#m-who', 'Renters'); await p.press('#msave'); assert.equal((await p.I()).ver, 1, 'needs a reason first');
      await p.fill('#mwhy', 'Renters need it more'); await p.press('#msave'); let I = await p.I(); assert.equal(I.ver, 2); assert.equal(I.verWhy, 'Renters need it more'); assert.deepEqual(stale(await p.R()), ['Sam']);
      await p.press('#fl-' + I.items.find(i => i.p === 'who').id); await p.press('#fkeep'); assert.equal((await p.R()).flags.length, 0); await p.press('#undo'); await p.press('#undo'); I = await p.I(); assert.equal(I.ver, 1); assert.equal(I.versions.length, 0); assert.equal(I.model.who, 'New neighbors');
    }
  },
  async 'a removed room can be kept, moved or returned'() {
    const I0 = twoRooms(), p = await device(account({ 'ideas/tools': cloud(I0) })), room = I0.items.find(i => i.p === 'room').id, cut = async () => { await p.press('#tab-model'); await p.fill('#mroom0', 'The attic'); await p.press('#maddroom'); await p.fill('#mroom1', 'The porch'); await p.press('#mrx0'); await p.fill('#mwhy', 'New plan'); await p.press('#msave'); };
    await cut(); assert.equal(stale(await p.R()).length, 5); await p.press('#fl-' + room); await p.press('#fmove'); await p.press('#auto'); let I = await p.I(); assert.equal(I.items.find(i => i.id === room).stale, ''); assert.equal(I.items.find(i => i.p === 'door').room, room); await p.press('#undo');
    await p.press('#tab-inspect'); await p.press('#fl-' + room); await p.press('#ftray'); I = await p.I(); assert.ok(I.items.filter(i => !i.p).length === 5); await p.press('#undo'); await p.press('#tab-inspect'); await p.press('#fl-' + room); await p.press('#fkeep'); assert.equal(stale(await p.R()).length, 0); assert.equal((await p.I()).model.rooms.length, 2);
  },
  async 'the version slider shows version 1, and restoring makes version 3'() {
    for (const shape of [PHONE, LAPTOP]) {
      const a = account({ 'ideas/tools': cloud(twoRooms()) }), p = await device(a, shape); await p.press('#tab-model'); await p.fill('#m-small', 'Two shelves'); await p.fill('#mwhy', 'One was too few'); await p.press('#msave'); await p.press('#tab-model'); await p.locator('#vslide').fill('0'); assert.match(await p.textContent('#rpanel h1'), /Version 1/); assert.match(await p.textContent('#rpanel'), /One shelf/); assert.match(await p.textContent('#pill'), /Version 1/);
      await p.fill('#rwhy', 'One is enough'); await p.press('#vrestore'); const I = await p.I(); assert.equal(I.ver, 3); assert.equal(I.model.small, 'One shelf'); assert.equal(I.versions.length, 2); await p.waitForTimeout(1500);
      const q = await device(a, LAPTOP); const J = await q.I(); assert.equal(J.versions.length, 2, 'versions sync'); assert.deepEqual(J.versions[0].items.map(i => i.t), I.versions[0].items.map(i => i.t));
    }
  },
  async 'an extra door asks: add it, or plant it'() {
    const I0 = twoRooms(), p = await device(account({ 'ideas/tools': cloud(I0) })); await p.press('#tab-build'); await p.press('#step-door'); await p.fill('#new', 'Who else?'); await p.press('#newadd'); await p.press('#auto'); await p.press('#fadd'); assert.equal((await p.R()).count.total, 9); await p.press('#undo'); await p.press('#ftree'); assert.equal((await p.I()).items.find(i => i.t === 'Who else?').p, 'tree');
  },
  async 'a quick sketch is done in one form'() {
    for (const shape of [PHONE, LAPTOP]) { const p = await device(account(), shape); await p.press('#mbtn'); await p.by('Quick sketch', '#dlg'); await p.fill('#qname', 'Pick and roll'); await p.fill('#qbelief', 'Spacing wins'); await p.fill('#qrooms', 'Screen\nRoll'); await p.fill('#qline', 'Two players, one read'); await p.press('#qgo'); assert.match(await p.textContent('#pill'), /Sketch done/); assert.match(await p.textContent('#rpanel'), /Your sketch is done/); assert.equal((await p.R()).ready, false); assert.equal((await p.I()).name, 'Pick and roll'); }
  },
  async 'a room can hold its own house, and you can go in and out'() {
    const I0 = twoRooms(), p = await device(account({ 'ideas/tools': cloud(I0) })), room = I0.items.find(i => i.p === 'room').id, open = async () => { await p.press('#tab-build'); await p.evaluate(id => 0, room); await p.press('#mbtn'); await p.by('Show as a list', '#dlg'); await p.press('#li-' + room); };
    await open(); await p.press('#givehouse'); const J = await p.I(); assert.notEqual(J.id, 'tools'); assert.equal(J.name, 'The tool shelf'); assert.ok(await p.isVisible('#out')); await p.press('#out'); assert.equal((await p.I()).id, 'tools'); assert.match(await p.textContent('#rpanel'), /of 3 parts solid/); assert.equal((await p.R()).flags.length, 0, 'an unfinished inner house doesn’t block the outer one');
    await p.press('#inside'); assert.equal((await p.I()).id, J.id); await p.press('#out'); await p.press('#unlink'); assert.equal((await p.I()).items.find(i => i.id === room).link, ''); await p.press('#undo'); assert.equal((await p.I()).items.find(i => i.id === room).link, J.id);
  },
  async 'an unsaved model survives a reload'() { const p = await device(account()); await p.press('#tab-model'); await p.fill('#m-who', 'Half typed'); await p.waitForTimeout(400); await p.open(); await p.press('#tab-model'); assert.equal(await p.inputValue('#m-who'), 'Half typed'); await p.press('#mdiscard'); assert.equal(await p.inputValue('#m-who'), ''); await p.press('#undo'); assert.equal(await p.inputValue('#m-who'), 'Half typed'); }
};
