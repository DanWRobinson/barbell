# Barbell

A personal gym coach for the iPhone Home Screen. It plans three rotating full-body sessions, shows how to do each exercise, decides when weights go up, and turns training into a game. It works without signal and keeps all data on the phone.

Stage 1, the version here, covers setup, workouts, demo clips, rest timer, backup and the game. Food, photos, Claude and Fitbit come later.

## Working on it

There is nothing to install or build. Serve the folder with any static server, such as `npx http-server`.

- `npm test` checks the rules for plans, weights, XP, streaks and saving.
- `npm run e2e` runs the whole app in a phone-sized browser. It needs Playwright with Chromium.

Pushing to `main` runs the tests, then publishes to GitHub Pages.

If you add a file the app needs, add it to the list in `sw.js`. If you change a clip, raise the media number there too.

## Credits

- Demo clips: see `media/CREDITS.md` (CC BY-SA 4.0).
- Archivo font: The Archivo Project Authors, SIL Open Font License, `fonts/OFL.txt`.
