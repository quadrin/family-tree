/* The chart: a star atlas (the one that opens first), a 210 degree fan, a pedigree or a paper-cut. */
{
  const svg = $("#tree"), g = svg.firstElementChild;
  const S = {root:"root", kind:"sky", level:2, gens:9, cutGens:4, sel:null};
  const KINDS = {sky:"Star atlas", fan:"Fan chart", ped:"Pedigree", cut:"Paper-cut"};
  const gens = () => S.kind === "cut" ? S.cutGens : S.gens;
  const kinOf = tree => tree.id === "root" ? KIN : {sibs:[], half:[]};
  const LEVELS = [{v:1, t:"Documented and probable"}, {v:2, t:"Include possible"}, {v:3, t:"Include hypotheses"}];
  const pz = panZoom(svg, {onChange:v => { const b = document.querySelector("#ctl .pc"); if (b && view === "tree") b.textContent = Math.round(v.k / v.home * 100) + "%"; }});
  let box = {x:-700, y:-700, w:1400, h:900}, cells = {}, lines = {};

  const shown = id => id && STATUS[P[id].st].lv <= S.level;
  const grow = (id, d) => ({id, d, kids:d >= gens() ? [] : ["f","m"].map(k => P[id][k]).filter(shown).map(k => grow(k, d + 1))});
  const flat = (n, o = []) => { o.push(n); n.kids.forEach(k => flat(k, o)); return o; };
  const weigh = n => n.w = n.kids.length ? n.kids.reduce((a, k) => a + weigh(k), 0) : 1;

  /* colour: the quarter, a small shift for each line in it, paler with distance and with weaker evidence */
  const SHIFT = {gal:[-10,-2,6], war:[-2,6,14], iasiM:[4,8,0], mie:[0,0,0]};
  const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function fill(n){
    const p = P[n.id];
    let c = n.id === "pf" ? mix(rgb(QUARTER.tan), rgb(QUARTER.green), .6) : n.id === "pm" ? mix(rgb(QUARTER.blue), rgb(QUARTER.pink), .6) : rgb(QUARTER[LINES[p.line].q]);
    c = c.map((x, i) => x + (SHIFT[p.line]?.[i] || 0));
    const t = Math.min(.42, Math.max(0, n.d - 2) * .06) + (p.st === "prob" ? .34 : 0);
    if (p.st === "poss") return `url(#h-${LINES[p.line].q})`;
    if (p.st === "hyp") return "#fbfbf6";
    return `rgb(${mix(c, [252,252,247], Math.min(.8, t))})`;
  }
  const RAD = Math.PI / 180, pt = (r, a) => [r * Math.sin(a * RAD), -r * Math.cos(a * RAD)];
  const ring = d => d === 1 ? [62, 118] : d === 2 ? [118, 192] : [192 + (d - 3) * 96, 192 + (d - 2) * 96];
  function sector(r0, r1, a0, a1){
    const L = a1 - a0 > 180 ? 1 : 0, f = p => p.map(v => v.toFixed(1)).join(" ");
    return `M${f(pt(r1, a0))}A${r1} ${r1} 0 ${L} 1 ${f(pt(r1, a1))}L${f(pt(r0, a1))}A${r0} ${r0} 0 ${L} 0 ${f(pt(r0, a0))}Z`;
  }
  /* pick the largest label that fits: name on one or two lines, with or without the years */
  function label(p, along, across, max, wide){
    const w = p.n.split(" "), two = !wide && w.length > 1 ? [w.slice(0, -1).join(" "), w.at(-1)] : null, yr = p.living ? "" : p.yr || "";
    let best = null;
    for (const [l, y] of [[two, 1], [[p.n], 1], [two, 0], [[p.n], 0], [two && [two[0]], 0]]) {
      if (!l || (y && !yr)) continue;
      let fs = Math.min(max, along / (.5 * Math.max(...l.map(s => s.length))), across / ((l.length + (y ? .85 : 0)) * 1.12));
      if (y) fs = Math.min(fs, along / (.44 * yr.length));
      if (fs >= 9.5) return {l, y:y && yr, fs};
      if (!best || fs > best.fs) best = {l, y:y && yr, fs};
    }
    return best.fs >= 5.5 ? best : null;
  }
  function write(to, lab, tf){
    const t = el("g", {transform:tf}, to), rows = lab.l.map(s => [s, lab.fs, ""]); if (lab.y) rows.push([lab.y, lab.fs * .74, "yr"]);
    let y = -rows.reduce((a, r) => a + r[1] * 1.1, 0) / 2;
    for (const [s, fs, c] of rows) { el("text", {y:(y + fs * .55).toFixed(1), "font-size":fs.toFixed(1), class:c}, t).textContent = s; y += fs * 1.1; }
  }
  function cell(n, to){
    const p = P[n.id], e = el("g", {class:"cell " + p.st, tabindex:0, role:"button", "data-id":n.id, "aria-label":p.living ? p.n + (p.fate ? "" : ", living") : [p.n, p.yr, relation(n.id), STATUS[p.st].label].filter(Boolean).join(", ")}, to);
    cells[n.id] = e; return e;
  }
  /* a round portrait */
  function face(p, x, y, r, to){
    const id = "face-" + p.photo.replace(/\W/g, ""), c = el("clipPath", {id}, g); el("circle", {cx:x, cy:y, r}, c);
    el("image", {href:p.photo, x:x - r, y:y - r, width:2 * r, height:2 * r, "clip-path":`url(#${id})`, preserveAspectRatio:"xMidYMid slice"}, to);
  }
  function fan(tree){
    weigh(tree); const share = n => Math.max(1.5, n.w) ** .86;
    (function spread(n, a0, a1){ n.a0 = a0; n.a1 = a1; const t = n.kids.reduce((s, k) => s + share(k), 0); let a = a0; n.kids.forEach(k => { const w = (a1 - a0) * share(k) / t; spread(k, a, a + w); a += w; }); })(tree, -105, 105);
    let X = 80, Y0 = -80, Y1 = 80;
    for (const n of flat(tree).slice(1)) {
      const [r0, r1] = ring(n.d), e = cell(n, g), span = n.a1 - n.a0, mid = (n.a0 + n.a1) / 2, rm = (r0 + r1) / 2;
      el("path", {d:sector(r0, r1, n.a0, n.a1), fill:fill(n)}, e);
      for (const a of [n.a0, mid, n.a1]) { const [x, y] = pt(r1, a); X = Math.max(X, Math.abs(x)); Y0 = Math.min(Y0, y); Y1 = Math.max(Y1, y); }
      if (n.a0 < 0 && n.a1 > 0) Y0 = Math.min(Y0, -r1);
      if (!P[n.id].f && !P[n.id].m && n.d < S.gens) el("path", {class:"gap", d:sector(r1 + 3, r1 + 15, n.a0 + .25, n.a1 - .25)}, g);   /* parents not known */
      const arc = rm * span * RAD - 7, deep = r1 - r0 - 9, flatText = n.d < 3 && arc > deep;
      const lab = flatText ? label(P[n.id], arc * .9, deep, 19) : label(P[n.id], deep, arc, n.d < 5 ? 17 : 15.5);
      if (lab) write(e, lab, flatText ? `rotate(${mid}) translate(0 ${-rm})` : mid >= 0 ? `rotate(${mid - 90}) translate(${rm} 0)` : `rotate(${mid + 90}) translate(${-rm} 0)`);
    }
    const p = P[tree.id], e = cell(tree, g); el("circle", {r:56, class:"root"}, e);
    if (p.photo) face(p, 0, 0, 51, e);
    else write(e, label(p, 92, 62, 23), "");
    /* brothers, half-siblings and the second marriages, in the open space below the centre */
    const near = kinOf(tree), disc = (id, x, y) => { const s = cell({id}, g); el("circle", {cx:x, cy:y, r:37, class:"root"}, s); write(s, label(P[id], 62, 42, 15), `translate(${x} ${y})`); Y1 = Math.max(Y1, y + 62); };
    const note = (t, x, y) => el("text", {x, y, class:"kin"}, g).textContent = t;
    near.sibs.forEach((id, i, a) => disc(id, (i - (a.length - 1) / 2) * 92, 98));
    if (near.half.length) {
      const row = [near.wife, ...near.half].filter(Boolean), x = i => (i - (row.length - 1) / 2) * 92 - (near.husband ? 58 : 0), y = near.sibs.length ? 204 : 98;
      el("path", {d:`M${x(0)} ${y}H${x(row.length - 1)}`, class:"link"}, g); row.forEach((id, i) => disc(id, x(i), y));
      if (near.wife) note("Max’s wife", x(0), y + 53); note(near.half.length > 1 ? "Half-siblings" : "Half-sibling", (x(near.wife ? 1 : 0) + x(row.length - 1)) / 2, y + 53);
      if (near.husband) { const hx = x(row.length - 1) + 116; disc(near.husband, hx, y); note("Wendy’s husband", hx, y + 53); }
    }
    box = {x:-X, y:Y0, w:2 * X, h:Y1 - Y0};
  }
  function pedigree(tree){
    const cw = 212, ch = 56, dx = 262, dy = 68; let row = 0;
    (function lay(n){ n.kids.forEach(lay); n.y = n.kids.length ? (n.kids[0].y + n.kids.at(-1).y) / 2 : row++ * dy; n.x = n.d * dx; })(tree);
    const all = flat(tree), links = el("g", {}, g);
    for (const n of all) for (const k of n.kids) { const x = n.x + cw, m = x + (dx - cw) / 2; el("path", {class:"link" + (STATUS[P[k.id].st].lv ? " soft" : ""), d:`M${x} ${n.y + ch / 2}H${m}V${k.y + ch / 2}H${k.x}`}, links); }
    for (const n of all) {
      const e = cell(n, g), p = P[n.id]; el("rect", {x:n.x, y:n.y, width:cw, height:ch, rx:15, fill:n.d ? fill(n) : "#fff"}, e);
      write(e, label(p, cw - 26, ch - 8, 17, true), `translate(${n.x + cw / 2} ${n.y + ch / 2})`);
    }
    let top = 0; const near = kinOf(tree), m = cw + (dx - cw) / 2, dad = all.find(n => n.id === "pf"), mum = all.find(n => n.id === "pm");
    const card = (id, x, y, to) => { const s = cell({id}, g); top = Math.min(top, y); el("path", {class:"link", d:x ? `M${x + 30} ${y + ch}V${to}` : `M${cw} ${y + ch / 2}H${m}V${to}`}, links); el("rect", {x, y, width:cw, height:ch, rx:15, fill:"#fff"}, s); write(s, label(P[id], cw - 26, ch - 8, 17, true), `translate(${x + cw / 2} ${y + ch / 2})`); };
    near.sibs.forEach((id, i) => card(id, 0, tree.y + (i % 2 ? dy : -dy) * (1 + (i >> 1)), tree.y + ch / 2));
    if (near.wife && dad) { card(near.wife, dx, dad.y - dy, dad.y); near.half.forEach((id, i) => card(id, 0, Math.min(dad.y, tree.y - dy * near.sibs.length) - dy * (i + 1), dad.y + ch / 2)); el("path", {class:"link", d:`M${m} ${dad.y - dy + ch / 2}H${dx}M${m} ${dad.y + ch / 2}H${dx}`}, links); }
    if (near.husband && mum) card(near.husband, dx, mum.y + dy, mum.y + ch);
    box = {x:0, y:top, w:Math.max(...all.map(n => n.x)) + cw, h:row * dy - top};
  }
  /* a number from 0 to 1 that is always the same for the same words */
  const chance = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ h >>> 15) >>> 0) / 4294967296; };

  /* star atlas: the generation is the distance from the centre, the evidence is the size of the star */
  const SKY = {self:"#f4ecd0", tan:"#f3d58c", green:"#a9d6a4", blue:"#9cc9ea", pink:"#f0b9c4"}, MAG = {doc:13, fam:13, prob:8.5, poss:6, hyp:4};
  function star(x, y, r){ let d = ""; for (let i = 0; i < 16; i++) { const q = i % 2 ? r * .36 : i % 4 ? r * .72 : r, a = i * Math.PI / 8; d += (i ? "L" : "M") + (x + Math.cos(a) * q).toFixed(1) + " " + (y + Math.sin(a) * q).toFixed(1); } return d + "Z"; }
  function sky(tree){
    weigh(tree); const all = flat(tree), deep = Math.max(2, ...all.map(n => n.d)), roomy = phone() ? 1.3 : 1, far = d => (d < 3 ? [0, 104, 184][d] : 184) * roomy + Math.max(0, d - 2) * 64, R = far(deep) + 40;
    const sx = Math.max(.8, Math.min(1.5, (innerWidth - 80) / Math.max(300, innerHeight - 170))), at = (r, a) => [Math.cos(a) * r * sx, Math.sin(a) * r];
    (function spread(n, a0, a1){
      const a = (a0 + a1) / 2; n.a = a; [n.x, n.y] = n.d ? at(far(n.d) + (chance(n.id) - .5) * 24, a) : [0, 0];
      const t = n.kids.reduce((s, k) => s + k.w ** .8, 0); let c = a0; for (const k of n.kids) { const w = (a1 - a0) * k.w ** .8 / t; spread(k, c, c + w); c += w; }
    })(tree, 2.3, 2.3 + Math.PI * 2);
    el("ellipse", {rx:R * sx, ry:R, class:"dome"}, g);
    const dust = el("g", {class:"dust"}, g);
    for (let i = 0; i < 260; i++) { const [x, y] = at(Math.sqrt(chance("r" + i)) * (R - 8), chance("a" + i) * 6.2832); el("circle", {cx:x.toFixed(1), cy:y.toFixed(1), r:(.5 + chance("m" + i) * 1.1).toFixed(1)}, dust); }
    for (let d = 1; d <= deep; d++) el("ellipse", {rx:far(d) * sx, ry:far(d), class:"grid"}, g);
    for (let i = 0; i < 12; i++) { const [x, y] = at(R, i * Math.PI / 6); el("path", {d:`M0 0L${x} ${y}`, class:"grid"}, g); }
    /* brothers, half-siblings and the second marriages go in the widest empty places near the centre */
    const near = all.filter(n => n.d && n.d < 3).map(n => [n.x, n.y]), kin = [], fam = kinOf(tree), dad = all.find(n => n.id === "pf");
    const seat = (id, by, ties, r) => {
      let best; for (let i = 0; i < 48; i++) { const o = at(r, i * Math.PI / 24), p = [by.x + o[0], by.y + o[1]], s = Math.min(Math.hypot(...p) * .8, ...near.map(q => Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.5))); if (!best || s > best.s) best = {s, p}; }
      near.push(best.p); const n = {id, d:0, x:best.p[0], y:best.p[1], kids:[], ties}; kin.push(n); return n;
    };
    for (const id of fam.sibs) seat(id, tree, [tree], 66 * roomy);
    if (fam.wife && dad) { const w = seat(fam.wife, dad, [dad], 62 * roomy); for (const id of fam.half) seat(id, w, [w, dad], 62 * roomy); }
    const mum = all.find(n => n.id === "pm"); if (fam.husband && mum) seat(fam.husband, mum, [mum], 62 * roomy);
    const col = n => SKY[LINES[P[n.id].line].q], web = el("g", {}, g);
    for (const n of all) for (const k of n.kids) lines[k.id] = el("path", {d:`M${n.x} ${n.y}L${k.x} ${k.y}`, stroke:col(k), class:"web " + P[k.id].st}, web);
    for (const k of kin) for (const t of k.ties) el("path", {d:`M${t.x} ${t.y}L${k.x} ${k.y}`, stroke:SKY.self, class:"web"}, web);
    const size = n => P[n.id].photo ? 27 : n.id === tree.id ? 21 : MAG[P[n.id].st];
    const every = [...all, ...kin], taken = every.map(n => { const r = size(n); return [n.x - r, n.y - r, n.x + r, n.y + r]; });
    const free = b => !taken.some(o => o[0] < b[2] && o[2] > b[0] && o[1] < b[3] && o[3] > b[1]);
    every.forEach(n => {
      const p = P[n.id], c = cell(n, g), mid = n.id === tree.id, r = size(n), f = mid ? 21 : n.d < 3 ? 17 : 15;
      p.st === "hyp" ? el("circle", {cx:n.x, cy:n.y, r, class:"idea", stroke:col(n)}, c) : el("path", {d:star(n.x, n.y, r), fill:col(n)}, c);
      if (p.photo) { face(p, n.x, n.y, 19, c); el("circle", {cx:n.x, cy:n.y, r:19, fill:"none", stroke:col(n), "stroke-width":2}, c); }
      el("circle", {cx:n.x, cy:n.y, r:Math.max(17, r), class:"halo"}, c);
      const spot = t => { const w = t.length * f * .47; for (const [x, y, a] of [[r + 4, f * .33, "start"], [-r - 4, f * .33, "end"], [0, r + f * .95, "middle"], [0, -r - f * .35, "middle"]]) {
        const X = n.x + x - (a === "end" ? w : a === "middle" ? w / 2 : 0), Y = n.y + y - f * .75, b = [X, Y, X + w, Y + f * .95]; if (free(b)) { taken.push(b); return {x:n.x + x, y:n.y + y, a, t}; } } };
      const s = spot(p.n) || spot(p.n.split(" ")[0]); if (s) el("text", {x:s.x.toFixed(1), y:s.y.toFixed(1), "font-size":f, style:`text-anchor:${s.a}`}, c).textContent = s.t;
    });
    /* the name of each family line, outside the rim */
    const by = {}; for (const n of all) if (n.d > 1 && P[n.id].line !== "self") (by[P[n.id].line] ??= []).push(n.a);
    if (tree.id === "root" && deep > 3) for (const l in by) { const a = by[l].reduce((s, v) => s + v, 0) / by[l].length, [x, y] = at(R, a), c = Math.cos(a), m = Math.abs(c) < .35; el("text", {x:x + (m ? 0 : c > 0 ? 16 : -16), y:y + Math.sin(a) * 22 + 6, class:"figure", fill:SKY[LINES[l].q], style:`text-anchor:${m ? "middle" : c > 0 ? "start" : "end"}`}, g).textContent = LINES[l].name; }
    const side = tree.id === "root" && deep > 3 && !phone() ? 190 : 20;
    box = {x:-R * sx - side, y:-R - 34, w:2 * (R * sx + side), h:2 * R + 68};
  }

  /* paper-cut: two matching halves inside a frame, after the mizrah papers of Eastern Europe */
  const CUT = {paper:"#efe3c8", dark:"#16202b", red:"#c4452f", blue:"#3f7fa0", gold:"#d9a441", green:"#6f8f5a"};
  function cut(tree){
    const top = gens(), leafW = 74 * 2 ** Math.max(0, 4 - top), rise = [0, 132, 268, 398, 520], up = d => d < 5 ? rise[d] : 520 + (d - 4) * 112, rad = d => [52, 45, 43, 40, 32][Math.min(d, 4)];
    /* put a hole where a parent is not known; keep both halves equal for the first four generations */
    (function holes(n){ if (n.d >= top) return; const p = n.id && P[n.id], has = k => p && n.kids.find(c => c.id === p[k]); const f = has("f"), m = has("m");
      if (n.d < 4 || f || m) { n.kids = [f || {d:n.d + 1, kids:[]}, m || {d:n.d + 1, kids:[]}]; n.kids.forEach(holes); } })(tree);
    let col = 0; (function lay(n){ n.kids.forEach(lay); n.x = n.kids.length ? (n.kids[0].x + n.kids[1].x) / 2 : col++ * leafW; n.y = -up(n.d); })(tree);
    const all = flat(tree), x0 = tree.x, deep = Math.max(...all.map(n => n.d)); for (const n of all) n.x -= x0;
    const half = Math.max(390, ...all.map(n => Math.abs(n.x))) + 74, T = -up(deep) - 84, B = 128, paper = CUT.paper;
    /* the frame */
    const W = 2 * half, H = B - T, nx = Math.round(W / 50), ny = Math.round(H / 50), deco = el("g", {class:"deco"}, g);
    for (let i = 0; i <= nx; i++) for (const y of [T - 34, B + 34]) el("circle", {cx:-half + i * W / nx, cy:y, r:27, class:"loop"}, deco);
    for (let i = 0; i <= ny; i++) for (const x of [-half - 34, half + 34]) el("circle", {cx:x, cy:T + i * H / ny, r:27, class:"loop"}, deco);
    el("rect", {x:-half, y:T, width:W, height:H, fill:CUT.dark, stroke:CUT.red, "stroke-width":7}, deco); el("rect", {x:-half + 11, y:T + 11, width:W - 22, height:H - 22, fill:"none", stroke:paper, "stroke-width":2}, deco);
    const leaf = (x, y, a, c, to, s = 1) => el("path", {d:"M0 0C8 -9 22 -9 30 0C22 9 8 9 0 0Z", transform:`translate(${x} ${y}) rotate(${a}) scale(${s})`, fill:c}, to);
    /* the ground, the trunk and the birds */
    el("path", {d:`M${-half + 44} 96H${half - 44}`, stroke:paper, "stroke-width":4}, deco); el("path", {d:"M-28 104C-10 84 -10 70 -8 30H8C10 70 10 84 28 104Z", fill:paper}, deco);
    for (const s of [1, -1]) {
      for (let x = 70, i = 0; x < half - 70; x += 60, i++) { leaf(s * x, 96, s > 0 ? -35 : 215, i % 2 ? CUT.green : CUT.gold, deco); leaf(s * x, 96, s > 0 ? 15 : 165, i % 2 ? CUT.gold : CUT.green, deco); }
      for (const [x, y, c] of [[half - 150, 56, CUT.red], [half - 60, 72, CUT.blue]]) {
        const b = el("g", {transform:`translate(${s * x} ${y}) scale(${-s * .9} .9)`}, deco);
        el("path", {d:"M0 0C14 -22 40 -24 56 -8L70 -12L60 0C52 20 26 26 10 18L-26 34L-14 14Z", fill:c}, b); el("circle", {cx:50, cy:-6, r:3, fill:CUT.dark}, b); el("path", {d:"M14 2C24 -6 36 -4 40 4C32 12 20 12 14 2Z", fill:CUT.gold}, b);
      }
    }
    /* the branches */
    const limbs = el("g", {}, g);
    const limb = (a, b, w, known, id) => {
      const m = (a.y + b.y) / 2, e = el("g", {class:known ? "limb" : "limb none"}, limbs); el("path", {d:`M${a.x} ${a.y}C${a.x} ${m} ${b.x} ${m} ${b.x} ${b.y}`, "stroke-width":w, class:"wood"}, e); if (id) lines[id] = e; if (!known) return;
      for (let i = 1; i < 5; i++) { const t = i / 5, u = 1 - t, x = (u ** 3 + 3 * u * u * t) * a.x + (3 * u * t * t + t ** 3) * b.x, y = u ** 3 * a.y + (3 * u * u * t + 3 * u * t * t) * m + t ** 3 * b.y, s = b.x > a.x; leaf(x, y, s ? -70 : -110, i % 2 ? CUT.green : CUT.blue, e, .72); leaf(x, y, s ? 20 : 160, i % 2 ? CUT.blue : CUT.green, e, .72); }
    };
    for (const n of all) for (const k of n.kids) limb(n, k, [0, 12, 9, 7, 5][k.d] || 4, !!k.id, k.id);
    const kin = [], fam = kinOf(tree), dad = all.find(n => n.id === "pf"), add = (id, x, y, from, w = 6) => { const k = {id, d:0, sib:true, x, y, kids:[]}; kin.push(k); limb(from, k, w, true); return k; };
    fam.sibs.forEach((id, i) => add(id, (i % 2 ? 1 : -1) * 142 * (1 + (i >> 1)), 26, {x:0, y:78}, 7));
    if (fam.wife && dad) { const w = add(fam.wife, dad.x - 142, dad.y - 4, dad); fam.half.forEach((id, i) => add(id, w.x + (i - (fam.half.length - 1) / 2) * 112, -4, {x:w.x, y:w.y + 36})); }
    const mum = all.find(n => n.id === "pm"); if (fam.husband && mum) add(fam.husband, mum.x + 142, mum.y - 4, mum);
    /* the flowers: whole paper for a record, thinner paper for weaker evidence */
    for (const n of [...all, ...kin]) {
      const r = n.sib ? 40 : rad(n.d);
      if (!n.id) { el("circle", {cx:n.x, cy:n.y, r:r - 5, class:"hole"}, g); continue; }
      const p = P[n.id], c = cell(n, g), petals = r > 36 ? 14 : 11, colour = n.sib ? CUT.blue : [CUT.gold, CUT.red, paper, CUT.blue, CUT.red, CUT.gold, CUT.blue, CUT.green, CUT.red][n.d] || CUT.gold;
      const e = el("g", {class:"petals"}, c); el("circle", {cx:n.x, cy:n.y, r:r * 1.25, fill:"transparent"}, e);
      for (let i = 0; i < petals; i++) el("circle", {cx:(n.x + Math.cos(i / petals * 6.2832) * r).toFixed(1), cy:(n.y + Math.sin(i / petals * 6.2832) * r).toFixed(1), r:(r * .25).toFixed(1), fill:STATUS[p.st].lv > 1 ? "none" : colour, "fill-opacity":p.st === "prob" ? .45 : 1, stroke:STATUS[p.st].lv ? colour : "none", "stroke-width":1.5}, e);
      const weak = STATUS[p.st].lv > 1; el("circle", {cx:n.x, cy:n.y, r, fill:weak ? CUT.dark : paper, class:"disc"}, c); el("circle", {cx:n.x, cy:n.y, r:r - 4, class:"rim" + (weak ? " weak" : "")}, c);
      if (p.photo) {   /* the face fills the flower and the name goes on a paper band */
        face(p, n.x, n.y, r - 3, c); const w = p.n.length * 6.6 + 14; el("rect", {x:n.x - w / 2, y:n.y + r * .62, width:w, height:20, rx:3, fill:paper, stroke:CUT.dark, "stroke-width":1.5}, c);
        write(c, {l:[p.n], yr:"", fs:13.5}, `translate(${n.x} ${n.y + r * .62 + 10})`); continue;
      }
      const lab = label({...p, yr:""}, r * 1.48, r * 1.1, n.d ? 17 : n.sib ? 16 : 23); if (lab) { write(c, lab, `translate(${n.x} ${n.y})`); if (weak) c.classList.add("weak"); }
    }
    box = {x:-half - 66, y:T - 66, w:W + 132, h:H + 132};
  }
  function fit(glide){
    const W = innerWidth, H = innerHeight, m = phone() ? {t:70, b:130, s:10} : {t:S.kind === "sky" ? 72 : 62, b:76, s:34};
    let k = Math.min((W - 2 * m.s) / box.w, (H - m.t - m.b) / box.h, 1.5);
    let x = W / 2 - (box.x + box.w / 2) * k, y = m.t + (H - m.t - m.b - box.h * k) / 2 - box.y * k;
    if (S.kind === "ped") { k = Math.max(k, phone() ? .62 : .72); const [r] = [cells[S.root].querySelector("rect")]; x = m.s; y = H / 2 - (+r.getAttribute("y") + 28) * k; if (box.h * k < H - m.t - m.b) y = m.t + (H - m.t - m.b - box.h * k) / 2; }
    pz.home = k;
    if (phone() && !glide && S.kind !== "ped" && k < .5) { k = .5; x = W / 2 - (box.x + box.w / 2) * .12; y = S.kind === "sky" ? H / 2 - 40 : H - 330; }   /* start close enough to read */
    (glide ? pz.go : pz.set)(k, x, y);
  }
  function render(keep){
    g.innerHTML = ""; cells = {}; lines = {}; svg.dataset.kind = document.body.dataset.chart = S.kind; $("#skyKey").hidden = S.kind !== "sky";
    const defs = el("defs", {}, g);
    for (const q in QUARTER) { const h = el("pattern", {id:"h-" + q, patternUnits:"userSpaceOnUse", width:6, height:6, patternTransform:"rotate(45)"}, defs); el("rect", {width:6, height:6, fill:"#fcfcf7"}, h); el("rect", {width:2.2, height:6, fill:QUARTER[q]}, h); }
    const t = grow(S.root, 0); ({fan, ped:pedigree, sky, cut})[S.kind](t);
    FT.markSelected(S.sel); keep || fit();
    const b = $("#gens"); if (b && view === "tree") b.firstElementChild.textContent = Math.max(...flat(t).map(n => n.d)) + " generations";
  }
  FT.markSelected = id => { S.sel = id; for (const i in cells) cells[i].classList.toggle("sel", i === id); };
  FT.centreOn = id => { S.root = id; render(); };
  FT.showInTree = id => {
    const need = Math.max(...lineage(id).map(x => STATUS[P[x].st].lv));
    if (need > S.level) S.level = need;
    if (GEN[id] > gens()) S.gens = S.cutGens = 9;
    if (!lineage(id).includes(S.root) || P[id].sib) S.root = "root";
    render(true); fit(); FT.markSelected(id);
    const b = cells[id].firstElementChild.getBBox(), k = Math.max(pz.home * (phone() ? 2.6 : 1.5), pz.k);
    pz.go(k, innerWidth / 2 - (b.x + b.width / 2) * k, innerHeight / 2 - (b.y + b.height / 2) * k);
  };
  const of = e => e.target.closest(".cell")?.dataset.id;
  svg.addEventListener("click", e => { const id = of(e); if (id && !pz.moved) openPerson(id); });
  svg.addEventListener("keydown", e => { const id = of(e); if (id && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openPerson(id); } });
  svg.addEventListener("pointermove", e => {
    const id = of(e); if (!id || e.pointerType === "touch" || svg.classList.contains("drag")) return hideTip();
    const p = P[id], up = new Set(lineage(id)); for (const i in cells) cells[i].classList.toggle("up", i !== id && i !== S.root && up.has(i)); for (const i in lines) lines[i].classList.toggle("up", up.has(i));
    showTip(e, `${esc(p.n)}<small>${esc(p.fate ? "" : p.living ? "Living" : [p.yr, p.st === "doc" ? "" : STATUS[p.st].label].filter(Boolean).join(" · "))}</small>`);
  });
  svg.addEventListener("pointerleave", () => { hideTip(); for (const m of [cells, lines]) for (const i in m) m[i].classList.remove("up"); });

  document.querySelectorAll("#skyKey path").forEach((e, i) => e.setAttribute("d", star(14, 14, [13, 8.5, 6][i])));

  setup.tree = {
    ctl:() => `<button class="pill" id="gens"><span>9 generations</span>${icon("chev").replace("<svg", '<svg class="chev"')}</button>
      <button class="pill" id="proof"><span>Evidence</span>${icon("chev").replace("<svg", '<svg class="chev"')}</button>
      <button class="pill" id="kind"><span>${KINDS[S.kind]}</span>${icon("chev").replace("<svg", '<svg class="chev"')}</button>${zoomCtl}
      <button class="pill round fs" id="full" aria-label="Full screen">${icon("full")}</button>`,
    show:() => render(),
    click:b => {
      if (b.dataset.z) return +b.dataset.z ? pz.at(+b.dataset.z, undefined, undefined, true) : fit(true);
      if (b.id === "gens") openMenu(b, [3,4,5,6,7,8,9].map(n => ({t:n === 9 ? "All generations" : n + " generations", v:n, on:gens() === n})), i => { S[S.kind === "cut" ? "cutGens" : "gens"] = i.v; render(); });
      if (b.id === "proof") openMenu(b, LEVELS.map(l => ({...l, on:l.v === S.level})), i => { S.level = i.v; if (!lineage(S.root).every(shown)) S.root = "root"; render(); });
      if (b.id === "kind") openMenu(b, Object.keys(KINDS).map(v => ({t:KINDS[v], v, on:v === S.kind})), i => { S.kind = i.v; b.firstElementChild.textContent = i.t; render(); });
      if (b.id === "full") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };
  addEventListener("resize", () => { glide(); if (view === "tree") fit(); });
}
