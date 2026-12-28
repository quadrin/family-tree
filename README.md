# Kesin family tree

A static website: a chart with four forms (star atlas, which opens first, then fan, pedigree and paper-cut), record scans, a timeline, a map of the moves between towns, and a written summary. There is no build step.

## See it on your computer

Open `index.html`, or run `python3 -m http.server` in this folder and go to `http://localhost:8000`.

## Change the data

| File | What it holds |
|---|---|
| `js/people.js` | Each person, with parents (`f`, `m`), evidence grade (`st`), birth and death, notes and records |
| `js/relatives.js` | The extended family: everyone who is not an ancestor. The fields are the same as in `js/people.js` |
| `js/records.js` | Places, record scans with highlight boxes (percent of the picture), events, the moves on the map (`FT.MOVES`) and summary chapters |
| `js/bar.js`, `js/night.js` | The menu and search buttons; the night sky |
| `js/tree.js` | The four charts, and the side view of the star atlas (`at3`, `pose`, `walk`) |
| `js/signs.js` | The list of pictures in `img/sky/` (the emblems of the twelve tribes and the Mona Lisa of the Galilee) and their credits. Keep the credits: the licenses need them |
| `img/` | Scans. Each needs a small copy in `img/t/`, named by the record's `id`, as a JPEG. Cover certificate and ID numbers in the picture first, and do not write them in the text |

Birth and death have three fields each: the date (`b`, `d`), the place (`bp`, `dp`) and a short note (`bn`, `dn`), for example “Probable” or “Aged 42”. Leave out a field that is not known. The panel shows them below the name. It never shows a death for a person with `living:1`.

To add a portrait, put the picture in `img/people/` and add `photo:"img/people/name.jpg"` and a credit line, `pc:"…"`, to that person. The credit shows below the portrait. The star atlas shows no portraits: a click on a star opens the panel, where the portrait is in a gold ring with the parents, child and partner as stars. Remove the metadata from the picture first.

## Extended family

The star atlas opens with the ancestors only. The button with two people, or **Menu → People → Extended family**, adds the relatives in `js/relatives.js`: brothers, sisters, cousins and the people they married. Do not add the parents, brothers or sisters of a person who married in. Each family is a small constellation beside the ancestor that it comes from, so the ancestors do not move. A click opens the family as a chart with a column for each generation, or as a list on a phone (`groups`, `knots` and `family` in `js/tree.js`). The other charts show ancestors only.

To add a relative, give them parents (`f`, `m`), or `sp` (the people they married), or `sibOf` (a brother or sister, when the parents are not in the tree), or `gp` (a grandparent or an array of grandparents when the parents are unknown). Use `ggp` for a great-grandparent when neither intervening generation is certain. Include `rel` with either field. The site works out the generation and the relation, for example “First cousin twice removed”. Use `rel` only when it cannot. `st` is the grade of the link that joins the person to the tree. If the evidence differs for the two parents, set `fSt` and `mSt` on the child. For example, `fSt:"doc", mSt:"prob"` marks the mother as probable and keeps the father documented. The cousin label follows the evidence along the path to the shared ancestor. `kin` adds other people to the Family tab.

## Extended family on the map

The tree and Places share the two-person button and **Menu → People → Extended family**. Switching it off restores the original events and routes. A circle counts events. A band counts travellers. **Routes** lists every journey in the selected years, including short trips that disappear at low zoom.

`js/map-family.js` reads extended relatives’ birth and death places (`bp`, `dp`) and other recorded places (`pl`) on the fly. An undated location appears under **All years**. Use a town name, optionally followed by a year, as in `pl:"Newark (1950); later Chatham, New Jersey"`. Add missing towns and spelling variants to `js/map-places.js`. Use town coordinates only. Leave ambiguous places such as “New York” unassigned. The map skips profiles marked `living` or `fate:"unknown"`.

For a documented journey, add a `trips` array to one traveller’s profile. Each entry uses `to` (place ID), `y` (year), and `t` (arrival description). Add `from` to draw a route, `with` for fellow travellers’ IDs, `d` for the display date, `x` for evidence, and `departure` for a departure event in the same year. Use `join:true` when the timeline already lists the traveller’s arrival there that year. The map never infers a journey from a birth and a death. For grouped timeline events, use `births` or `deaths` to identify the subjects by ID when the title and participant list leave them unclear.

Run `node --test tests/map-family.test.cjs` to check the map data.

## Living people

Living people have a name and a place in the tree, and nothing else. The same rule applies to a person whose fate is not known. There are two exceptions, both chosen by the owner: the portrait of Sergei Vorobyev, and the birth details (`b`, `bp`) that the owner gave directly for this site. Do not look up birth details of living people, and do not add their dates, places, photos or records from other sources: the history of a public repository is public too.

## Credits

Scans: State Archive in Lublin, State Archive in Przemyśl, State Archive in Warsaw, Latvian State Historical Archives, courtesy of the Municipal Archives, City of New York; NARA via FamilySearch. Portraits: Legacy.com, Patch (Long Beach, NY), Mitzvat Emet, Pamyat Naroda (Russian Ministry of Defence), University of Latvia (Jews of Latvia: Names and Fates) and the family; the rights stay with their owners. Emblems of the twelve tribes in `img/sky/`: outlines of the mosaics by Lambert Lourijsen (1885–1950) in the dome of the synagogue in Enschede, 1928, from [photos](<https://commons.wikimedia.org/wiki/Category:Mosaics_in_Synagogue,_Enschede>) by A.J. van der Wal, Cultural Heritage Agency of the Netherlands (RCE), nos. 20328544 to 20328556. Only the outlines are kept, and they are recolored. The pictures are under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). `img/sky/mona.webp` and `img/sky/mona-stone.webp`: from the photo [Mona Lisa of the Galilee](https://commons.wikimedia.org/wiki/File:Mona_Lisa_of_the_Galilee_large.jpg) by Tomisti, cropped and recolored, under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Map: Natural Earth (public domain). Fonts: Newsreader, Inter and Frank Ruhl Libre (Google Fonts); the Hebrew letters of the rim are outlines from Noto Rashi Hebrew, under the [SIL Open Font License](https://openfontlicense.org).
