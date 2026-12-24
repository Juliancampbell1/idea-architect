# Idea architect

A 3D lot where one idea is built like one house. You picture the finished house first, then build into it until it passes inspection and becomes a one-page plan.

- `v1/` is version 1, kept as it was, with a made-up sample idea in place of saved thoughts.
- `src/` is version 2: plain modules, no build step.
  - `js/rules.js` holds every rule. `js/build.js` holds every move. `js/model.js` holds the model and its versions.
  - `js/words.js` holds names that may change. **To rename Duck mode, change `TALK_NAME` there.**
- `tests/` checks the rules and moves. `e2e/` drives the real app in a phone-size and laptop-size browser.

```
npm test        # rules and moves
npm run e2e     # the app itself (needs Playwright with Chromium)
npm run serve   # try it at http://localhost:4173/src/
```

This repo is public. Real ideas never go in it: they are saved only to the owner's account.
