// Small helpers for drawing the screens.
import { PARTS } from './parts.js';
export const $ = id => document.getElementById(id);
export const el = (n, p = {}, ...kids) => { const e = Object.assign(document.createElement(n), p); e.append(...kids.flat().filter(k => k != null && k !== false)); return e; };
export const btn = (t, onclick, className = '', id = '') => el('button', { type: 'button', textContent: t, onclick, className, id });
export const tint = (e, p) => { e.style.setProperty('--c', PARTS[p].c); return e; };
const IC = { slab: 'M2 13L12 8L22 13L12 18ZM2 13V16L12 21L22 16V13', room: 'M3 8L12 4L21 8V17L12 21L3 17ZM3 8L12 12L21 8M12 12V21', post: 'M6 3H18V6H6ZM9 6H15V18H9ZM6 18H18V21H6Z', door: 'M5 21V3H17V21ZM2 21H22M13.500 12V13', pane: 'M4 4H20V20H4ZM12 4V20M4 12H20', cap: 'M4 13L12 6L20 13ZM7 13V20H17V13', roof: 'M1 15L12 4L23 15ZM4 15H20V20H4Z', who: 'M12 3A4 4 0 1 1 12 11A4 4 0 1 1 12 3ZM4 21Q4 13 12 13T20 21Z', tree: 'M12 21V14M12 3Q19 4 18 10Q17 15 12 15T6 10Q5 4 12 3Z' };
export const icon = p => { const N = 'http://www.w3.org/2000/svg', v = document.createElementNS(N, 'svg'), q = document.createElementNS(N, 'path'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('class', 'ic'); v.setAttribute('aria-hidden', 'true'); q.setAttribute('d', IC[p]); v.append(q); return tint(v, p); };
export const field = (label, id, tag, props) => [el('label', { htmlFor: id, textContent: label }), el(tag, { id, autocomplete: 'off', ...props })];
export const day = t => t ? new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
export const quote = t => `“${t || 'Blank thought'}”`;
let back = null;
export function dialog(title, body, { closable = true, onClose } = {}) {
  const D = $('dlg'); if (D.hidden) back = document.activeElement; const shut = () => { closeDialog(); onClose?.(); };
  D.replaceChildren(el('div', {}, el('div', { className: 'r n' }, el('h1', { className: 'f', id: 'dh', textContent: title }), closable && btn('Close', shut, '', 'dclose')), ...body)); D.hidden = false;
  D.firstChild.setAttribute('role', 'dialog'); D.firstChild.setAttribute('aria-modal', 'true'); D.firstChild.setAttribute('aria-labelledby', 'dh');
  D.onclick = e => { if (closable && e.target === D) shut(); }; D.onkeydown = e => { if (e.key === 'Escape' && closable) shut(); if (e.key === 'Tab') { const f = [...D.querySelectorAll('button,input,textarea,select')].filter(x => !x.disabled), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } };
  (D.querySelector('button,input,textarea') || D).focus();
}
export const closeDialog = () => { $('dlg').hidden = true; $('dlg').replaceChildren(); if (back?.isConnected) back.focus(); };
export const dialogOpen = () => !$('dlg').hidden;
export async function copyText(b, text) { const was = b.textContent; let m = 'Copied'; try { await navigator.clipboard.writeText(text); } catch { m = 'Copy didn’t work here'; } b.textContent = m; setTimeout(() => { b.textContent = was; }, 1800); }
