// Names and wording that may change. Rename a feature here and it changes everywhere.
export const TALK_NAME = 'Duck mode';          // working name: change only this line to rename it
export const MODEL_NAME = 'Phantasia model';
export const APP_NAME = 'Idea architect';

// The five questions behind the model. `ask` and `nudge` are the wording used in talk-it-out mode.
export const QUESTIONS = [
  { k: 'who', short: 'Who it’s for', q: 'Who is this for?', eg: 'New parents who are up at 3am',
    ask: 'Who do you picture using this? A name or a kind of person is fine.',
    nudge: 'Think of the last person who needed it. Who were they?' },
  { k: 'change', short: 'What changes', q: 'What changes for them?', eg: 'They stop feeling like the only one awake',
    ask: 'What is different for them afterward?',
    nudge: 'Finish this: before it they felt or did one thing, and now they…' },
  { k: 'small', short: 'Smallest version', q: 'What is the smallest version someone could use?', eg: 'One page with five short notes on it',
    ask: 'If you only had this weekend, what would you make so one person could use it?',
    nudge: 'Take your answer and cut it in half. What is left?' },
  { k: 'rooms', short: 'Main rooms', q: 'What are the main rooms? Names are enough.', eg: 'The notes',
    ask: 'Walk me through it. What is the first main part?',
    nudge: 'What would someone see or do first?' },
  { k: 'hands', short: 'In your hands', q: 'What will you have in your hands when it’s done?', eg: 'A printed card I can give away',
    ask: 'When it’s done, what are you holding or opening?',
    nudge: 'Could you take a photo of it? What is in the photo?' }];
