# Kesin family tree

A static website: a chart with four forms (star atlas, which opens first, then fan, pedigree and paper-cut), record scans, a timeline, a map of the moves between towns, and a written summary. There is no build step.

## See it on your computer

Open `index.html`, or run `python3 -m http.server` in this folder and go to `http://localhost:8000`.

## Change the data

| File | What it holds |
|---|---|
| `js/people.js` | Each person, with parents (`f`, `m`), evidence grade (`st`), dates, notes and records |
| `js/records.js` | Places, record scans with highlight boxes (percent of the picture), events, the moves on the map (`FT.MOVES`) and summary chapters |
| `js/bar.js`, `js/night.js`, `js/sound.js` | The menu, search and sound buttons; the night sky; the music-box notes |
| `js/signs.js` | The zodiac figures, traced from photos of mosaic floors. Keep the credits: some photos are CC BY-SA 3.0 |
| `img/` | Scans. Each needs a small copy in `img/t/`, named by the record's `id`, as a JPEG. Cover certificate and ID numbers in the picture first, and do not write them in the text |

To add a portrait, put the picture in `img/people/` and add `photo:"img/people/name.jpg"` and a credit line, `pc:"…"`, to that person. The credit shows below the portrait. The star atlas shows no portraits: a click on a star opens the panel with the portrait. Remove the metadata from the picture first.

Relatives who are not ancestors have `by` (the ancestor they belong to) and `rel` (how they are related). `kin` puts them in a person's Family tab.

## Living people

Living people have a name and a place in the tree, and nothing else. The same rule applies to a person whose fate is not known. The one exception is the portrait of Sergei Vorobyev, which the owner chose to show. Do not add their dates, places, photos or records: the history of a public repository is public too.

## Credits

Scans: State Archive in Lublin, State Archive in Przemyśl, State Archive in Warsaw, Latvian State Historical Archives, courtesy of the Municipal Archives, City of New York; NARA via FamilySearch. Portraits: Legacy.com, Patch (Long Beach, NY), Mitzvat Emet, Pamyat Naroda (Russian Ministry of Defence), University of Latvia (Jews of Latvia: Names and Fates) and the family; the rights stay with their owners. Map: Natural Earth (public domain). Fonts: Newsreader, Inter and Frank Ruhl Libre (Google Fonts).
