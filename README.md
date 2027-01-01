# Barbell

A personal gym coach for the iPhone Home Screen. It plans three rotating full-body sessions, shows how to do each exercise, decides when weights go up, and turns training into a game. It also logs food, weight, progress photos, steps and runs. It works without signal and keeps all data on the phone. The only thing it sends is a barcode number, to Open Food Facts, when you scan or type one.

Stages 1 and 2 are here: setup, workouts, demo clips, rest timer, backup, the game, food, weight, photos, steps and runs. Claude and Fitbit sync come later.

## Working on it

There is nothing to install or build. Serve the folder with any static server, such as `npx http-server`.

- `npm test` checks the rules for plans, weights, XP, streaks, food, steps, runs and saving.
- `npm run e2e` runs the whole app in a phone-sized browser. It needs Playwright with Chromium. `ONLY=photos npm run e2e` runs just the matching checks.

Pushing to `main` runs the tests, then publishes to GitHub Pages.

If you add a file the app needs, add it to the list in `sw.js`, and add any new top-level folder to the `cp` line in `.github/workflows/pages.yml`. If you change a clip, raise the media number there too.

Foods you can type are listed in `tools/foods.txt`. After changing it, run `node tools/build-foods.mjs foods.psv`, where `foods.psv` is made from the spreadsheet named in that script.

## Credits

- Demo clips: see `media/CREDITS.md` (CC BY-SA 4.0).
- Archivo font: The Archivo Project Authors, SIL Open Font License, `fonts/OFL.txt`.
- Food values: [Composition of Foods Integrated Dataset 2021](https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid). Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Foods marked with `=` in `tools/foods.txt` use typical label values instead. Portion sizes are estimates.
- Barcode data: [Open Food Facts](https://world.openfoodfacts.org), [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/).
- Barcode reader: zxing-wasm and zxing-cpp, see `vendor/README.md`.
