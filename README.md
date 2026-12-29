# Shanghai place finder

Shanghai places and roads in Chinese characters and pinyin, for pasting into Chinese map and taxi apps. Type a place or a street address in English, Portuguese or pinyin. Works offline after the first visit.

App: https://caberlimgabriel-blip.github.io/shanghai-place-finder/

**Install on iPhone:** open the link in Safari, tap Share, then Add to Home Screen. Open it once from the new icon while you have internet and wait for "Saved on this phone".

## Development

Static files with no build step. Serve the folder over HTTP (`python3 -m http.server`). Change `V` in `sw.js` with every release, otherwise installed copies keep the old files.

## Data and licences

- `data.js` is derived from OpenStreetMap, © OpenStreetMap contributors, and Overture Maps (release 2026-12-16). It is available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
- `pinyin.js` is [pinyin-pro](https://www.npmjs.com/package/pinyin-pro), MIT (see `pinyin-LICENSE.txt`).
- Names can be wrong or out of date. Entries found in one source or none carry a warning in the app.
