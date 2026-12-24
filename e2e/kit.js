// Opens the real app in a real browser, with a stand-in for the account's storage that several "devices" can share.
import { createRequire } from 'node:module'; import { serve } from './serve.js';
const { chromium } = createRequire(import.meta.url)('playwright');
export const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }, LAPTOP = { viewport: { width: 1100, height: 680 } };
let server, browser, errors = [];
export let PORT = 0;
export async function up() { server = await serve(0); PORT = server.address().port; browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); }
export async function down() { await browser.close(); server.close(); }
export async function clear() { for (const c of browser.contexts()) await c.close(); }
export const pageErrors = () => errors;
export const account = (docs = {}) => ({ docs: new Map(Object.entries(docs)), pages: new Set(), down: false });
export async function device(acct, shape = PHONE, { no3d = false, tour = false } = {}) {
  const ctx = await browser.newContext(shape), p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !(no3d && /WebGL/.test(m.text())) && !/ERR_FAILED|Failed to load/.test(m.text())) errors.push(m.text()); });
  await ctx.route(/fonts\.g/, r => r.abort());
  const tell = async () => { for (const q of acct.pages) await q.evaluate(d => window.__cloud?.(d), [...acct.docs]).catch(() => {}); };
  if (!tour) await ctx.addInitScript(() => { try { localStorage.setItem('idea-architect-toured', '1'); } catch { /* blocked */ } });
  if (acct) {
    acct.pages.add(p); await ctx.exposeFunction('__get', k => { if (acct.down || p.__off) throw new Error('unavailable'); return acct.docs.get(k) || null; });
    await ctx.exposeFunction('__set', async (k, v) => { if (acct.down || p.__off) throw new Error('unavailable'); acct.docs.set(k, v); for (const q of acct.pages) if (!q.__off) q.evaluate(d => window.__cloud?.(d), [...acct.docs]).catch(() => {}); });
    await ctx.addInitScript(() => {
      const snap = (id, v) => ({ id, exists: !!v, data: () => v ? structuredClone(v) : undefined, metadata: { fromCache: false, hasPendingWrites: false } }), subs = [];
      window.__cloud = list => subs.forEach(([col, f]) => f({ docs: list.filter(([k]) => k.startsWith(col + '/')).map(([k, v]) => snap(k.split('/')[1], v)), metadata: { fromCache: false } }));
      const db = { doc: path => ({ get: async () => snap(path.split('/')[1], await window.__get(path)), set: v => window.__set(path, v) }), collection: c => ({ onSnapshot: f => { subs.push([c, f]); window.__first?.(); return () => {}; } }) };
      window.claude = { use: async n => n === 'db' ? db : null };
    });
  }
  if (no3d) await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  p.open = async () => { await p.goto(`http://localhost:${PORT}/src/`); await p.waitForFunction(() => window.__idea, null, { timeout: 15000 }); if (acct && !acct.down && !p.__off) { await p.waitForTimeout(80); await p.evaluate(d => window.__cloud(d), [...acct.docs]); } await p.waitForFunction(() => window.__idea.S.opened, null, { timeout: 15000 }); await p.waitForTimeout(300); };
  p.tell = tell; p.press = async sel => { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await (shape.hasTouch ? l.tap() : l.click()); await p.waitForTimeout(40); };
  p.by = (name, scope = '') => p.press(`${scope} button:has-text("${name}")`);
  p.lot = async (x, y, z) => { const q = await p.evaluate(a => window.__idea.lot().project(...a), [x, y, z]); await (shape.hasTouch ? p.touchscreen.tap(q.x, q.y) : p.mouse.click(q.x, q.y)); await p.waitForTimeout(60); };
  p.I = () => p.evaluate(() => JSON.parse(JSON.stringify(window.__idea.idea()))); p.R = () => p.evaluate(() => { const r = window.__idea.report(); return { flags: r.flags, missing: r.missing, blanks: r.blanks, count: r.count, ready: r.ready, structure: r.structure }; });
  await p.open(); return p;
}
