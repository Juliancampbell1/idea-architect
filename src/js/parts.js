// What each part is: its name, meaning, example, size on the lot and the questions it asks.
// s = [width, depth, height] in lot squares.
export const PARTS = {
  slab: { n: 'Foundation', many: 'Foundations', c: '#c9b79c', s: [9, 6, .4], h: 'Lay the foundation',
    q: 'What do you believe that everything else rests on?', mean: 'A belief everything rests on.', eg: 'Neighbors want to help each other.',
    why: 'Why do you believe it?' },
  room: { n: 'Room', many: 'Rooms', c: '#ff7a5c', s: [2, 2, 1.2], h: 'Lay out the rooms',
    q: 'What are the main parts of this idea?', mean: 'A main part of the idea.', eg: 'The tool shelf.',
    why: 'Why is this a main part?' },
  post: { n: 'Support', many: 'Supports', c: '#8d9bc4', s: [1, 1, 1.2], h: 'Add supports',
    q: 'What reason holds this room up?', mean: 'A reason the room holds up.', eg: 'Most drills get used once a year.',
    why: 'How does it hold that room up?' },
  door: { n: 'Door', many: 'Doors', c: '#ffc928', s: [1, 1, 1.2], h: 'Hang the doors',
    q: 'What question lets someone else in?', mean: 'A question that lets someone in.', eg: 'What tool did you last buy for one job?',
    why: 'Why does this question let them in?' },
  pane: { n: 'Window', many: 'Windows', c: '#62cdf2', s: [1, 1, 1.2], h: 'Put in windows',
    q: 'What story or example lets people see inside?', mean: 'A story or example.', eg: 'Sam borrowed a saw and stayed for dinner.',
    why: 'What does it let people see?' },
  cap: { n: 'Room roof', many: 'Room roofs', c: '#f08a3c', s: [2, 2, .7], h: 'Roof each room',
    q: 'How would you say this room in one line?', mean: 'The room in one line.', eg: 'Borrow it, don’t buy it.',
    why: 'Why is this the line?' },
  roof: { n: 'Main roof', many: 'Main roofs', c: '#d6331f', s: [4, 3, 1.1], h: 'Raise the main roof',
    q: 'How would you say the whole idea in one line?', mean: 'The whole idea in one line.', eg: 'One street, one shared toolbox.',
    why: 'Why is this the line?' },
  who: { n: 'Person', many: 'People', c: '#b05fd0', s: [1, 1, 1.2], h: 'Invite people',
    q: 'Who is this for, or who helps?', mean: 'Who it’s for or who helps.', eg: 'Sam, who just moved in.',
    why: 'What is their role?' },
  tree: { n: 'Tree', many: 'Trees', c: '#3fae5a', s: [1, 1, 1.5], h: 'Plant what can wait',
    q: 'What can wait until later?', mean: 'Something that can wait.', eg: 'A repair class.',
    why: 'Come back when…' }
};
export const KINDS = Object.keys(PARTS);
export const ON_ROOM = ['post', 'door', 'pane', 'cap'];   // parts that belong to one room
export const BESIDE = ['post', 'door', 'pane'];           // the ones that stand next to it
export const LOT = 14;                                     // the lot runs from -LOT to LOT
export const MAX_ROOMS = 12;                               // the most rooms one model can outline
