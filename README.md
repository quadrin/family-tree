# Kesin family tree

A static website: a fan chart, record scans, a timeline, a map and a written summary. There is no build step.

## See it on your computer

Open `index.html`, or run `python3 -m http.server` in this folder and go to `http://localhost:8000`.

## Change the data

| File | What it holds |
|---|---|
| `js/people.js` | Each person, with parents (`f`, `m`), evidence grade (`st`), dates, notes and records |
| `js/records.js` | Places, record scans with highlight boxes (percent of the picture), events and summary chapters |
| `img/` | Scans. Each needs a small copy in `img/t/`, named by the record's `id`, as a JPEG |

To add a portrait, put the picture in `img/people/` and add `photo:"img/people/name.jpg"` to that person.

## Living people

This repository has no names, dates or details of living people, other than the first name at the centre of the chart. Keep it that way: the history of a public repository is public too.

## Credits

Scans: State Archive in Lublin, State Archive in Przemyśl, State Archive in Warsaw, Latvian State Historical Archives, NYC Municipal Archives, NARA via FamilySearch. Map: Natural Earth (public domain). Fonts: Newsreader, Inter and Frank Ruhl Libre (Google Fonts).
