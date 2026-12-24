// npm run e2e [part of a test name]. Tests are independent, so a few run at once, each with its own browser.
import fs from 'node:fs'; import os from 'node:os'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { up, down, clear, pageErrors } from './kit.js';
const files = fs.readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.e2e.js')).sort(), all = [];
for (const f of files) for (const [name, t] of Object.entries((await import('./' + f)).default)) all.push([name, t]);
const [mode, arg] = process.argv[2] === '--one' ? ['one', process.argv[3]] : ['all', process.argv[2] || ''];
if (mode === 'one') {
  await up(); let bad = 0;
  for (const [name, t] of all.filter((_, k) => arg.split(',').includes(String(k)))) {
    const k = pageErrors().length, t0 = Date.now();
    try { await t(); if (pageErrors().length > k) throw new Error('page error: ' + pageErrors().slice(k).join('; ')); console.log(`ok   ${name} ${Math.round((Date.now() - t0) / 1000)}s`); }
    catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + String(e.stack || e).split('\n').slice(0, 5).join('\n     ').slice(0, 700)); }
    await clear();
  }
  await down(); process.exit(bad ? 1 : 0);
}
try { await up(); const { device, account } = await import('./kit.js'); await device(account()); if (pageErrors().length) throw new Error(pageErrors().join('; ')); await down(); } catch (e) { console.log('The app doesn’t open: ' + pageErrors().join('; ') + ' ' + e.message.slice(0, 200)); process.exit(1); }
const todo = all.map(([name], k) => [name, k]).filter(([name]) => name.includes(arg)), total = todo.length; let bad = 0;
const next = async () => { for (let j; (j = todo.shift());) await new Promise(ok => spawn(process.execPath, [fileURLToPath(import.meta.url), '--one', String(j[1])], { stdio: 'inherit' }).on('exit', c => { if (c) bad++; ok(); })); };
await Promise.all(Array.from({ length: Math.max(1, Math.min(4, os.cpus().length)) }, next)); console.log(`${total - bad} of ${total} passed`); process.exit(bad ? 1 : 0);
