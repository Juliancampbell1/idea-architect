// Stage 4: from an empty lot to a finished one-page plan, on each screen size.
import assert from 'node:assert/strict';
import { device, account, PHONE, LAPTOP } from './kit.js';
import { fillModel, twoRooms } from './model.e2e.js';
async function whole(shape, opts) {
  const p = await device(account(), shape, opts), put = async (kind, t, why, more) => { await p.press('#tab-build'); await p.press('#step-' + kind); await p.fill('#new', t); await p.press('#newadd'); await p.press(opts ? '.chips button' : '#auto'); await more?.(); await p.fill('#why', why); await p.press('#pdone'); };
  await p.fill('#name', 'Pick and roll'); await p.press('#tab-dump'); await p.fill('#dump', 'Spacing wins'); await p.press('#dumpadd'); await fillModel(p, ['The screen']);
  await p.press('#step-slab'); await p.press('.tray button'); await p.press(opts ? '#to-ground' : '#auto'); await p.press('#sure-yes'); await p.fill('#why', 'Every open shot started there'); await p.press('#pdone');
  await p.press('#step-room'); await p.by('The screen', '.chips'); await p.press(opts ? '.chips button' : '#auto'); const s = (await p.I()).items.find(i => i.p === 'slab').id; await p.press('#from-' + s); await p.fill('#why', 'It frees the guard'); await p.press('#pdone');
  await put('post', 'Defenders have to choose', 'A choice opens a gap'); await put('door', 'Where does your eye go first?', 'It starts them reading'); await put('pane', 'Friday’s last play', 'It shows the read', () => p.fill('#when', 'Friday, home game')); await put('cap', 'Make them choose', 'It’s the point of the screen'); await put('roof', 'Two players, one read', 'It’s what I’d shout'); await put('who', 'Point guards', 'It’s for them');
  let R = await p.R(); assert.deepEqual([R.flags, R.missing, R.blanks], [[], [], []]); assert.equal(R.ready, false); await p.press('#tab-plan'); assert.match(await p.textContent('#rpanel'), /This is a draft/); await p.fill('#next', 'Walk it through Monday'); await p.press('#movein'); return p;
}
export default {
  async 'phone only: empty idea to a one-page plan'() {
    const p = await whole(PHONE), t = await p.textContent('.page'); for (const x of ['Pick and roll', 'Spacing wins', 'Friday, home game', 'Walk it through Monday', 'Version 1']) assert.ok(t.includes(x), x); assert.match(await p.textContent('#pill'), /Moved in · 8 of 8/);
    await p.press('#tab-inspect'); assert.match(await p.textContent('#rpanel'), /passed inspection/); await p.press('#undo'); assert.equal((await p.I()).moved, 0);
  },
  async 'laptop: empty idea to a one-page plan'() { const p = await whole(LAPTOP); assert.match(await p.textContent('.page'), /Two players, one read/); },
  async 'list view: empty idea to a one-page plan'() { const p = await whole(PHONE, { no3d: true }); assert.match(await p.textContent('.page'), /Two players, one read/); },
  async 'finished house is locked, then renovated into version 2 with version 1’s plan kept'() {
    for (const shape of [PHONE, LAPTOP]) {
      const { versions, ...I0 } = twoRooms(); I0.moved = 5; const p = await device(account({ 'ideas/tools': { ...I0, vers: [] } }), shape); await p.press('#tab-build'); assert.equal(await p.locator('#new').count(), 0); await p.press('#tab-plan'); await p.press('#prenovate'); await p.press('#maddroom'); await p.fill('#mroom1', 'The new wing'); await p.fill('#mwhy', 'It outgrew one room'); await p.press('#msave'); const I = await p.I(); assert.equal(I.ver, 2); assert.equal(I.moved, 0); assert.equal((await p.R()).count.total, 13);
      await p.press('#tab-model'); await p.locator('#vslide').fill('0'); await p.press('#vplan'); assert.match(await p.textContent('#dlg'), /One street, one toolbox/); assert.ok(!/Draft/.test(await p.textContent('#dlg'))); await p.press('#dclose'); await p.press('#vnow'); assert.equal(await p.inputValue('#mroom1'), 'The new wing');
    }
  },
  async 'a draft can be copied, marked with what’s missing'() { const p = await device(account(), LAPTOP); await p.context().grantPermissions(['clipboard-read', 'clipboard-write']); await p.press('#tab-plan'); await p.press('#pcopy'); await p.waitForTimeout(200); assert.match(await p.textContent('#pcopy'), /Copied/); assert.match(await p.evaluate(() => navigator.clipboard.readText()), /DRAFT[\s\S]*Still missing/); await p.press('#seeleft'); assert.equal(await p.getAttribute('#tab-inspect', 'aria-current'), 'step'); }
};
