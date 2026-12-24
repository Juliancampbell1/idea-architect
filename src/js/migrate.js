// Opening saved work. Version 1 builds come over whole: every thought, place, note and name.
import { PARTS, BESIDE } from './parts.js';
import { newIdea, thought, blankModel } from './build.js';
import { placed, beside, hit } from './geometry.js';
import { settle } from './slots.js';

const str = v => typeof v === 'string' ? v : v == null ? '' : String(v), num = v => Number.isFinite(+v) ? +v : 0;
const part = p => Object.hasOwn(PARTS, p) ? p : '';

export function readable(I) { return !!I && typeof I === 'object' && typeof I.id === 'string' && Array.isArray(I.items); }

function item(i) {
  const b = thought(str(i.t), str(i.w) || 'Yours', part(i.s));
  return { ...b, id: str(i.id) || b.id, p: part(i.p), x: num(i.x), z: num(i.z), r: num(i.r) & 3, n: str(i.n),
    sure: ['yes', 'no'].includes(i.sure) ? i.sure : '', from: str(i.from), room: str(i.room), when: str(i.when), madeUp: i.madeUp === true,
    link: str(i.link), slot: str(i.slot), had: str(i.had), stale: str(i.stale), seq: num(i.seq), d: num(i.d), aside: i.aside === true };
}
export function cleanModel(m) {
  return { ...blankModel(), set: m?.set === true, who: str(m?.who), change: str(m?.change), small: str(m?.small), hands: str(m?.hands),
    rooms: (Array.isArray(m?.rooms) ? m.rooms : []).filter(r => r && str(r.id)).map(r => ({ id: str(r.id), name: str(r.name) })) };
}
export function cleanVersion(v) {
  return { vid: str(v.vid), n: num(v.n) || 1, why: str(v.why), at: num(v.at), until: num(v.until), moved: num(v.moved), next: str(v.next), apart: str(v.apart), model: cleanModel(v.model), items: (v.items || []).filter(Boolean).map(item) };
}
// Accepts a version 1 or version 2 idea and always returns a full version 2 one.
export function upgrade(I) {
  const old = I.v !== 2, o = { ...newIdea(str(I.name)), id: I.id, name: str(I.name), at: num(I.at), items: I.items.filter(i => i && typeof i === 'object').map(item) };
  if (old) {
    o.items.forEach(i => { if (i.p) i.seq = ++o.seq; });
    // Version 1 had no attachments. A part already touching a room joins it; the rest get flagged.
    for (const i of placed(o)) if (BESIDE.includes(i.p)) i.room = placed(o).find(r => r.p === 'room' && beside(i, r))?.id || '';
    return settle(o);
  }
  Object.assign(o, { model: cleanModel(I.model), ver: num(I.ver) || 1, verWhy: str(I.verWhy), verAt: num(I.verAt), moved: num(I.moved), next: str(I.next), apart: str(I.apart), step: num(I.step),
    seq: Math.max(num(I.seq), ...o.items.map(i => i.seq), 0), versions: (I.versions || []).filter(v => v && Array.isArray(v.items)).map(cleanVersion) });
  if (I.rev) o.rev = str(I.rev);
  if (I.vers) o.vers = I.vers.map(str);
  if (I.gone) o.gone = true;
  return settle(o);
}
export { hit };
