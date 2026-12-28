const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

// Capture the SVG coordinates after layout, including the hand-placed stars.
function atlas(level) {
  const radii = new Map(), rings = [];
  const ui = {
    children: [], dataset: {}, style: { setProperty() {} },
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {}, querySelector() { return this; },
    createElement() { return this; }, appendChild(e) { return e; },
    createElementNS() { return Object.create(this); },
    setAttribute(key, value) { if (key !== "style") this[key] = value; },
    append(e) {
      if (e?.class === "halo") radii.set(this["data-id"], Math.hypot(e.cx, e.cy));
      if (e?.class === "grid") rings.push(e.r);
    }
  };
  ui.body = ui.firstElementChild = ui;
  // Avoid a proxy on every Math call in the simulation on newer Node versions.
  const ctx = vm.createContext(vm.constants?.DONT_CONTEXTIFY);
  Object.assign(ctx, {
    document: ui, innerWidth: 800, innerHeight: 600,
    addEventListener() {}, setTimeout() {}, cancelAnimationFrame() {}
  });
  ctx.window = ctx;
  for (const name of ["people", "core", "signs", "tree"]) {
    const filename = join(__dirname, "../js", name + ".js");
    vm.runInContext(readFileSync(filename, "utf8"), ctx, { filename });
  }
  if (level) ctx.FT.chart.level(level);
  ctx.FT.chart.render();
  const hole = Math.min(...rings); // The innermost grid circle is at 20% of the radius.
  return { radii, hole, R: hole / .2, people: ctx.FT.P };
}

for (const [view, level] of [["default", null], ["with hypotheses", 3]]) {
  test(`star atlas keeps parents at least 8% of the radius farther out (${view})`, () => {
    const { radii, hole, R, people } = atlas(level);
    const epsilon = 1e-6;
    for (const [id, r] of radii) {
      assert.ok(r >= hole - epsilon && r <= R + epsilon, `${id} outside the atlas`);
    }
    // Follow the ancestor tree only. Close relatives have separate links.
    function check(id) {
      let depth = 0;
      for (const parent of [people[id].f, people[id].m]) {
        if (!radii.has(parent)) continue;
        const gap = radii.get(parent) - radii.get(id);
        assert.ok(gap >= .08 * R - epsilon, `${id} → ${parent}: gap ${gap}, expected at least ${.08 * R}`);
        depth = Math.max(depth, 1 + check(parent));
      }
      return depth;
    }
    assert.ok(check("root") >= (level === 3 ? 9 : 8));
  });
}
