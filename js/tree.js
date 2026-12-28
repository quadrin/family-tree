/* The chart: a star atlas (the one that opens first), a 210 degree fan, a pedigree or a paper-cut. */
{
  const svg = $("#tree"), g = svg.firstElementChild;
  const S = {root:"root", kind:"sky", level:2, gens:9, cutGens:4, sel:null, ext:false, open:null};
  const KINDS = {sky:"Star atlas", fan:"Fan chart", ped:"Pedigree", cut:"Paper-cut"};
  const gens = () => S.kind === "cut" ? S.cutGens : S.gens;
  const kinOf = tree => tree.id === "root" ? KIN : {sibs:[], half:[]};
  const LEVELS = [{v:1, t:"Documented and probable"}, {v:2, t:"Include possible"}, {v:3, t:"Include hypotheses"}];
  const pz = panZoom(svg, {onChange:v => { drift(v); if (walking && deep && !spin) { pose("keep"); clearTimeout(calm); calm = setTimeout(() => walking && deep && !spin && pose(), 140); } const b = document.querySelector("#ctl .pc"); if (b && view === "tree") b.textContent = Math.round(v.k / v.home * 100) + "%"; }});
  let box = {x:-700, y:-700, w:1400, h:900}, cells = {}, lines = {}, bonds = {};

  /* the night turns a little with the person who walks around the atlas */
  const turn = {a:0, b:0}, drift = v => FT.night?.move({k:v.k, x:v.x - turn.a * 5000, y:v.y + turn.b * 5000});
  let deep = null, walking = false, calm = 0;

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
  /* The twelve tribes and their Hebrew months. The order is the order of the camp in Numbers 2: the first camp has Nisan. They mark the year. They say nothing about a person. */
  const SIGNS = [["judah","יהודה","ניסן","Judah, the lion","Nisan"],["issachar","יששכר","אייר","Issachar, the camel","Iyar"],["zebulun","זבולן","סיון","Zebulun, the ship","Sivan"],["reuben","ראובן","תמוז","Reuben, the mandrakes","Tammuz"],["simeon","שמעון","אב","Simeon, the city of Shechem","Av"],["gad","גד","אלול","Gad, the camp","Elul"],["ephraim","אפרים","תשרי","Ephraim, the ox","Tishri"],["manasseh","מנשה","חשון","Manasseh, the wild ox","Cheshvan"],["benjamin","בנימין","כסלו","Benjamin, the wolf","Kislev"],["dan","דן","טבת","Dan, the snake","Tevet"],["asher","אשר","שבט","Asher, the palm","Shevat"],["naphtali","נפתלי","אדר","Naphtali, the deer","Adar"]];
  /* Nobody is in the centre. Every line of the family has its own part of the ring, and the lines meet where families married.
     The places come from a small, fixed simulation: linked people pull together, all people push apart, the middle stays open. */
  const ORDER = ["khar","vor","self","gold","gal","iasiM","war","mie"], seats = {};
  function settle(every, links, R, hole){
    const key = every.map(n => n.id).join() + "|" + Math.round(R) + "|" + Math.round(hole); if (seats[key]) return seats[key];
    const steps = 900, by = {}; for (const n of every) (by[P[n.id].line] ??= []).push(n); const got = ORDER.filter(l => by[l]), need = l => by[l].length ** .85 + (l === "self" ? 4.500 : 1.2), W = got.reduce((s, l) => s + need(l), 0); let a = 2.55;
    const near = new Map(every.map(n => [n, 0])); { const seen = new Set(), q = every.filter(n => P[n.id].line === "self"); (q.length ? q : [every[0]]).forEach(n => seen.add(n)); const go = [...seen]; while (go.length) { const n = go.shift(); for (const [u, v] of links) for (const [x, y] of [[u, v], [v, u]]) if (x === n && !seen.has(y)) { seen.add(y); near.set(y, near.get(n) + 1); go.push(y); } } }
    for (const l of got) { const w = need(l) / W * Math.PI * 2, list = by[l], d0 = Math.min(...list.map(n => near.get(n))), d1 = Math.max(...list.map(n => near.get(n)));
      list.forEach((n, i) => { n.t = a + w / 2; n.w = w; const q = a + w * (i + .5) / list.length, r = hole + 70 + (R - hole - 130) * (d1 > d0 ? (near.get(n) - d0) / (d1 - d0) : .5); n.x = Math.cos(q) * r; n.y = Math.sin(q) * r; }); a += w; }
    const HOME = {pf:[-.28,-.27], pm:[.04,-.28], root:[-.10,-.18], simonK:[-.09,-.45], josephK:[-.10,-.70], nora:[-.5,-.72], elenaKJ:[-.35,-.6], rainierKJ:[-.55,-.52], aaronD:[.10,-.515], chajeK:[-.72,-.35], pff:[-.61,-.395]};
    /* flat() lists children before parents. Walking it backwards lets each parent
       set an outer limit for its child. Reserve room for the younger generations
       inside that limit, even on the longest branch. */
    const edge = .93 * R, depth = Math.max(1, ...every.map(n => n.d));
    const gap = Math.min(.08 * R, (edge - hole) / depth);
    function spaceGenerations(weight){
      for (let i = every.length - 1; i >= 0; i--) {
        const n = every[i], home = HOME[n.id];
        if (home) { n.x = home[0] * R; n.y = home[1] * R; }
        const r = Math.hypot(n.x, n.y);
        let limit = edge;
        for (const p of n.kids) limit = Math.min(limit, Math.hypot(p.x, p.y) - gap);
        const target = Math.max(hole + n.d * gap, Math.min(r, limit));
        if (!r) { n.x = target; continue; }
        const scale = 1 + weight * (target / r - 1);
        n.x *= scale; n.y *= scale;
      }
    }
    const N = every.length, X = new Float64Array(N), Y = new Float64Array(N), at = new Map(every.map((n, i) => [n, i])), own = every.map(n => P[n.id].line === "self"), pairs = links.map(([u, v]) => [at.get(u), at.get(v)]);
    for (let step = 0; step < steps; step++) {
      const cool = 1 - step / steps; X.fill(0); Y.fill(0);
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const A = every[i], B = every[j], dx = A.x - B.x || .1, dy = (A.y - B.y) * 1.45, d2 = dx * dx + dy * dy, d = Math.sqrt(d2), f = Math.min(9, (own[i] && own[j] ? 27000 : 15000) / d2) * (d < 260 ? 1 : .25); X[i] += dx / d * f; Y[i] += dy / d * f; X[j] -= dx / d * f; Y[j] -= dy / d * f; }
      for (const [i, j] of pairs) { const u = every[i], v = every[j], dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy) || 1, f = (d - (own[i] && own[j] ? 135 : 88)) * .035; X[i] += dx / d * f; Y[i] += dy / d * f; X[j] -= dx / d * f; Y[j] -= dy / d * f; }
      /* a star stays off the lines of other people */
      for (const [a, b] of pairs) { const u = every[a], v = every[b], W = v.x - u.x, H = v.y - u.y, L = W * W + H * H || 1; for (let i = 0; i < N; i++) { if (i === a || i === b) continue; const n = every[i], t = ((n.x - u.x) * W + (n.y - u.y) * H) / L; if (t < .05 || t > .95) continue; const dx = n.x - u.x - t * W, dy = n.y - u.y - t * H; if (Math.abs(dx) > 34 || Math.abs(dy) > 34) continue; const d = Math.hypot(dx, dy) || 1; if (d < 34) { const f = (34 - d) * .11; X[i] += dx / d * f; Y[i] += dy / d * f; } } }
      every.forEach((n, i) => {
        let q = Math.atan2(n.y, n.x), e = n.t - q; e = Math.atan2(Math.sin(e), Math.cos(e)); const over = Math.max(0, Math.abs(e) - n.w * .36) * Math.sign(e), r = Math.hypot(n.x, n.y) || 1;
        X[i] += -Math.sin(q) * over * 7; Y[i] += Math.cos(q) * over * 7; const push = Math.max(0, hole + 26 - r) * .16 - Math.max(0, r - R + 52) * .3; X[i] += n.x / r * push; Y[i] += n.y / r * push;
        const m = Math.hypot(X[i], Y[i]), c = Math.min(1, (3 + 11 * cool) / (m || 1)) * (.35 + .65 * cool); n.x += X[i] * c; n.y += Y[i] * c;
      });
      /* Let the branches spread first. Phase in the gap so stars can slide past
         nearby links, then enforce it fully for the last quarter of the run. */
      if (step >= steps / 2) spaceGenerations(Math.min(1, (step + 1 - steps / 2) / (steps / 4)));
    }
    return seats[key] = Object.fromEntries(every.map(n => [n.id, [n.x, n.y]]));
  }
  /* center and size of each figure, as parts of R. Each one stays inside its own twelfth of the sky. */
  const SPOT = {judah:[-0.198,-0.739,0.31], issachar:[0.198,-0.739,0.31], zebulun:[0.541,-0.541,0.31], reuben:[0.739,-0.198,0.3], simeon:[0.739,0.198,0.29], gad:[0.541,0.541,0.31], ephraim:[0.198,0.739,0.24], manasseh:[-0.198,0.739,0.25], benjamin:[-0.541,0.541,0.31], dan:[-0.739,0.198,0.29], asher:[-0.739,-0.198,0.3], naphtali:[-0.541,-0.541,0.33]};
  /* the Mona Lisa of the Galilee, large, with its name and where it comes from */
  const big = document.body.appendChild(document.createElement("dialog")); big.id = "figure"; big.addEventListener("click", () => big.close());
  const figure = (f, name) => { big.innerHTML = `<img src="${SIGN_ART.stone[f]}" alt=""><h2>${name}</h2><p>From the Dionysus floor of a Roman house at Sepphoris</p><p class="by">${SIGN_CREDIT[f]}</p><button class="btn">Close</button>`; big.showModal(); };
  /* The twelve emblems are only a picture behind the stars: a click on one does nothing. */
  const placed = (f, x, y, z, name) => { const opens = f === "mona", e = el("image", {href:SIGN_ART.tone[f], x:x - z / 2, y:y - z / 2, width:z, height:z, class:opens ? "fig" : "fig sign", ...(opens && {tabindex:0, role:"button", "aria-label":name + ", see it larger"})}, g); e.innerHTML = `<title>${name}</title>`; if (!opens) return;
    e.addEventListener("click", () => pz.moved || figure(f, name)); e.addEventListener("keydown", v => { if (v.key === "Enter" || v.key === " ") { v.preventDefault(); figure(f, name); } }); };
  /* the rim: each tribe and its Hebrew month in Rashi script, between two thin lines */
  function rim(r0, r1, u){
    const e = el("g", {class:"brass", "aria-hidden":true}, g), at = (r, a) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`, disc = r => `M${r} 0A${r} ${r} 0 1 1 ${-r} 0A${r} ${r} 0 1 1 ${r} 0Z`, mid = (r0 + r1) / 2;
    el("path", {d:disc(r1) + disc(r0), class:"band0", "fill-rule":"evenodd"}, e);
    for (const r of [r1 - 6 * u, r0 + 6 * u]) el("circle", {r, "stroke-width":1.2 * u}, e);
    SIGNS.forEach(([, name, month, tribe, moon], i) => {
      /* The letters follow the curve. In the lower half they face the other way, so that no word is upside down. */
      const deg = i * 30 - 105, a = deg * RAD, b = (deg - 15) * RAD, low = Math.sin(a) > 0, s = 36 * u / 1000, word = [...[...name].map(c => [...RASHI[c], "letter"]), [420], ...[...month].map(c => [...RASHI[c], "letter month"])], long = word.reduce((n, [w]) => n + w * s, 0), side = low ? 1 : -1; let go = -long / 2;
      for (const [w, d, c] of word) { const q = a + side * (go + w * s / 2) / mid; go += w * s; if (d) el("path", {d, class:c, transform:`translate(${at(mid, q)}) rotate(${(q / RAD + (low ? 270 : 90)).toFixed(2)}) scale(${s.toFixed(5)}) translate(${-w / 2} 330)`}, e); }
      el("path", {d:`M${at(mid, a - long / 2 / mid)}A${mid} ${mid} 0 0 1 ${at(mid, a + long / 2 / mid)}`, class:"word", "stroke-width":36 * u}, e).innerHTML = `<title>${tribe} · ${moon}</title>`;
      el("circle", {cx:Math.cos(b) * mid, cy:Math.sin(b) * mid, r:4 * u, class:"stud"}, e);
    });
  }
  function sky(tree){
    const all = flat(tree), kin = [], fam = kinOf(tree), find = id => every.find(n => n.id === id), add = id => { if (id) kin.push({id, d:0, kids:[]}); }; [...fam.sibs, ...fam.half, fam.wife, fam.husband].forEach(add);
    const every = [...all, ...kin], links = [], tie = (u, v) => u && v && links.push([u, v]);
    for (const n of all) for (const k of n.kids) tie(n, k);
    for (const id of [...fam.sibs, ...fam.half]) { tie(find(id), find(P[id].f)); tie(find(id), find(P[id].m)); } if (fam.wife) tie(find(fam.wife), find("pf")); if (fam.husband) tie(find(fam.husband), find("pm"));
    const R = Math.max(300, 640 * Math.sqrt(every.length / 86)), hole = R * .2, u = R / 640, out = R + 14 + 58 * u, at = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
    const where = settle(every, links, R, hole); for (const n of every) [n.x, n.y] = where[n.id];
    const ring = (r, c) => el("circle", {r, class:c}, g);
    ring(R + 14, "dome"); ring(R + 5, "rimline"); rim(R + 14, out, u);
    /* the emblems of the twelve tribes, behind the stars */
    SIGNS.forEach(([f, , , tribe, moon]) => { if (!SPOT[f]) return; const [x, y, z] = SPOT[f].map(v => v * R); placed(f, x, y, z, `${tribe} · ${moon}`); });
    for (let i = 1; i < 5; i++) ring(hole + (R - hole) * i / 5, "grid"); ring(hole, "grid");
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, [x0, y0] = at(hole, a), [x, y] = at(R + 5, a); el("path", {d:`M${x0} ${y0}L${x} ${y}`, class:"spoke"}, g); }
    /* her own place, outside the wheel */
    const wheel = [...g.children].filter(e => e.tagName !== "defs"), c = R * .97, v = R * .87, z = R * .3, mid = `translate(${c} ${v})`; ring(z * .54, "field").setAttribute("transform", mid); placed("mona", c, v, z, "Mona Lisa of the Galilee"); ring(z * .5, "rimline").setAttribute("transform", mid);
    const hers = el("g", {class:"hers"}, g); hers.append(...[...g.children].filter(e => e !== hers && e.tagName !== "defs" && !wheel.includes(e)));
    const tube = el("g", {class:"tube", "aria-hidden":true}, g), front = el("g", {}, g); front.append(...wheel); g.append(hers);
    const col = n => skyColour(n.id), web = el("g", {}, g), segs = [], ties = []; bonds = {};
    for (const [u, v] of links) { segs.push([u.x, u.y, v.x, v.y]); const weak = STATUS[P[u.id].st].lv > STATUS[P[v.id].st].lv ? u : v, far = P[u.id].line === "self" ? v : u, e = el("path", {d:`M${u.x} ${u.y}L${v.x} ${v.y}`, stroke:col(P[u.id].line === P[v.id].line ? u : far), class:"web " + P[weak.id].st}, web); ties.push([e, u, v, far]); (bonds[u.id] ??= []).push([e, v.id]); (bonds[v.id] ??= []).push([e, u.id]); }
    const size = n => MAG[P[n.id].st], F = () => 21, stars = every.map(n => { const r = size(n) + 2; return [n.x - r, n.y - r, n.x + r, n.y + r]; }), words = [], first = n => P[n.id].n.split(" ")[0];
    /* the best place for a name: clear of names first, then of stars, then of lines */
    const hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const through = ([x0, y0, x1, y1], [a, b, c, d]) => { let t0 = 0, t1 = 1; for (const [p, q, lo, hi] of [[a, c - a, x0, x1], [b, d - b, y0, y1]]) { if (Math.abs(q) < 1e-6) { if (p < lo || p > hi) return 0; continue; } const u = (lo - p) / q, v = (hi - p) / q; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t1 > t0 ? (t1 - t0) * Math.hypot(c - a, d - b) : 0; };
    const place = n => { const r = size(n), t = first(n), w = t.length * F(n) * .5, h = F(n) * .95; let best;
      for (const [ox, oy, a] of [[r + 5, 0, "start"], [-r - 5, 0, "end"], [0, r + h / 2 + 2, "middle"], [0, -r - h / 2 - 2, "middle"], [r * .8, r * .6 + h / 2, "start"], [r * .8, -r * .6 - h / 2, "start"], [-r * .8, r * .6 + h / 2, "end"], [-r * .8, -r * .6 - h / 2, "end"]]) {
        const x = n.x + ox, X = x - (a === "end" ? w : a === "middle" ? w / 2 : 0), Y = n.y + oy - h / 2, b = [X, Y, X + w, Y + h], edge = Math.max(...[[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].map(c => Math.hypot(...c))) - R;
        const cost = words.reduce((s, o) => s + hit(b, o) * 9, 0) + stars.reduce((s, o) => s + hit(b, o) * 4, 0) + segs.reduce((s, o) => s + through(b, o), 0) * 3 + Math.max(0, edge) * 60 + (ox && Math.abs(oy) > 1 ? 3 : 0); if (!best || cost < best.cost) best = {cost, b, x, y:Y, a, t};
      } words.push(best.b); return best; };
    const spots = new Map(every.map(n => [n, place(n)])); for (let k = 0; k < 2; k++) for (const n of every) { words.splice(words.indexOf(spots.get(n).b), 1); spots.set(n, place(n)); }
    every.forEach(n => {
      const p = P[n.id], c = cell(n, g), r = size(n), s = spots.get(n); c.style.setProperty("--d", 1 + (GEN[n.id] || 0) * .5);
      p.st === "hyp" ? el("circle", {cx:n.x, cy:n.y, r, class:"idea", stroke:col(n)}, c) : el("path", {d:star(n.x, n.y, r), fill:col(n)}, c); el("circle", {cx:n.x, cy:n.y, r:Math.max(20, r), class:"halo"}, c);
      el("text", {x:s.x.toFixed(1), y:(s.y + F(n) * .74).toFixed(1), "font-size":F(n), style:`text-anchor:${s.a}`}, c).textContent = s.t;
    });
    const small = S.ext ? knots({every, stars, words, segs, R}) : [];
    box = {x:-out - 4, y:-out - 4, w:2 * out + 8, h:2 * out + 8};
    /* what the side view needs: how far back each star is, and the empty rings behind the wheel */
    const back = n => S.root === "root" ? GEN[n.id] : n.d, most = Math.max(1, ...every.map(back)), gap = Math.min(300, 1400 / most), note = t => { const e = el("text", {class:"depth"}, tube); e.textContent = t; return e; };
    deep = {R:R + 14, out, most, gap, long:most * gap, front, hers, tube, ties, small, stars:every.map(n => ({n, z:back(n) * gap, e:cells[n.id], b:spots.get(n).b, r:size(n), far:back(n), text:cells[n.id].querySelector("text"), slot:0})).sort((p, q) => p.far - q.far),
      rings:Array.from({length:most}, (_, i) => el("path", {class:"hoop"}, tube)).reverse(), rails:Array.from({length:12}, () => el("path", {class:"spoke"}, tube)), near:note("This generation"), last:note(`${["", "One generation", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][most] || most}${most > 1 ? " generations" : ""} back`)};
  }

  /* ---------- the extended family: each family of relatives is a small constellation beside its ancestor, and it opens into a chart of its own ---------- */
  let heart = null, lay = {}, nest = null;   /* heart: the person an opened family starts from. lay: how an opened family is fitted to the window */
  /* every relative hangs on one direct ancestor. */
  function groups(){
    const key = S.level + "|" + S.gens; if (nest?.key === key) return nest;
    const up = {}, of = {}, kids = {}, list = {}, inn = i => shown(i) && GEN[i] <= gens();
    const held = i => inn(i) && (!EXT.has(i) || held(STEP[i]));   /* a relative needs a visible path back to a visible ancestor */
    for (const i of EXT) if (held(i)) { const c = STEP[i]; up[i] = c; (kids[c] ??= []).push(i); }
    const find = i => { if (of[i]) return of[i]; const c = up[i]; return of[i] = !EXT.has(c) ? c : find(c); };
    for (const i in up) (list[find(i)] ??= []).push(i);
    return nest = {key, up, of, kids, list};
  }
  const holds = id => EXT.has(id) ? groups().of[id] ?? null : null;
  const link = (i, c) => { const p = P[i]; if (grandparents(P[c]).includes(i)) return "grandparent"; if (P[c].uncles?.includes(i)) return "uncle"; return p.f === c || p.m === c ? "kid" : grandparents(p).includes(c) ? "grand" : p.ggp === c ? "greatGrand" : (WED[i] || []).includes(c) ? "wed" : "sib"; };
  const poss = n => n + (/s$/.test(n) ? "’" : "’s");
  const groupName = k => poss(P[k].n) + " family";
  const crumb = (t, s) => { const c = $("#crumb"); c.hidden = !t; if (t) { c.querySelector("b").textContent = t; c.querySelector("small").textContent = s; } };
  const kin = (n, w = "relative") => `${n} ${w}${n === 1 ? "" : "s"}`;
  function starCell(id, x, y, r, F, text, at = {}){
    const c = cell({id, d:0, kids:[]}, g); c.style.setProperty("--d", 1);
    P[id].st === "hyp" ? el("circle", {cx:x, cy:y, r, class:"idea", stroke:skyColour(id)}, c) : el("path", {d:star(x, y, r), fill:skyColour(id)}, c);
    el("circle", {cx:x, cy:y, r:Math.max(F * .75, r + 3), class:"halo"}, c);
    if (text) { const t = el("text", {x:x + r + 6, y:y + F * .33, "font-size":F, style:"text-anchor:start", ...at}, c); t.textContent = text; }
    return c;
  }
  const bind = (a, b, e) => { (bonds[a] ??= []).push([e, b]); (bonds[b] ??= []).push([e, a]); };
  function openable(e, name, act){
    e.setAttribute("tabindex", 0); e.setAttribute("role", "button"); e.setAttribute("aria-label", name + ". Open");
    e.addEventListener("click", () => pz.moved || act()); e.addEventListener("keydown", v => { if (v.key === "Enter" || v.key === " ") { v.preventDefault(); act(); } });
  }
  /* go closer first, then open */
  function enter(k, from){ hideTip(); const show = () => { S.open = k; render(); $("#crumb button").focus({preventScroll:true}); }; if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) return show(); const {x, y, r} = from;
    const z = Math.min(innerWidth, innerHeight) / (2.6 * r); pz.go(z, innerWidth / 2 - x * z, innerHeight / 2 - y * z); svg.classList.add("leaving"); setTimeout(() => { svg.classList.remove("leaving"); if (view === "tree" && S.kind === "sky" && S.ext && !S.open) show(); }, 380); }
  const leave = () => { const k = S.open; S.open = null; render(); g.querySelector(`[data-knot="${k}"]`)?.focus({preventScroll:true}); };

  /* A small picture of one family: the founder is in the middle, each step outwards is one link further away. */
  function mini(root, kids, rad){
    const out = [], w = i => (kids[i] || []).reduce((s, k) => s + w(k), 0) || 1, deepest = i => 1 + Math.max(0, ...(kids[i] || []).map(deepest)), D = Math.max(1, deepest(root) - 1);
    (function go(i, a0, a1, d, from){ const a = (a0 + a1) / 2, r = d ? rad * (.3 + .7 * d / D) * (.9 + .16 * chance(i)) : 0, me = {i, x:Math.cos(a) * r, y:Math.sin(a) * r, from}; out.push(me); let q = a0; const all = w(i); for (const k of kids[i] || []) { const b = q + (a1 - a0) * w(k) / all; go(k, q, b, d + 1, me); q = b; } })(root, chance(root) * 6, chance(root) * 6 + Math.PI * 2, 0, null);
    return out;
  }
  /* The ancestors stay where they are, and each family of relatives is a small constellation beside its ancestor */
  function knots({every, stars, words, segs, R}){
    const {list, kids} = groups(), at = Object.fromEntries(every.map(n => [n.id, n])), done = [], G = el("g", {class:"knots"}, g); g.insertBefore(G, g.querySelector(".cell"));
    const seg = (x, y, [a, b, c, d]) => { const W = c - a, H = d - b, t = Math.max(0, Math.min(1, ((x - a) * W + (y - b) * H) / (W * W + H * H || 1))); return Math.hypot(x - a - t * W, y - b - t * H); };
    const rect = (x, y, [a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d));
    const order = Object.keys(list).sort((a, b) => list[b].length - list[a].length);
    for (const k of order) {
      const n = list[k].length, home = at[k]; if (!home) continue;
      const rad = 9 + 5.4 * Math.sqrt(n), near = 14; let best = null;
      for (let d = near + rad + 8; d < near + rad + 200; d += 12) for (let q = 0; q < 40; q++) {
        const a = q * Math.PI / 20, x = home.x + Math.cos(a) * d, y = home.y + Math.sin(a) * d; let c = (d - near - rad) * .55 + Math.max(0, Math.hypot(x, y) + rad + 20 - R) * 30;
        const y1 = y + 9, r1 = rad + 13;
        for (const s of stars) c += Math.max(0, r1 + 4 - rect(x, y1, s)) * 5; for (const s of words) c += Math.max(0, r1 - rect(x, y1, s)) * 5;
        for (const s of segs) c += Math.max(0, r1 - 6 - seg(x, y1, s)) * 1.6;
        for (const o of done) c += Math.max(0, r1 + o.rad + 12 - Math.hypot(x - o.x, y1 - o.y - 9)) * 9;
        if (!best || c < best.c) best = {c, x, y};
      }
      const {x, y} = best, e = el("g", {class:"knot", "data-knot":k, transform:`translate(${x.toFixed(1)} ${y.toFixed(1)})`}, G), dx = home.x - x, dy = home.y - y, L = Math.hypot(dx, dy) || 1, colour = skyColour(list[k][0]);
      const flat = `M${dx / L * (rad + 3)} ${dy / L * (rad + 3)}L${dx - dx / L * (near + 2)} ${dy - dy / L * (near + 2)}`, stem = el("path", {class:"stem", stroke:colour, d:flat, transform:`translate(${x.toFixed(1)} ${y.toFixed(1)})`}); G.prepend(stem); done.push({k, x, y, rad, e, stem, flat, home, n:home});
      el("circle", {r:Math.max(34, rad + 5), class:"reach"}, e); el("circle", {r:rad + 5, class:"glow", fill:colour}, e);
      const m = mini(k, kids, rad), d = m.filter(o => o.from).map(o => `M${o.from.x.toFixed(1)} ${o.from.y.toFixed(1)}L${o.x.toFixed(1)} ${o.y.toFixed(1)}`).join(""); el("path", {d, class:"thread", stroke:colour}, e);
      el("path", {d:m.filter(o => o.i !== k).map(o => star(o.x, o.y, 3.1 + 1.4 * chance(o.i + "s"))).join(""), fill:colour, class:"motes"}, e);
      el("text", {y:rad + 21, class:"count"}, e).textContent = n;
      const name = groupName(k); openable(e, `${name}, ${kin(n)}`, () => enter(k, walking ? null : {x, y, r:rad}));
      e.addEventListener("pointermove", v => { if (v.pointerType === "touch" || svg.classList.contains("drag")) return; v.stopPropagation(); showTip(v, `<b>${esc(name)}</b><small>${kin(n)} · select to open</small>`); });
    }
    return done;
  }
  /* One family, opened: a column for each generation, or on a phone a list that steps in at each generation. */
  function family(k){
    const {list, kids} = groups(), root = k, n = list[k].length, inn = new Set(list[k]), narrow = phone(), F = 15, row = narrow ? 29 : 24, IN = 26, web = el("g", {}, g); heart = root; svg.classList.add("list");
    const olderRole = {uncle:"uncle", grandparent:"grandfather"};
    const detail = i => { const via = STEP[i], role = via && olderRole[link(i, via)]; return role ? poss(P[via].n.split(" ")[0]) + " " + (P[i].s === "F" && role === "grandfather" ? "grandmother" : role) : P[i].yr || ""; };
    const born = i => P[i].living ? "" : detail(i), long = i => (EXT.has(i) ? 14 : 18) + P[i].n.length * F * (EXT.has(i) ? .475 : .54) + (born(i) ? 9 + born(i).length * 5.9 : 0);
    const steps = {grandparent:-2, uncle:-1, kid:1, grand:2, greatGrand:3, wed:0, sib:0};
    const later = {grandparent:7, uncle:6, kid:3, grand:4, greatGrand:5, wed:0, sib:2}, below = i => (kids[i] || []).filter(x => inn.has(x)).map(x => [x, link(x, i)]);
    const next = i => { const l = below(i); if (i === root && childOf[root]) l.push([childOf[root], "kid"]); return l.sort((a, b) => later[a[1]] - later[b[1]] || (b[0] === childOf[root]) - (a[0] === childOf[root]) || elder(a[0], b[0])); };
    const pos = new Map(), free = {}, edges = []; let all = 0;
    const put = (i, col, r0) => {
      // Leave the intervening column clear when a relative links back to a grandparent.
      const skip = below(i).some(([, how]) => how === "grandparent");
      const r = narrow ? all++ : Math.max(r0, free[col] ?? 0, skip ? free[col - 1] || 0 : 0);
      if (skip && !narrow) free[col - 1] = r + 1;
      free[col] = r + 1; pos.set(i, {col, r});
      for (const [x, how] of next(i)) {
        edges.push([i, x, how]);
        const distance = steps[how];
        // Route a link over missing generations below the names in the intervening columns.
        let start = distance ? r : r + 1;
        for (let gap = 1; gap < distance; gap++) start = Math.max(start, free[col + gap] || 0);
        put(x, col + distance, start);
        // A later branch must leave room for this line through each skipped column.
        for (let gap = 1; gap < distance; gap++) free[col + gap] = pos.get(x).r + 1;
      }
    };
    put(root, 0, 0);
    const cols = [...new Set([...pos.values()].map(p => p.col))].sort((a, b) => a - b), X = {}; let x = 0; for (const c of cols) { X[c] = narrow ? Math.max(0, c) * IN : x; x += 46 + Math.max(...[...pos].filter(([, p]) => p.col === c).map(([i]) => long(i))); }
    const W = Math.max(...[...pos].map(([i, p]) => X[p.col] + long(i))), H = (Math.max(...[...pos.values()].map(p => p.r)) + 1) * row + 34;
    const at = i => { const p = pos.get(i); return [X[p.col], p.r * row]; }, line = (i, j, d, c = "") => bind(i, j, el("path", {d, stroke:skyColour(j), class:"web " + P[j].st + c}, web));
    if (!narrow) for (const c of cols) if (c) el("text", {x:X[c] - 6, y:-25, class:"gen"}, g).textContent = c < 0 ? "Earlier generation" : ["", "Children", "Grandchildren", "Great-grandchildren"][c] || up1(great(c - 2, "grandchildren"));
    for (const [i, j, how] of edges) { const [ax, ay] = at(i), [bx, by] = at(j);
      if (steps[how] < 0) {
        if (narrow) line(i, j, `M${ax - 5} ${ay + 5}H${bx - 10}V${by}H${bx - 5}`);
        else { const s = bx + long(j) + 6, t = ax - 20; line(i, j, `M${s} ${by}H${t}V${ay}H${ax}`); }
      } else if (how === "wed" || how === "sib") line(i, j, `M${ax} ${ay}C${ax - 13} ${ay} ${bx - 13} ${by} ${bx} ${by}`, " wed");
      else if (narrow) line(i, j, `M${ax} ${ay + 8}V${by - 7}Q${ax} ${by} ${ax + 7} ${by}H${bx}`);
      else { const t = steps[how] > 1 ? (X[pos.get(i).col + 1] ?? bx) - 32 : bx - 24, s = ax + long(i) + 6; line(i, j, ay === by ? `M${s} ${ay}H${bx}` : `M${s} ${ay}H${t - 7}Q${t} ${ay} ${t} ${ay + 7}V${by - 7}Q${t} ${by} ${t + 7} ${by}H${bx}`); } }
    for (const i of pos.keys()) { const [px, py] = at(i), big = !EXT.has(i), c = starCell(i, px, py, MAG[P[i].st] * (big ? .95 : .72), big ? F + 2 : F, P[i].n), t = c.querySelector("text"); c.prepend(el("rect", {x:px - 12, y:py - row / 2, width:long(i) + 12, height:row, class:"reach"})); c.classList.toggle("line", big); if (born(i)) el("tspan", {dx:7, "font-size":11.5, class:"yrs"}, t).textContent = born(i); }
    box = {x:-16, y:-40, w:W + 24, h:H + 20}; lay = {min:narrow ? .98 : .8};
    crumb(groupName(k), `${kin(n)} · ${relation(k)}`);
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
  /* Walk around the side. Each star sits as far back as its generation, on the line of sight from one seat. From that seat the picture is the flat atlas, exactly. */
  const EYE = 5000, SIDE = {a:57 * RAD, b:9 * RAD};
  function at3(x, y, z, {a, b} = turn){
    const f = 1 + z / EYE, c = deep.long / 2, X = x * f * Math.cos(a) + (z - c) * Math.sin(a), q = (z - c) * Math.cos(a) - x * f * Math.sin(a), p = EYE / (EYE + c + q * Math.cos(b) + y * f * Math.sin(b));
    return [X * p, (y * f * Math.cos(b) - q * Math.sin(b)) * p, p * f];
  }
  const hoop = (r, z, t) => Array.from({length:60}, (_, i) => at3(Math.cos(i * 6 * RAD) * r, Math.sin(i * 6 * RAD) * r, z, t));
  function pose(mode = "free"){   /* names: "free" finds the best places, "keep" only fades a name that is covered, "none" leaves them alone */
    const {a, b} = turn, flat0 = !a && !b, s = Math.min(1, Math.hypot(Math.sin(a), Math.sin(b))), n1 = v => v.toFixed(1), line = l => "M" + l.map(q => n1(q[0]) + " " + n1(q[1])).join("L");
    const {R, out, gap, long, most, front, hers, tube, ties, small:knot, stars, rings, rails, near, last} = deep, [e0, e1, s0, s1] = [[-out, 0], [out, 0], [0, -out], [0, out]].map(q => at3(...q, 0)), m = [(e1[0] - e0[0]) / 2 / out, (e1[1] - e0[1]) / 2 / out, (s1[0] - s0[0]) / 2 / out, (s1[1] - s0[1]) / 2 / out, (e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2];
    svg.classList.toggle("walk", !flat0); tube.style.opacity = Math.min(1, s * 2); for (const e of [front, hers]) flat0 ? e.removeAttribute("transform") : e.setAttribute("transform", `matrix(${m.map(v => +v.toFixed(5)).join(" ")})`);
    /* a small constellation is as far back as its ancestor */
    for (const o of knot) { const at = `translate(${n1(o.x)} ${n1(o.y)})`; if (flat0) { o.e.setAttribute("transform", at); o.stem.setAttribute("transform", at); o.stem.setAttribute("d", o.flat); continue; } const z = (S.root === "root" ? GEN[o.n.id] : o.n.d) * gap, p = at3(o.x, o.y, z); o.e.setAttribute("transform", `translate(${n1(p[0])} ${n1(p[1])}) scale(${p[2].toFixed(3)})`); o.stem.removeAttribute("transform"); o.stem.setAttribute("d", line([p, at3(o.home.x, o.home.y, z)])); }
    if (flat0) { for (const [e, u, v] of ties) { e.setAttribute("d", `M${u.x} ${u.y}L${v.x} ${v.y}`); e.removeAttribute("stroke-opacity"); } for (const t of stars) { t.e.removeAttribute("transform"); t.e.classList.remove("mute"); t.text.style.transform = ""; t.slot = 0; } return drift(pz); }
    rings.forEach((e, i) => e.setAttribute("d", line(hoop(R, (most - i) * gap)) + "Z"));
    rails.forEach((e, i) => { const x = Math.cos(i * 30 * RAD) * R, y = Math.sin(i * 30 * RAD) * R; e.setAttribute("d", line([at3(x, y, 0), at3(x, y, long)])); });
    const small = Math.max(1, Math.min(2, .5 / pz.k)), names = (1.2 * small) ** Math.min(1, s * 2), where = new Map(), kept = [];
    for (const t of stars) { const q = at3(t.n.x, t.n.y, t.z), k = t.k = q[2] * names; t.q = q; where.set(t.n, q); t.e.setAttribute("transform", `translate(${n1(q[0])} ${n1(q[1])}) scale(${k.toFixed(3)}) translate(${-t.n.x} ${-t.n.y})`); }
    for (const [e, u, v, far] of ties) { e.setAttribute("d", line([where.get(u), where.get(v)])); e.setAttribute("stroke-opacity", (1 - .35 * s * Math.min(1, (S.root === "root" ? GEN[far.id] : far.d) / most)).toFixed(2)); }
    /* a name keeps its place while that place is free, then tries the other sides of its star. If none is free, the nearer generation keeps its name. */
    if (mode !== "none") {
    const dots = stars.map(t => { const d = t.r * .55 * t.k; return [t.q[0] - d, t.q[1] - d, t.q[0] + d, t.q[1] + d, t]; }), meet = (c, o) => c[0] < o[2] && c[2] > o[0] && c[1] < o[3] && c[3] > o[1];
    const put = t => {
      const [x0, y0, x1, y1] = t.b, w = x1 - x0, h = y1 - y0, {x, y} = t.n, d = t.r + 5, slots = [[x0, y0], [x + d, y - h / 2], [x - d - w, y - h / 2], [x - w / 2, y + d], [x - w / 2, y - d - h]];
      const box = i => { const [X, Y] = slots[i], l = t.q[0] + (X - x) * t.k, m = t.q[1] + (Y - y) * t.k; return [l, m, l + w * t.k, m + h * t.k]; }, free = i => { const o = box(i); return !kept.some(c => meet(c, o)) && !dots.some(c => c[4] !== t && meet(c, o)); };
      const i = (mode === "keep" ? [t.slot] : [t.slot, 0, 1, 2, 3, 4]).find(free); t.e.classList.toggle("mute", i === undefined); if (i === undefined) return;
      kept.push(box(i)); t.slot = i; t.text.style.transform = i ? `translate(${n1(slots[i][0] - x0)}px,${n1(slots[i][1] - y0)}px)` : "";
    };
    const was = stars.map(t => t.e.classList.contains("mute")); stars.forEach((t, i) => was[i] || put(t)); stars.forEach((t, i) => was[i] && put(t));
    }
    for (const [e, z, r] of [[near, 0, out], [last, long, R]]) { const l = hoop(r, z), low = l.reduce((p, q) => q[1] > p[1] ? q : p); e.setAttribute("x", n1(low[0])); e.setAttribute("y", n1(low[1] + 40 + 6 * small)); e.setAttribute("font-size", n1(30 * Math.min(1.5, small))); }
    drift(pz);
  }
  /* the room that every angle needs, so that the zoom does not change while a person turns the sky */
  function room(){
    let w = 0, h = 0; for (const a of [0, 20, 40, 57, 70]) for (const [r, z] of [[deep.out, 0], [deep.R, deep.long]]) for (const [x, y] of hoop(r, z, {a:a * RAD, b:SIDE.b})) { w = Math.max(w, Math.abs(x)); h = Math.max(h, Math.abs(y)); }
    return {x:-w, y:-h - 6, w:2 * w, h:2 * h + 66};
  }
  let spin = 0, seat = null, aim = null;   /* seat: where the sky was before the walk. aim: where the hand wants it */
  const still = () => { cancelAnimationFrame(spin); spin = 0; aim = null; svg.classList.remove("swing"); };
  /* one movement: the turn, the zoom and the place all start, slow down and stop together. The names go out first and come back when the sky is still. */
  function swing(a, b, [k, x, y]){
    still(); const o = {...turn, k:pz.k, x:pz.x, y:pz.y}, far = Math.hypot(a - o.a, b - o.b), long = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 500 + 1100 * Math.min(1, far); let t0;
    svg.classList.add("swing");
    const step = t => {
      t0 ??= t; const u = Math.min(1, (t - t0) / long), e = u * u * u * (u * (6 * u - 15) + 10), to = (p, q) => p + (q - p) * e; turn.a = to(o.a, a); turn.b = to(o.b, b); pz.set(to(o.k, k), to(o.x, x), to(o.y, y));
      if (u < 1) { pose("none"); spin = requestAnimationFrame(step); } else { pose(); still(); }
    };
    spin = requestAnimationFrame(step);
  }
  /* the sky follows the hand with a little weight, then the names settle */
  function follow(){
    const near = aim && Math.hypot(aim.a - turn.a, aim.b - turn.b) < .002, g = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : .24; if (!aim) return;
    turn.a += (aim.a - turn.a) * (near ? 1 : g); turn.b += (aim.b - turn.b) * (near ? 1 : g);
    if (near && !svg.classList.contains("drag")) { still(); return pose(); } pose("keep"); spin = requestAnimationFrame(follow);
  }
  const told = () => { document.body.classList.toggle("walking", walking); const b = $("#walkBtn"), t = walking ? "Back to the front" : "Walk around the side"; b.setAttribute("aria-pressed", walking); b.setAttribute("aria-label", t); b.title = t; const k = $("#kinBtn"), w = S.ext ? (view === "places" ? "Show the original map" : "Show ancestors only") : "Show the extended family"; k.setAttribute("aria-pressed", S.ext); k.setAttribute("aria-label", w); k.title = w; };
  function walk(on){
    if (S.kind !== "sky" || !deep || on === walking) return; if (on && !(turn.a || turn.b)) seat = {k:pz.k, x:pz.x, y:pz.y, rest}; walking = on; look(null); hideTip(); told();
    pz.turn = on ? (dx, dy) => { const lim = (v, m) => Math.max(-m, Math.min(m, v)); if (!aim) { still(); aim = {...turn}; spin = requestAnimationFrame(follow); } aim.a = lim(aim.a - dx * .0052, 76 * RAD); aim.b = lim(aim.b + dy * .003, 32 * RAD); } : null;
    pz.drop = on ? () => { const q = aim || turn; if (Math.abs(q.a) < 11 * RAD && Math.abs(q.b) < 14 * RAD) walk(false); } : null;   /* near the front, it settles there */
    const to = on || !seat || !panel.hidden ? fit(true, true) : [seat.k, seat.x, seat.y]; if (!on && seat) rest = seat.rest;
    on ? swing(SIDE.a, SIDE.b, to) : swing(0, 0, to);
  }
  const kinBtn = $("#kinBtn"); kinBtn.addEventListener("click", () => FT.chart.extend(!S.ext));
  const stand = () => { still(); turn.a = turn.b = 0; walking = false; seat = pz.turn = pz.drop = null; svg.classList.remove("walk"); told(); };
  $("#walkBtn").addEventListener("click", () => walk(!walking)); $("#walk button").addEventListener("click", () => { walk(false); $("#walkBtn").focus({preventScroll:true}); });
  addEventListener("keydown", e => {
    if (!walking || view !== "tree" || e.metaKey || e.ctrlKey || e.altKey || !panel.hidden || !$("#sheet").hidden || !$("#palette").hidden || document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") return walk(false); const d = {ArrowLeft:[-30, 0], ArrowRight:[30, 0], ArrowUp:[0, -30], ArrowDown:[0, 30]}[e.key]; if (d) { e.preventDefault(); pz.turn(...d); }
  }, true);
  $("#crumb button").addEventListener("click", () => { closePanel(); leave(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && S.open && view === "tree" && ["#panel", "#palette", "#sheet", "#menu", "#viewer"].every(i => $(i).hidden)) leave(); }, true);
  /* the star atlas moves aside for an open panel, unless a person has moved the sky */
  let rest = true;
  const beside = () => S.kind === "sky" && !phone() && !panel.hidden ? panel.offsetWidth + 12 : 0;
  function aside(){
    if (view !== "tree" || S.kind !== "sky" || phone()) return; if ((rest && !lay.min) || walking) return fit(true);
    const n = beside() && S.sel && cells[S.sel]?.querySelector(".halo"); if (!n) return; const over = n.getAttribute("cx") * pz.k + pz.x - (innerWidth - beside() - 90); if (over > 0) pz.go(pz.k, pz.x - over, pz.y);
  }
  const flatBox = () => box;
  function fit(glide, ask){
    rest = true; const box = walking ? room() : flatBox();
    const W = innerWidth - beside(), H = innerHeight, m = phone() ? {t:66, b:walking ? 80 : 16, s:walking ? 22 : 10} : walking ? {t:18, b:78, s:18} : S.kind === "sky" ? {t:18, b:18, s:18} : {t:62, b:76, s:34};
    let k = Math.min((W - 2 * m.s) / box.w, (H - m.t - m.b) / box.h, 1.5);
    let x = W / 2 - (box.x + box.w / 2) * k, y = m.t + (H - m.t - m.b - box.h * k) / 2 - box.y * k;
    if (S.kind === "ped") { k = Math.max(k, phone() ? .62 : .72); const [r] = [cells[S.root].querySelector("rect")]; x = m.s; y = H / 2 - (+r.getAttribute("y") + 28) * k; if (box.h * k < H - m.t - m.b) y = m.t + (H - m.t - m.b - box.h * k) / 2; }
    if (lay.min) { const top = phone() ? 124 : 84, foot = 24, w = W - (phone() ? 20 : 48), h = H - top - foot; k = Math.min(1.35, Math.max(lay.min, Math.min(w / box.w, h / box.h))); x = (box.w * k < w ? (W - box.w * k) / 2 : phone() ? 10 : 24) - box.x * k; y = top + (box.h * k < h ? (h - box.h * k) / 2 : 0) - box.y * k; }   /* an opened family starts at a size that can be read */
    if (ask) { if (!walking) pz.home = k; return [k, x, y]; }
    if (walking) return (glide ? pz.go : pz.set)(k, x, y);
    pz.home = k;
    if (phone() && !glide && S.kind !== "ped" && !lay.min && k < .5) { k = .5; x = W / 2 - (box.x + box.w / 2) * .12; y = S.kind === "sky" ? H / 2 + 20 : H - 220; }   /* start close enough to read */
    (glide ? pz.go : pz.set)(k, x, y);
  }
  FT.skyNotes = () => S.kind === "sky" ? "The emblems of the twelve tribes of Israel mark the year. They say nothing about the tribe of any person here. The ring names each tribe and its Hebrew month in Rashi script. The order is the order of the camp in the Book of Numbers, chapter 2. To give each tribe a month in this order is one tradition; there are others. The pictures and their tribes are the ones in the mosaics, where each has its Hebrew name. Most agree with the banners in the Midrash (Bamidbar Rabbah 2:7). There, Issachar has the sun and moon, and Asher has an olive tree. The mosaics also show Levi, who is not in this ring. Clockwise from the top: " + SIGNS.map(([, , , tribe, moon]) => `${tribe} (${moon})`).join("; ") + ". " + SIGN_SOURCE : "";
  function render(keep){
    stand(); deep = null; g.innerHTML = ""; cells = {}; lines = {}; bonds = {}; over = null; svg.dataset.kind = document.body.dataset.chart = S.kind;
    const defs = el("defs", {}, g);
    for (const q in QUARTER) { const h = el("pattern", {id:"h-" + q, patternUnits:"userSpaceOnUse", width:6, height:6, patternTransform:"rotate(45)"}, defs); el("rect", {width:6, height:6, fill:"#fcfcf7"}, h); el("rect", {width:2.2, height:6, fill:QUARTER[q]}, h); }
    const t = grow(S.root, 0); lay = {}; heart = null; crumb(); svg.classList.remove("list");
    const opened = S.kind === "sky" && S.ext && S.open && groups().list[S.open]; if (!opened) S.open = null; document.body.classList.toggle("opened", !!opened);
    opened ? family(S.open) : ({fan, ped:pedigree, sky, cut})[S.kind](t);
    FT.markSelected(S.sel); keep || fit();
  }
  /* the line from a star to the start of the chart. Over a star, or after "Show in tree", the rest of the sky goes dim. */
  let over = null, held = null;
  function way(id){
    const hub = heart || S.root; if (id === hub) return [id]; const from = {[hub]:null}, go = [hub];
    while (go.length && !(id in from)) { const i = go.shift(); for (const [, k] of bonds[i] || []) if (!(k in from)) { from[k] = i; go.push(k); } }
    if (!(id in from)) return []; const out = []; for (let i = id; i; i = from[i]) out.push(i);
    return S.root === "root" && KIN.sibs.includes(id) ? [...new Set([...out, P[id].f, P[id].m])] : out;   /* a brother or a sister shares both parents */
  }
  function trace(){
    const id = over ?? held ?? S.sel, on = new Set(S.kind === "sky" && cells[id] ? way(id) : []); svg.classList.toggle("trace", !!(over ?? held) && on.size > 1);
    for (const i in cells) cells[i].classList.toggle("on", on.size > 1 && on.has(i));
    for (const i in bonds) for (const [e, k] of bonds[i]) e.classList.toggle("on", on.has(i) && on.has(k));
  }
  const look = id => { if (over !== id) { over = id; trace(); } };
  FT.markSelected = id => { S.sel = id; held = null; for (const i in cells) cells[i].classList.toggle("sel", i === id); trace(); aside(); };
  FT.centreOn = id => { S.root = id; S.open = null; render(); };
  FT.showInTree = id => {
    const need = Math.max(...lineage(id).map(x => STATUS[P[x].st].lv));
    if (need > S.level) S.level = need;
    if (EXT.has(id)) { S.ext = true; S.kind = "sky"; }
    if (Math.max(...lineage(id).map(x => GEN[x])) > gens()) S.gens = S.cutGens = 9;
    if (!lineage(id).includes(S.root) || P[id].sib) S.root = "root";
    S.open = holds(id); told(); render(true); fit(); FT.markSelected(id); if (!cells[id]) return;
    if (S.kind === "sky") {   /* show the whole line */
      held = id; trace(); if (S.open) { const c = cells[id].querySelector(".halo"), k = Math.max(pz.k, .9); pz.go(k, innerWidth / 2 - c.getAttribute("cx") * k, innerHeight / 2 - c.getAttribute("cy") * k); rest = false; return; } const xy = way(id).map(i => cells[i].querySelector(".halo")).map(c => [+c.getAttribute("cx"), +c.getAttribute("cy")]), [x0, x1, y0, y1] = [0, 1].flatMap(j => [Math.min(...xy.map(p => p[j])), Math.max(...xy.map(p => p[j]))]);
      const pad = phone() ? 56 : 110, k = Math.min(pz.home * (phone() ? 2.6 : 1.5), (innerWidth - 2 * pad) / Math.max(1, x1 - x0), (innerHeight - 2 * pad) / Math.max(1, y1 - y0)); pz.go(k, innerWidth / 2 - (x0 + x1) / 2 * k, innerHeight / 2 - (y0 + y1) / 2 * k); rest = false; return;
    }
    const b = cells[id].firstElementChild.getBBox(), k = Math.max(pz.home * (phone() ? 2.6 : 1.5), pz.k);
    pz.go(k, innerWidth / 2 - (b.x + b.width / 2) * k, innerHeight / 2 - (b.y + b.height / 2) * k);
  };
  const of = e => e.target.closest(".cell")?.dataset.id;
  svg.addEventListener("click", e => { const id = of(e); if (id && !pz.moved) { FT.kinLight(id); openPerson(id); } else if (!pz.moved && S.sel) FT.markSelected(null); });
  svg.addEventListener("keydown", e => { const id = of(e); if (id && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); FT.kinLight(id); openPerson(id); } });
  /* a person's own family: light the links to parents, children and partner */
  FT.kinLight = id => { if (S.kind !== "sky") return; const own = bonds[id] || [];
    for (const [e, i] of own) { e.classList.add("lit"); cells[i]?.classList.add("near"); setTimeout(() => { e.classList.remove("lit"); cells[i]?.classList.remove("near"); }, 3200); } };
  svg.addEventListener("pointermove", e => {
    const id = of(e); if (svg.classList.contains("drag")) rest = false; if (!id || e.pointerType === "touch" || svg.classList.contains("drag")) { look(null); return hideTip(); }
    if (S.kind === "sky") {
      look(id); const p = P[id], far = GEN[id] > 2 ? `, ${GEN[id]} generations back` : "";
      return showTip(e, `<b>${esc(p.n)}</b><small>${esc(relation(id) + far)}</small>${p.living ? "" : `<small>${esc([p.yr, p.st === "doc" ? "" : STATUS[p.st].label].filter(Boolean).join(" · "))}</small>`}`);
    }
    const p = P[id], up = new Set(lineage(id)); for (const i in cells) cells[i].classList.toggle("up", i !== id && i !== S.root && up.has(i)); for (const i in lines) lines[i].classList.toggle("up", up.has(i));
    showTip(e, `${esc(p.n)}<small>${esc(p.fate ? "" : p.living ? "Living" : [p.yr, p.st === "doc" ? "" : STATUS[p.st].label].filter(Boolean).join(" · "))}</small>`);
  });
  svg.addEventListener("focusin", e => { if (S.kind === "sky" && e.target.matches(":focus-visible")) look(of(e) || null); });
  svg.addEventListener("focusout", () => look(null));
  svg.addEventListener("wheel", () => { rest = false; look(null); hideTip(); }, {passive:true});
  svg.addEventListener("pointerleave", () => { hideTip(); look(null); for (const m of [cells, lines]) for (const i in m) m[i].classList.remove("up"); });

  svg.classList.add("open"); setTimeout(() => svg.classList.remove("open"), 3200);
  const mark = (r, c) => `<path d="${star(14, 10, r)}" fill="${c}"/>`;
  function extend(on){
    S.ext = on;
    S.open = null;
    if (on) S.kind = "sky";
    if (view === "places") {
      told();
      return setup.places.refresh();
    }
    if (!on && EXT.has(S.sel)) closePanel();
    render();
  }
  FT.chart = {extend, syncButtons:told, S, KINDS, LEVELS, gens, render:() => render(), level:v => { S.level = v; if (!lineage(S.root).every(shown)) S.root = "root"; }, zoom:f => { if (!f) return fit(true); rest = false; pz.at(f, undefined, undefined, true); },
    KEY:[[mark(9, SKY.self), "Documented"], [mark(6.5, SKY.self), "Probable"], [mark(4.5, SKY.self), "Possible"], ['<circle cx="14" cy="10" r="3.500" fill="none" stroke="#f4ecd0"/>', "Hypothesis"], [mark(8, SKY.tan), "Vorobyev"], [mark(8, SKY.green), "Mezisko, Kirkilevich"], [mark(8, SKY.blue), "Goldenberg, Rang"], [mark(8, SKY.pink), "Moskowitz, Trilling, Rozenbaum"]]};
  setup.tree = {
    show:() => render()
  };
  addEventListener("resize", () => { glide(); seat = null; if (view === "tree") fit(); });
}
