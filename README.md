# Shanghai place finder

Shanghai places and roads in Chinese characters and pinyin, for pasting into Chinese map and taxi apps. Type a place or a street address in English, Portuguese or pinyin. Works offline after the first visit.

The **Top places** tab lists 155 places to visit in 13 themes, each with a short description and the nearest metro station. Places can be saved or ticked as visited; that is stored only on the phone.

Each of those places shows its entry price and whether to book, checked on 29 December 2026. Anything not confirmed in a source is marked in the app.

The **Cycling** tab lists 14 road bike rides, separate from the sightseeing list, with distances, a difficulty level and an offline map. Solid lines follow the roads named for the route; dashed lines are approximate. None is a recorded GPS track.

App: https://caberlimgabriel-blip.github.io/shanghai-place-finder/

**Install on iPhone:** open the link in Safari, tap Share, then Add to Home Screen. Open it once from the new icon while you have internet and wait for "Saved on this phone".

## Development

Static files with no build step. Serve the folder over HTTP (`python3 -m http.server`). Change `V` in `sw.js` with every release, otherwise installed copies keep the old files. An installed copy downloads the update when it is opened with internet and shows it the next time it is opened.

- `top.js`: the Top places guide. Each entry must match the characters of a place in `data.js`.
- `app.js`: search, address parser and interface. `style.css`: all styling, light and dark.
- `entry.js`: entry price and booking, keyed by Chinese name. A top place without an entry is public, free and needs no booking. Update `CHECKED` when the prices are reviewed.
- `rides.js`: road cycling. The difficulty rule is in the comment at the top of the file.
- `maps.js`: the ride maps as SVG paths, generated from Overture Maps roads, water and forest.
- The Amap button uses `iosamap://` and `androidamap://`, so it opens the installed app. Computers get the Amap website.
- Metro distances are straight lines, computed from map coordinates.

## Data and licences

- `data.js`, `maps.js` and the metro distances in `top.js` are derived from OpenStreetMap, © OpenStreetMap contributors, and Overture Maps (release 2026-12-16). They are available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
- `pinyin.js` is [pinyin-pro](https://www.npmjs.com/package/pinyin-pro), MIT (see `pinyin-LICENSE.txt`).
- The typeface is [Urbanist](https://github.com/coreyhu/Urbanist), SIL Open Font License (see `fonts/OFL.txt`).
- Names can be wrong or out of date. Entries found in one source or none carry a warning in the app.
