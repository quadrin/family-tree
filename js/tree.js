/* The chart: a 210 degree fan, or a pedigree. */
{
  const svg = $("#tree"), g = svg.firstElementChild;
  const S = {root:"root", kind:"fan", level:2, gens:9, sel:null};
  const LEVELS = [{v:1, t:"Documented and probable"}, {v:2, t:"Include possible"}, {v:3, t:"Include hypotheses"}];
  const pz = panZoom(svg, {onChange:v => { const b = document.querySelector("#ctl .pc"); if (b && view === "tree") b.textContent = Math.round(v.k / v.home * 100) + "%"; }});
  let box = {x:-700, y:-700, w:1400, h:900}, cells = {};

  const shown = id => id && STATUS[P[id].st].lv <= S.level;
  const grow = (id, d) => ({id, d, kids:d >= S.gens ? [] : ["f","m"].map(k => P[id][k]).filter(shown).map(k => grow(k, d + 1))});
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
    const p = P[n.id], e = el("g", {class:"cell " + p.st, tabindex:0, role:"button", "data-id":n.id, "aria-label":p.living ? `${p.n}, living` : [p.n, p.yr, relation(n.id), STATUS[p.st].label].filter(Boolean).join(", ")}, to);
    cells[n.id] = e; return e;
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
    if (p.photo) { const c = el("clipPath", {id:"face"}, g); el("circle", {r:51}, c); el("image", {href:p.photo, x:-51, y:-51, width:102, height:102, "clip-path":"url(#face)", preserveAspectRatio:"xMidYMid slice"}, e); }
    else write(e, label(p, 92, 62, 23), "");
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
    box = {x:0, y:0, w:Math.max(...all.map(n => n.x)) + cw, h:row * dy};
  }
  function fit(glide){
    const W = innerWidth, H = innerHeight, m = phone() ? {t:70, b:130, s:10} : {t:62, b:76, s:34};
    let k = Math.min((W - 2 * m.s) / box.w, (H - m.t - m.b) / box.h, 1.5);
    let x = W / 2 - (box.x + box.w / 2) * k, y = m.t + (H - m.t - m.b - box.h * k) / 2 - box.y * k;
    if (S.kind === "ped") { k = Math.max(k, phone() ? .62 : .72); const [r] = [cells[S.root].querySelector("rect")]; x = m.s; y = H / 2 - (+r.getAttribute("y") + 28) * k; if (box.h * k < H - m.t - m.b) y = m.t + (H - m.t - m.b - box.h * k) / 2; }
    pz.home = k;
    if (phone() && !glide && S.kind === "fan" && k < .5) { k = .5; x = W / 2 - (box.x + box.w / 2) * .12; y = H - 270; }   /* start close enough to read */
    (glide ? pz.go : pz.set)(k, x, y);
  }
  function render(keep){
    g.innerHTML = ""; cells = {};
    const defs = el("defs", {}, g);
    for (const q in QUARTER) { const h = el("pattern", {id:"h-" + q, patternUnits:"userSpaceOnUse", width:6, height:6, patternTransform:"rotate(45)"}, defs); el("rect", {width:6, height:6, fill:"#fcfcf7"}, h); el("rect", {width:2.2, height:6, fill:QUARTER[q]}, h); }
    const t = grow(S.root, 0); (S.kind === "fan" ? fan : pedigree)(t);
    FT.markSelected(S.sel); keep || fit();
    const b = $("#gens"); if (b && view === "tree") b.firstElementChild.textContent = Math.max(...flat(t).map(n => n.d)) + " generations";
  }
  FT.markSelected = id => { S.sel = id; for (const i in cells) cells[i].classList.toggle("sel", i === id); };
  FT.centreOn = id => { S.root = id; render(); };
  FT.showInTree = id => {
    const need = Math.max(...lineage(id).map(x => STATUS[P[x].st].lv));
    if (need > S.level) S.level = need;
    if (GEN[id] > S.gens) S.gens = 9;
    if (!lineage(id).includes(S.root)) S.root = "root";
    render(true); fit(); FT.markSelected(id);
    const b = cells[id].firstElementChild.getBBox(), k = Math.max(pz.home * (phone() ? 2.6 : 1.5), pz.k);
    pz.go(k, innerWidth / 2 - (b.x + b.width / 2) * k, innerHeight / 2 - (b.y + b.height / 2) * k);
  };
  const of = e => e.target.closest(".cell")?.dataset.id;
  svg.addEventListener("click", e => { const id = of(e); if (id && !pz.moved) openPerson(id); });
  svg.addEventListener("keydown", e => { const id = of(e); if (id && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openPerson(id); } });
  svg.addEventListener("pointermove", e => {
    const id = of(e); if (!id || e.pointerType === "touch" || svg.classList.contains("drag")) return hideTip();
    const p = P[id], up = new Set(lineage(id)); for (const i in cells) cells[i].classList.toggle("up", i !== id && i !== S.root && up.has(i));
    showTip(e, `${esc(p.n)}<small>${esc(p.living ? "Living" : [p.yr, p.st === "doc" ? "" : STATUS[p.st].label].filter(Boolean).join(" · "))}</small>`);
  });
  svg.addEventListener("pointerleave", () => { hideTip(); for (const i in cells) cells[i].classList.remove("up"); });

  setup.tree = {
    ctl:() => `<button class="pill" id="gens"><span>9 generations</span>${icon("chev").replace("<svg", '<svg class="chev"')}</button>
      <button class="pill" id="proof"><span>Evidence</span>${icon("chev").replace("<svg", '<svg class="chev"')}</button>
      <button class="pill" id="kind"><span>${S.kind === "fan" ? "Fan chart" : "Pedigree"}</span>${icon("chev").replace("<svg", '<svg class="chev"')}</button>${zoomCtl}
      <button class="pill round fs" id="full" aria-label="Full screen">${icon("full")}</button>`,
    show:() => render(),
    click:b => {
      if (b.dataset.z) return +b.dataset.z ? pz.at(+b.dataset.z, undefined, undefined, true) : fit(true);
      if (b.id === "gens") openMenu(b, [3,4,5,6,7,8,9].map(n => ({t:n === 9 ? "All generations" : n + " generations", v:n, on:S.gens === n})), i => { S.gens = i.v; render(); });
      if (b.id === "proof") openMenu(b, LEVELS.map(l => ({...l, on:l.v === S.level})), i => { S.level = i.v; if (!lineage(S.root).every(shown)) S.root = "root"; render(); });
      if (b.id === "kind") openMenu(b, [{t:"Fan chart", v:"fan"}, {t:"Pedigree", v:"ped"}].map(i => ({...i, on:i.v === S.kind})), i => { S.kind = i.v; b.firstElementChild.textContent = i.t; render(); });
      if (b.id === "full") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };
  addEventListener("resize", () => { glide(); if (view === "tree") fit(); });
}
