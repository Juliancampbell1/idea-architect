// Saving. The device first, then the account. Never overwrites a change made somewhere else.
import { upgrade, readable, cleanVersion } from './migrate.js';
import { newId } from './build.js';

const KEY = 'idea-architect-2', copy = v => JSON.parse(JSON.stringify(v));
export function createStore({ onChange, onStatus, onConflict }) {
  let ideas = [], cur = '', base = {}, dirty = {}, conflicts = [], ui = {}, db = null, live = false, heard = false, localOk = true, timers = {}, lt = 0; const busy = new Set(), sent = new Set();
  const write = () => { clearTimeout(lt); lt = 0; try { localStorage.setItem(KEY, JSON.stringify({ v: 2, ideas, cur, base, dirty, conflicts, ui, sent: [...sent] })); localOk = true; } catch { localOk = false; } };
  const soon = () => { if (!lt) lt = setTimeout(write, 150); };
  addEventListener('pagehide', write); document.addEventListener('visibilitychange', () => { if (document.hidden) write(); });
  const status = () => { const waiting = Object.keys(dirty).length || conflicts.length; onStatus(live && !waiting ? 'account' : localOk ? 'device' : 'none'); };
  const clean = I => { const { versions, ...o } = copy(I); return { ...o, vers: versions.map(v => v.vid) }; };

  function load(hot) {
    let s = hot?.ideas ? hot : null; if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch { /* nothing readable on this device */ }
    ideas = (s?.ideas || []).filter(readable).map(upgrade); cur = s?.cur || ''; base = s?.base || {}; dirty = s?.dirty || {}; ui = s?.ui || {}; (s?.sent || []).forEach(x => sent.add(x));
    conflicts = (s?.conflicts || []).filter(c => readable(c.theirs)).map(c => ({ id: c.id, theirs: upgrade(c.theirs) }));
  }
  const get = id => ideas.find(i => i.id === id);
  const put = I => { const k = ideas.findIndex(x => x.id === I.id); if (k < 0) ideas.push(I); else ideas[k] = I; };
  function save(I) { I.at = Date.now(); I.rev = newId(); put(I); dirty[I.id] = 1; soon(); status(); clearTimeout(timers[I.id]); timers[I.id] = setTimeout(() => push(I.id), 900); }

  async function push(id) {
    if (!db || !heard || conflicts.some(c => c.id === id) || !dirty[id]) return; if (busy.has(id)) return;
    busy.add(id); const I = get(id), rev = I.rev, body = clean(I), vs = copy(I.versions); let again = false;
    try {
      const ref = db.doc('ideas/' + id), s = await ref.get(); if (s.metadata?.fromCache) throw 0;
      const there = s.exists ? s.data() : null;
      if (there && (there.rev || 'v1') !== base[id] && there.rev !== rev) { await clash(id, there); return; }
      for (const v of vs) if (!sent.has(v.vid)) { await db.doc('versions/' + v.vid).set({ ...v, idea: id }); sent.add(v.vid); }
      await ref.set(body); base[id] = rev; live = true; if (get(id).rev === rev) delete dirty[id]; else again = true;
    } catch { live = false; clearTimeout(timers[id]); timers[id] = setTimeout(() => push(id), 15000); }
    finally { busy.delete(id); soon(); status(); }
    if (again) push(id);
  }
  // Put an idea from the account back together with its earlier versions.
  async function whole(raw) {
    const I = copy(raw), have = new Map((get(I.id)?.versions || []).map(v => [v.vid, v])); I.versions = [];
    for (const vid of I.vers || []) { let v = have.get(vid); if (!v) { const s = await db.doc('versions/' + vid).get(); if (s.metadata?.fromCache) throw new Error('offline'); if (!s.exists) continue; v = cleanVersion(copy(s.data())); } sent.add(vid); I.versions.push(v); }
    const o = upgrade(I); o.rev = raw.rev || 'v1'; return o;
  }
  async function clash(id, raw) {
    const theirs = await whole(raw), k = conflicts.findIndex(c => c.id === id); if (k < 0) conflicts.push({ id, theirs }); else conflicts[k].theirs = theirs; write(); status(); onConflict();
  }
  async function arrive(docs) {
    for (const d of docs) {
      const raw = d.data(); if (!readable(raw)) continue; const id = raw.id, rev = raw.rev || 'v1', mine = get(id);
      if (busy.has(id) || base[id] === rev && mine) continue; if (mine && mine.rev === rev) { base[id] = rev; delete dirty[id]; continue; }
      try { if (mine && dirty[id]) { await clash(id, raw); continue; } const o = await whole(raw); if (get(id) && dirty[id]) { await clash(id, raw); continue; } put(o); base[id] = rev; onChange(id); } catch { live = false; }
    }
  }
  async function connect(ready) {
    let told = false; const tell = ok => { if (!told) { told = true; ready(ok); } }; const t = setTimeout(() => tell(false), 10000);
    try { db = await window.claude?.use?.('db') || null; } catch { db = null; }
    if (!db) { clearTimeout(t); status(); return tell(false); }
    let q = Promise.resolve();
    db.collection('ideas').onSnapshot(s => { if (s.metadata?.fromCache) return; const docs = s.docs.filter(d => !d.metadata?.hasPendingWrites);
      q = q.then(async () => { await arrive(docs); if (!heard) { heard = live = true; clearTimeout(t); } soon(); status(); tell(true); for (const id of Object.keys(dirty)) push(id); }); },
      () => { live = false; db = null; status(); clearTimeout(t); tell(false); });
  }
  addEventListener('online', () => { for (const id of Object.keys(dirty)) push(id); });
  addEventListener('offline', () => { live = false; status(); });
  // Both copies survive: the one not chosen becomes its own idea.
  function resolve(id, useTheirs) {
    const c = conflicts.find(c => c.id === id), mine = get(id), theirs = c.theirs, keep = useTheirs ? theirs : mine, other = copy(useTheirs ? mine : theirs);
    conflicts = conflicts.filter(x => x !== c); base[id] = theirs.rev; put(keep); save(keep);
    other.id = newId(); other.name = `${other.name || 'Untitled idea'} (other copy)`; other.versions.forEach(v => { v.vid = newId(); }); save(other); write(); return other;
  }
  return { load, save, connect, resolve, write, get, status, list: () => ideas.filter(i => !i.gone), get conflicts() { return conflicts; }, get cur() { return cur; }, set cur(v) { cur = v; soon(); }, setUi(o) { Object.assign(ui, o); soon(); }, getUi: () => ui, dump: () => { write(); return { ideas, cur, base, dirty, conflicts, ui, sent: [...sent] }; } };
}
