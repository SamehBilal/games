# Alaabi · ألعابي

A personal library of games: what I played, what I'm playing, and what I want to play. Video games on PC, console and mobile, and board and card games.
The sister of the [books](https://github.com/SamehBilal/books), [anime](https://github.com/SamehBilal/anime) and [screen](https://github.com/SamehBilal/screen) libraries, with the same top section and look.

Open `index.html` in a browser. There is nothing to install or build.

An empty library shows samples (`js/samples.js`: real games, invented scores, hours and dates), so every section can be seen.
**More > Remove the samples** clears them. Importing, pasting or restoring your own list replaces them, and they are left out of backups.

## Sections
| Section | What goes there | Design from the `templates` repo |
|---|---|---|
| Up next | The 3D shelf at the top: what to play next | 3D Book Shelf (Sumit) |
| Playing | A stage filled by one game's artwork and logo from Steam (or its cover), with your hours or plays and the progress. The other games wait in a row below it | Console home screens |
| Want to play | Covers that lean back while the character steps out, and **Pick one for me**. The cut-outs are in `assets/cutouts/`, listed in `js/cutouts.js`; a game without one lifts its logo or name instead | 3D card hover effects where products pop out (NaushadAP, codepen.io/naushadap/pen/QwLwzEV) |
| What I played | Everything played, with scores, on shelves | Reading Room (Pavel Troshkin) |
| On hold and dropped | Spines, with the hours you put in | Book Shelf (realvjy) |

## What it does
- **Add**: type any name (GTA V, شطرنج, Catan), pick from the suggestions, keep typing the next. `Doom (2016)` tells two of one name apart.
- **Did I play it?** in the search box answers from your lists, by any of a game's names, its maker or its platform.
- Lists can be filtered by **PC, console, mobile, and board and card**. A game counts under the platform you play it on; until you choose one (Edit > I play it on), under every platform it came out for.
- Video games are counted in **hours**, board and card games in **times played**. Hours are the ones you write down; the hours a game takes can be typed in Edit, and **How long to beat** is among the links of an opened game.
- **What shall we play?** picks from the shelves, from the platform, genre and number of players chosen there.
- **I own it** marks what you have, so Want to play splits into what waits at home and what isn't yours yet. **100%** marks a game completed in full.
- An opened game shows what it is about, its players and platforms, its expansions, other versions and the rest of its series.
- Games on their way show their release date, checked again every twelve hours.
- **More**: paste a list of names, or open a file: BoardGameGeek's collection (`.csv`), or any table with a Title column.
- Changes and moves between lists can be undone.
- **Reports**: hours, plays, scores, platforms, genres, studios, designers, months and years.
- Arabic, English, or both, from **More**.

## Your data
Everything is saved in the browser (IndexedDB), so each browser and device has its own library.
Use **More** to save a backup file and to restore it elsewhere. Restoring removes nothing, and the newer version of each game wins.

The page asks [Wikidata](https://www.wikidata.org) and Wikipedia about games, Apple's App Store search about phone games, and takes covers from Steam for games sold there. No key is needed.
They are sent the titles you search or add and the numbers of games you have. Your scores, notes and hours are not sent.
Covers are shrunk and kept in the browser, so the library opens offline.

`js/mygames.js` holds lists that go into every browser that opens the page, once per batch. Anything put there is public if the repo is.

## Code
| File | What it holds |
|---|---|
| `js/app.js` | The page: sections, opened game, forms, actions |
| `js/store.js` | IndexedDB, the shape of a game, platforms, and the days played |
| `js/sources.js`, `js/import.js` | Wikidata, Wikipedia, Steam covers and the App Store; files |
| `js/match.js` | Deciding when two titles are the same |
| `js/shelf3d.js`, `js/cover.js`, `js/fx.js` | The 3D shelf, worn covers, animations |
| `js/reports.js`, `js/i18n.js`, `js/pwa.js`, `sw.js` | Reports, languages, the installed app and offline copy |
| `css/games.css` | What is particular to this site. The other files come from the books library |

A new file also goes in the list in `sw.js`, or it will be missing offline.

    node tests/match.test.js      # tests
    node tools/serve.js . 8798    # http://localhost:8798, add ?sw to try the offline copy
