import { newIdea, thought, putAt, placeAt } from '../src/js/build.js';
import { inspect } from '../src/js/rules.js';
export const add = (idea, t, extra = {}) => { const i = Object.assign(thought(t), extra); idea.items.push(i); return i; };
export const codes = (idea, i) => inspect(idea).flags.filter(f => f.id === i.id).map(f => f.code);
export const put = (idea, p, t, key, extra = {}) => { const i = add(idea, t, extra); putAt(idea, i.id, p, key); return i; };
export const at = (idea, p, t, x, z, extra = {}) => { const i = add(idea, t, extra); placeAt(idea, i.id, p, x, z); return i; };
const S = { n: 'Because it is true for us.' };
export const slab = (idea, t = 'Neighbors want to help each other') => put(idea, 'slab', t, 'ground', { ...S, sure: 'yes' });
export const room = (idea, on, t = 'The tool shelf') => { const r = put(idea, 'room', t, on.id, { ...S }); r.from = on.id; return r; };
export function furnish(idea, r) {
  return { post: put(idea, 'post', 'Most drills get used once a year', r.id, { ...S }), door: put(idea, 'door', 'What did you last buy for one job?', r.id, { ...S }),
    pane: put(idea, 'pane', 'Sam borrowed a saw', r.id, { ...S, when: 'Last June' }), cap: put(idea, 'cap', 'Borrow it, don’t buy it', r.id, { ...S }) };
}
// A finished one-room house, with a matching model.
export function house() {
  const idea = newIdea('Tool library'), s = slab(idea);
  idea.model = { set: true, who: 'New neighbors', change: 'They borrow first', small: 'One shelf', rooms: [{ id: 'm1', name: 'The tool shelf' }], hands: 'A list on a door' };
  const r = room(idea, s), f = furnish(idea, r);
  const roof = put(idea, 'roof', 'One street, one toolbox', 'house', { ...S }), who = put(idea, 'who', 'Sam', 'yard', { n: 'Borrows first' });
  idea.next = 'Ask three neighbors';
  return { idea, s, r, ...f, roof, who };
}
