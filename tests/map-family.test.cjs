const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

// Load the actual browser scripts together. core.js binds controls on startup.
function loadTree(extra = {}) {
  const ui = { addEventListener() {}, querySelector() { return this; } };
  const ctx = vm.createContext({ document: ui, addEventListener() {} });
  ctx.window = ctx;
  for (const name of ["people", "relatives", "records", "core", "map-places", "map-family"]) {
    if (name === "core") Object.assign(ctx.FT.P, extra); // before EXT is built
    const filename = join(__dirname, "../js", name + ".js");
    vm.runInContext(readFileSync(filename, "utf8"), ctx, { filename });
  }
  return ctx.FT;
}

const events = map => [...map.byPlace.values()].flat();
const forPerson = (map, id) => events(map).filter(e => e.w.includes(id));
const titles = rows => [...rows].map(e => e.t).sort();

test("turning extended family off restores the curated map and leaves the timeline intact", () => {
  const ft = loadTree();
  const before = ft.mapData(false);
  const sources = JSON.stringify([ft.EVENTS, ft.MOVES]);
  assert.deepEqual(titles(events(before)), titles(ft.EVENTS.filter(e => ft.PLACES[e.p])));
  assert.deepEqual([...before.moves].map(m => m.id), [...ft.MOVES].map(m => m.id));
  ft.mapData(true);
  assert.deepEqual(ft.mapData(false), before);
  assert.equal(JSON.stringify([ft.EVENTS, ft.MOVES]), sources);
});

test("shared records and aliases retain one event while distinct same-year facts survive", () => {
  const map = loadTree().mapData(true);
  const at = (id, year) => forPerson(map, id).filter(e => e.y === year);
  for (const [id, year] of [["ribekaR", 1826], ["eliasRa", 1826], ["blumaT", 1838],
    ["yisOb", 1858], ["isidorI", 1891], ["irvingM", 1938]]) {
    assert.equal(at(id, year).length, 1, id);
  }
  assert.equal(at("irvingM", 1938)[0].a, "d1938");
  assert.ok(at("isidorI", 1891)[0].w.includes("frimaLeiaI"));
  assert.equal(at("frimaLeiaI", 1891).length, 2); // birth and death
  assert.equal(at("sarahRk", 1889).length, 2); // twins' birth and mother's death
});

test("new relatives map automatically, with no inferred journeys or ambiguous locations", () => {
  const ft = loadTree({
    newcomer: { n: "New relative", b: "c. 1879", bp: "House 23, Przemyśl", d: "1927", dp: "Toronto, Canada", st: "prob" },
    ambiguous: { n: "Unplaced", bp: "New York", dp: "Possibly Iași" }
  });
  const map = ft.mapData(true);
  const facts = forPerson(map, "newcomer");
  assert.deepEqual(facts.map(e => [e.p, e.y]).sort(), [["przemysl", 1879], ["toronto", 1927]]);
  assert.ok(facts.every(e => e.g === "prob"));
  assert.equal(forPerson(ft.mapData(false), "newcomer").length, 0);
  assert.equal(forPerson(map, "ambiguous").length, 0);
  assert.ok(!map.moves.some(m => m.w.includes("newcomer")));
});

test("living, unknown-fate and missing participants never appear, even on shared routes", () => {
  const excluded = ["alive", "unknown", "missing"];
  const ft = loadTree({
    alive: { n: "Living", living: 1, bp: "Warsaw" },
    unknown: { n: "Uncertain", fate: "unknown", bp: "Warsaw" },
    visitor: { n: "Visitor", trips: [{ from: "warsaw", to: "nyc", y: 1900, with: excluded }] }
  });
  ft.EVENTS[0].w.push(...excluded);
  ft.MOVES[0].w.push(...excluded);
  for (const on of [false, true]) {
    const map = ft.mapData(on);
    for (const row of [...events(map), ...map.moves]) {
      assert.ok(row.w.length && row.w.every(id => ft.P[id] && !ft.P[id].living && ft.P[id].fate !== "unknown"), row.t || row.id);
    }
  }
});

test("period bounds include both endpoints and omit undated events", () => {
  const ft = loadTree({ undated: { n: "Undated", bp: "Hamburg" } });
  assert.equal(forPerson(ft.mapData(true), "undated").length, 1);
  for (const on of [false, true]) {
    const all = ft.mapData(on), period = ft.mapData(on, 1899, 1906);
    const inPeriod = row => row.y >= 1899 && row.y <= 1906;
    assert.deepEqual(titles(events(period)), titles(events(all).filter(inPeriod)));
    assert.deepEqual(period.moves, all.moves.filter(inPeriod));
  }
});

test("documented departures and companions join existing arrivals without duplicating them", () => {
  const map = loadTree().mapData(true);
  const arrivals = forPerson(map, "feigaV").filter(e => e.p === "manhattan" && e.y === 1899);
  assert.equal(arrivals.length, 1);
  assert.ok(arrivals[0].w.includes("saraV"));
  assert.ok(forPerson(map, "feigaV").some(e => e.p === "hamburg" && e.y === 1899));
  const trip = map.moves.find(m => m.w.includes("feigaV"));
  assert.deepEqual([trip.from, trip.to, ...trip.w], ["hamburg", "manhattan", "feigaV", "saraV"]);
  assert.ok(forPerson(map, "doraI").some(e => e.p === "nyc" && e.y === 1910));
  assert.ok(!map.moves.some(m => m.w.includes("doraI"))); // destination only
});

test("register locations appear once, keep their own dates and never create a journey", () => {
  const ft = loadTree({
    clerk: { n: "Clerk", pl: "Newark (1950); later Chatham, New Jersey" },
    entry: { n: "Entry", pl: "Friedrichstadt, Courland" }
  });
  const all = ft.mapData(true);
  assert.equal(forPerson(all, "entry")[0].p, "friedrichstadt");
  assert.equal(forPerson(all, "entry")[0].y, null);
  assert.equal(forPerson(all, "clerk").length, 2);
  const late = ft.mapData(true, 1950, 9999);
  assert.deepEqual(forPerson(late, "clerk").map(e => e.p), ["newark"]);
  assert.equal(forPerson(late, "entry").length, 0);
  assert.ok(!all.moves.some(m => m.w.includes("clerk")));
  assert.equal(forPerson(all, "benW").filter(e => e.p === "la" && e.y === 1950).length, 1);
});
