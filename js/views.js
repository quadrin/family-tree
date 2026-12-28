/* Artifacts, the record viewer, Timeline, Places and Summary. */
const seg = (items, on) => items.map(([v, t]) => `<button data-v="${v}" aria-pressed="${v === on}">${t}</button>`).join("");

/* ---------- Artifacts ---------- */
{
  let mode = "wall";
  const draw = () => {
    $("#gallery").innerHTML = mode === "wall"
      ? `<div class="wall">${ARTIFACTS.map((a, i) => `<button data-scan="${a.id}"><img src="${thumb(a)}" alt="" style="${tilt(i)}"><b>${starIcon(skyColour(a.w[0]))}${esc(a.t)}</b><small>${esc(a.k)} · ${a.y}</small></button>`).join("")}</div>`
      : `<div class="index">${ARTIFACTS.map(a => `<button data-scan="${a.id}"><img src="${thumb(a)}" alt=""><span>${a.y}</span><b>${starIcon(skyColour(a.w[0]))}${esc(a.t)}</b><span>${a.p ? esc(PLACES[a.p].n) + " · " : ""}${esc(a.k)}</span></button>`).join("")}</div>`;
    $("#topSeg").innerHTML = setup.artifacts.seg();
  };
  setup.artifacts = {seg:() => seg([["wall", "Gallery"], ["list", "Index"]], mode), pick:v => { mode = v; draw(); }, show:draw, click(){}};
}

/* ---------- record viewer ---------- */
{
  const V = $("#viewer"); let cur = 0, k = 1, x = 0, y = 0, base = 1, on = -1, W = 1, H = 1, back = null;
  const paper = () => V.querySelector(".paper"), stage = () => V.querySelector(".stage");
  function put(move){ const p = paper(); p.classList.toggle("move", !!move); p.style.transform = `translate(${x}px,${y}px) scale(${k})`; V.querySelector(".pc").textContent = Math.round(k / base * 100) + "%"; }
  function fit(move){ const s = stage().getBoundingClientRect(); base = k = Math.min((s.width - 48) / W, (s.height - 150) / H); x = (s.width - W * k) / 2; y = 62 + (s.height - 150 - H * k) / 2; on = -1; marks(); put(move); }
  function marks(){ V.querySelectorAll(".hl").forEach((h, i) => h.classList.toggle("on", i === on)); V.querySelectorAll(".hb").forEach((b, i) => b.setAttribute("aria-pressed", i === on)); }
  function focusOn(i){
    if (i === on) return fit(true);
    const [, hx, hy, hw, hh] = ARTIFACTS[cur].h[i], s = stage().getBoundingClientRect(); on = i;
    k = Math.min(base * 7, Math.max(base, Math.min((s.width - 60) / (hw / 100 * W), (s.height - 230) / (hh / 100 * H))));
    x = s.width / 2 - (hx + hw / 2) / 100 * W * k; y = (s.height - 50) / 2 - (hy + hh / 2) / 100 * H * k; marks(); put(true);
  }
  function zoom(f, cx, cy, move){ const s = stage().getBoundingClientRect(); cx ??= s.width / 2; cy ??= s.height / 2; const n = Math.max(base * .6, Math.min(base * 14, k * f)), r = n / k; x = cx - (cx - x) * r; y = cy - (cy - y) * r; k = n; put(move); }
  function draw(){
    const a = ARTIFACTS[cur], ids = a.w.filter(i => !P[i].living);
    V.innerHTML = `<div class="stage"><div class="paper"><img alt="${esc(a.t + ", " + a.k)}">${a.h.map(h => `<i class="hl" style="left:${h[1]}%;top:${h[2]}%;width:${h[3]}%;height:${h[4]}%"></i>`).join("")}</div>
        <div class="vbar t"><button class="dk" data-v="x" aria-label="Close">${icon("x")}</button><span class="count">${cur + 1} / ${ARTIFACTS.length}</span><button class="dk" data-v="-1" aria-label="Previous record">${icon("left")}</button><button class="dk" data-v="1" aria-label="Next record">${icon("right")}</button></div>
        <div class="vbar b"><div class="cap">${esc(a.t)}<small>${esc(a.c)}</small></div><div class="dk"><button data-zoom=".7" aria-label="Zoom out">−</button><button class="pc" data-zoom="0" aria-label="Fit">100%</button><button data-zoom="1.45" aria-label="Zoom in">+</button></div></div></div>
      <div class="info"><p class="meta">${esc(a.k)} · ${esc(a.d)}${a.p ? " · " + esc(PLACES[a.p].n) : ""}</p><h2>${esc(a.t)}</h2><p>${esc(a.x)}</p>
        ${a.h.length ? `<h3>On the page</h3>${a.h.map((h, i) => `<button class="hb" data-h="${i}" aria-pressed="false">${icon("target")}${esc(h[0])}</button>`).join("")}` : ""}
        <h3>People in this record</h3>${ids.map(i => personRow(i)).join("")}<h3>Source</h3><p class="meta">${esc(a.c)}</p></div>`;
    const img = V.querySelector("img"); img.onload = () => { W = img.naturalWidth; H = img.naturalHeight; if (Math.max(W, H) < 1300) { const f = 1300 / Math.max(W, H); W *= f; H *= f; } paper().style.width = W + "px"; paper().style.height = H + "px"; fit(); };
    img.src = "img/" + a.f;
    const s = stage(), pts = new Map();
    s.onwheel = e => { e.preventDefault(); const r = s.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0025)), e.clientX - r.left, e.clientY - r.top); };
    s.onpointerdown = e => { if (e.target.closest("button")) return; s.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); };
    s.onpointermove = e => { const p = pts.get(e.pointerId); if (!p) return; const r = s.getBoundingClientRect();
      if (pts.size === 2) { const o = [...pts].find(([i]) => i !== e.pointerId)[1]; zoom(Math.hypot(e.clientX - o[0], e.clientY - o[1]) / Math.max(1, Math.hypot(p[0] - o[0], p[1] - o[1])), (e.clientX + o[0]) / 2 - r.left, (e.clientY + o[1]) / 2 - r.top); }
      else { x += e.clientX - p[0]; y += e.clientY - p[1]; put(); } pts.set(e.pointerId, [e.clientX, e.clientY]); };
    s.onpointerup = s.onpointercancel = e => pts.delete(e.pointerId);
  }
  V.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.v === "x") FT.closeViewer(); else if (d.v) step(+d.v); else if (d.h) focusOn(+d.h); else if (d.zoom) +d.zoom ? zoom(+d.zoom, null, null, true) : fit(true); });
  const step = n => { cur = (cur + n + ARTIFACTS.length) % ARTIFACTS.length; draw(); };
  addEventListener("keydown", e => { if (V.hidden || !palette.hidden) return; if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1);
    if (e.key === "Tab") { const f = [...V.querySelectorAll("button")], a = document.activeElement; if (e.shiftKey && (a === f[0] || a === V)) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus(); } } });
  addEventListener("resize", () => { if (!V.hidden) fit(); });
  FT.openViewer = id => { back = document.activeElement; cur = ARTIFACTS.findIndex(a => a.id === id); V.hidden = false; draw(); V.focus(); };
  FT.closeViewer = () => { if (V.hidden) return; V.hidden = true; V.innerHTML = ""; back && back.isConnected && back.focus({preventScroll:true}); };
}

/* ---------- Timeline ---------- */
{
  let mode = "stories", list = [];
  /* the star trail: one star for each event, in the colour of the family, joined down the page. A smaller star has weaker evidence. */
  const box = $("#timeline"), SWAY = [2, 26, -6, 20, 8, 30];
  function trail(){
    const old = box.querySelector(".trail"), top = box.getBoundingClientRect(); if (!top.width || !list.length) return;
    const all = mode === "all", s = all ? .75 : 1, pts = [...box.querySelectorAll(".st>.c")].map((c, i) => { const r = c.getBoundingClientRect(); return {x:r.left - top.left + SWAY[i % 6] * (phone() ? .35 : all ? .6 : 1), y:r.top - top.top + (all ? 14 : 28), e:list[i]}; });
    const e = el("svg", {class:"trail", "aria-hidden":true}), defs = el("defs", {}, e);
    for (const q in SKY) { const h = el("radialGradient", {id:"glow-" + q}, defs); el("stop", {offset:0, "stop-color":SKY[q], "stop-opacity":.55}, h); el("stop", {offset:1, "stop-color":SKY[q], "stop-opacity":0}, h); }
    pts.forEach((p, i) => i && el("path", {d:`M${pts[i - 1].x} ${pts[i - 1].y}L${p.x} ${p.y}`, stroke:skyColour(p.e.w[0]), class:"thread"}, e));
    for (const p of pts) { el("circle", {cx:p.x, cy:p.y, r:30 * s, fill:`url(#glow-${LINES[P[p.e.w[0]].line].q})`}, e); el("path", {d:star(p.x, p.y, (MAG[p.e.g] || 12) * s), fill:skyColour(p.e.w[0])}, e); }
    old ? old.replaceWith(e) : box.prepend(e);
  }
  new ResizeObserver(trail).observe(box);
  const draw = () => {
    let last = null; list = EVENTS.filter(e => mode === "all" || e.s);
    box.innerHTML = list.map((e, i) => {
      const a = e.a && art(e.a), y = e.y === last ? "" : e.y; last = e.y;
      return `<div class="st ${mode}"><div class="y">${y}</div><div class="c">${a ? `<button class="im" data-scan="${a.id}" aria-label="Open the record: ${esc(a.t)}"><img src="${thumb(a)}" alt="" style="${tilt(i)}"></button>` : ""}
        <div class="meta">${esc([e.d, e.p && PLACES[e.p].n].filter(Boolean).join(" · "))}${e.g ? `<span class="tag">${STATUS[e.g].label}</span>` : ""}</div><h2>${esc(e.t)}</h2>${e.x ? `<p>${esc(e.x)}</p>` : ""}
        <div class="who">${e.w.slice(0, mode === "all" ? 3 : 4).map(id => `<button data-person="${id}">${avatar(P[id])}${esc(P[id].n)}</button>`).join("")}</div></div></div>`;
    }).join("");
    $("#topSeg").innerHTML = setup.timeline.seg(); trail();
  };
  setup.timeline = {seg:() => seg([["stories", "Stories"], ["all", "All events"]], mode), pick:v => { mode = v; draw(); $("#v-timeline").scrollTop = 0; }, show:draw, click(){}};
}

/* ---------- Places: the emigrant flow map, after Charles Joseph Minard ---------- */
const project = ([lon, lat]) => [2000 + lon * 4000 / 360, 2000 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 4000 / (2 * Math.PI)];
{
  const svg = $("#map"), g = svg.firstElementChild; let pins, bands, period = 0, sel = null, ready = false;
  const YEARS = [["All years", 0, 9999], ["Before 1850", 0, 1849], ["1850 to 1899", 1850, 1899], ["1900 to 1949", 1900, 1949], ["1950 and later", 1950, 9999]];
  let data;
  const evs = id => data.byPlace.get(id) || [];
  const read = () => FT.mapData(FT.chart.S.ext, YEARS[period][1], YEARS[period][2]);
  FT.mapPlaces = () => {
    const {byPlace, moves} = view === "places" ? data : read();
    return [...new Set([...byPlace.keys(), ...moves.flatMap(m => [m.from, m.to])])];
  };
  const routeName = m => m.name || LINES[m.c].name.split(" · ")[0];
  const routeTitle = m => PLACES[m.from].n + " to " + (m.to === "manhattan" ? "New York" : PLACES[m.to].n);
  function refresh(refit = false){
    closePanel();
    sel = null;
    data = read();
    $("#routes").hidden = !FT.chart.S.ext || !data.moves.length;
    if (refit) home(); else place();
  }
  const pz = panZoom(svg, {min:.5, max:60, onChange:() => { cancelAnimationFrame(pz_raf); pz_raf = requestAnimationFrame(place); }}); let pz_raf = 0;
  /* bands: the width is the number of people. They keep their width on screen, so they are drawn again at each zoom. */
  const FLOW = {khar:"#6f9a68", war:"#8d5a78", mie:"#a87796", gal:"#3d5c7d", iasiM:"#d98f86", gold:"#5b93b5"};
  const BEND = {seattle:-.17, trilling:-.2, rang:-.13, moskowitz:-.07, goldenberg:-.035, la:-.16, kharkiv:-.22, raguva:-.1, dvinsk:-.3, warsaw:0};
  const people = n => n + (n === 1 ? " person" : " people");
  function flow(){
    const k = pz.k, UNIT = phone() ? 3.2 : 6; bands.innerHTML = ""; const list = data.moves, labels = [];
    const arrivals = list.filter(m => m.to === "manhattan" || m.to === "nyc");
    /* bands that share a town stand side by side there */
    const dock = (town, m) => {
      const all = town === "manhattan" ? arrivals : arrivals.filter(o => o.from === town);
      const total = all.reduce((s, o) => s + o.w.length + .3, 0);
      // Keep the ends of the bands inside a crowded arrival pin.
      const step = FT.chart.S.ext ? Math.min(UNIT, 36 / total) : UNIT;
      let y = -total / 2;
      for (const o of all) {
        if (o === m) return (y + o.w.length / 2) * step / k;
        y += o.w.length + .3;
      }
      return 0;
    };
    let crossing = 0;
    for (const m of list) {
      const a = project(PLACES[m.from].at), b = project(PLACES[m.to].at), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L * k < 16) continue;
      const sea = arrivals.includes(m); if (sea) { b[1] += dock("manhattan", m); a[1] += dock(m.from, m); }
      // Fan out the additional crossings below the original ocean routes.
      const bend = m.id in BEND ? BEND[m.id] * L : sea ? ++crossing * Math.max((phone() ? 13 : 48) / k, L * .064) : L * .10;
      const c = Math.abs(dx) > 200 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + bend] : [(a[0] + b[0]) / 2 - dy / L * bend, (a[1] + b[1]) / 2 + dx / L * bend], w = m.w.length * UNIT;
      const d = `M${a}Q${c} ${b}`, e = el("g", {class:"band", tabindex:0, role:"button", "data-move":m.id, "aria-label":`${routeTitle(m)}, ${routeName(m)}, ${people(m.w.length)}, ${m.d}`}, bands);
      el("path", {d, stroke:FLOW[m.c] || "#3d4f4d", "stroke-width":w / k}, e); el("path", {d, class:"grab", "stroke-width":Math.max(18, w + 6) / k}, e);
      if (L * k > (phone() ? 420 : 230)) labels.push({m, x:.25 * a[0] + .5 * c[0] + .25 * b[0], y:.25 * a[1] + .5 * c[1] + .25 * b[1], r:Math.atan2(dy, dx), w, L:L * k});
    }
    const boxes = [];
    labels.forEach(o => {
      let r = o.r * 180 / Math.PI; if (r > 90) r -= 180; if (r < -90) r += 180;
      const label = o.m.name && !/^(by|about)/i.test(o.m.d) ? o.m.y : o.m.d;
      const caption = routeName(o.m) + ": " + people(o.m.w.length) + ", " + label;
      const x = o.x * k, y = o.y * k - o.w / 2, half = caption.length * 3.4;
      if (FT.chart.S.ext && (half * 2 > o.L - 95 || boxes.some(b => Math.abs(b.x - x) < b.half + half && Math.abs(b.y - y) < 22))) return;
      boxes.push({x, y, half});
      el("text", {class:"flow", transform:`translate(${o.x} ${o.y}) scale(${1 / k}) rotate(${r.toFixed(1)})`, y:-o.w / 2 - 5}, bands).textContent = caption;
    });
  }
  function place(){
    if (!pins) return; flow(); const k = pz.k, groups = [];
    const list = Object.keys(PLACES).filter(id => data.byPlace.has(id)).map(id => ({id, xy:project(PLACES[id].at), n:evs(id).length})).sort((a, b) => b.n - a.n);
    for (const p of list) { const near = groups.find(q => Math.hypot(q.xy[0] - p.xy[0], q.xy[1] - p.xy[1]) * k < (FT.chart.S.ext ? 40 : 31)); near ? (near.ids.push(p.id), near.n += p.n) : groups.push({ids:[p.id], xy:p.xy, n:p.n}); }
    pins.innerHTML = "";
    /* a town name goes below its pin, or above it when the space below is taken */
    const taken = groups.map(q => { const r = 9 + Math.sqrt(q.n) * 1.5; return [q.xy[0] * k - r, q.xy[1] * k - r, q.xy[0] * k + r, q.xy[1] * k + r]; });
    for (const q of groups) {
      const r = 9 + Math.sqrt(q.n) * 1.5, extra = q.ids.length - 1;
      const metro = q.ids.includes("manhattan") && q.ids.includes("brooklyn");
      const name = extra && q.ids.every(i => PLACES[i].r === "New York") ? "New York" :
        (metro ? "New York" : PLACES[q.ids[0]].n) + (extra ? ` + ${extra}` : "");
      const e = el("g", {class:"pin" + (q.ids.includes(sel) ? " sel" : ""), tabindex:0, role:"button", "aria-label":`${name}, ${q.n} ${q.n === 1 ? "event" : "events"}`, "data-ids":q.ids.join(" "), transform:`translate(${q.xy[0]} ${q.xy[1]}) scale(${1 / k})`}, pins);
      el("circle", {r}, e); el("text", {}, e).textContent = q.n;
      const w = name.length * 3.7, cx = q.xy[0] * k, Y = q.xy[1] * k;
      const X = FT.chart.S.ext && phone() && cx + pz.x >= 0 && cx + pz.x <= innerWidth
        ? Math.max(w + 10, Math.min(innerWidth - w - 10, cx + pz.x)) - pz.x : cx;
      const offsets = FT.chart.S.ext ? [r + 14, -r - 11, r + 30, -r - 28] : [r + 14, -r - 11];
      const at = offsets.find(y => !taken.some(o => o[0] < X + w && o[2] > X - w && o[1] < Y + y + 8 && o[3] > Y + y - 8));
      if (at === undefined) continue;
      taken.push([X - w, Y + at - 8, X + w, Y + at + 8]); el("text", {class:"l", x:X - cx, y:at}, e).textContent = name;
    }
  }
  function frame(ids, glide, pad = 120, cap = 26){
    const xy = ids.map(i => project(PLACES[i].at)), x0 = Math.min(...xy.map(p => p[0])), x1 = Math.max(...xy.map(p => p[0])), y0 = Math.min(...xy.map(p => p[1])), y1 = Math.max(...xy.map(p => p[1]));
    const right = panel.hidden || phone() ? 0 : panel.offsetWidth, W = innerWidth - right, H = phone() && !panel.hidden ? innerHeight * .3 : innerHeight, p = Math.min(pad, W / 6, H / 4);
    const k = Math.min(cap, (W - 2 * p) / Math.max(1, x1 - x0), (H - 2 * p) / Math.max(1, y1 - y0)); (glide ? pz.go : pz.set)(k, W / 2 - (x0 + x1) / 2 * k, H / 2 - (y0 + y1) / 2 * k); return k;
  }
  function home(){
    const original = phone() ? ["manhattan", "jakobstadt", "kharkiv", "iasi"] : ["la", "seattle", "jakobstadt", "kharkiv"];
    const ids = FT.chart.S.ext ? [...original, ...FT.mapPlaces()] : original;
    pz.home = frame(ids, false, phone() && FT.chart.S.ext ? 44 : 120);
  }
  addEventListener("resize", () => { if (view === "places" && pz.k === pz.home) home(); });
  function list(id, f = ""){
    const by = {}; evs(id).forEach(e => e.w.forEach(w => (by[w] ??= []).push(e)));
    return Object.keys(by).filter(w => norm(P[w].n + " " + (P[w].v || "")).includes(norm(f))).map(w => personRow(w, by[w].map(e => `${e.y ?? "Year unknown"} · ${e.t}`).slice(0, 2).join(". "))).join("") || `<p class="meta">No match.</p>`;
  }
  function routeRows(routes){
    return routes.map(m => `<button class="row" data-journey="${esc(m.id)}"><span class="av" style="background:${FLOW[m.c] || "var(--teal)"};color:white">${m.w.length}</span><span><b>${esc(routeTitle(m))}</b><small>${esc(routeName(m))} · ${esc(m.d)}</small></span></button>`).join("");
  }
  panel.addEventListener("click", e => {
    const b = e.target.closest("[data-journey]");
    if (b) FT.openMove(b.dataset.journey);
  });
  FT.openPlace = (id, move) => {
    sel = id; const p = PLACES[id], es = evs(id), ppl = new Set(es.flatMap(e => e.w)), ys = es.map(e => e.y).filter(Number.isFinite);
    const routes = FT.chart.S.ext || !es.length ? data.moves.filter(m => m.from === id || m.to === id) : [];
    const summary = es.length ? people(ppl.size) + " · " + es.length + (es.length === 1 ? " event" : " events") : "Route endpoint";
    openPanel(`${panelHead(p.n)}<h2>${esc(p.n)}</h2><p class="meta">${esc(p.r)}${ys.length ? ` · ${Math.min(...ys)}${Math.max(...ys) > Math.min(...ys) ? "–" + Math.max(...ys) : ""}` : ""}</p><p class="meta">${summary}</p>
      ${routes.length ? "<h3>Routes</h3>" + routeRows(routes) : ""}
      ${es.length ? `<input class="filter" type="search" placeholder="Filter people" aria-label="Filter people"><div class="plist">${list(id)}</div><h3>What happened here</h3>${es.map(e => eventHTML(e)).join("")}` : ""}`, "place-" + id);
    panel.querySelector(".filter")?.addEventListener("input", e => { panel.querySelector(".plist").innerHTML = list(id, e.target.value); });
    if (move) frame([id], true, 120, 9); else place();
  };
  FT.openMove = id => {
    const m = data.moves.find(o => o.id === id); if (!m) return;
    openPanel(`${panelHead(routeTitle(m))}<h2>${esc(routeTitle(m))}</h2><p class="meta">${esc(m.d)} · ${people(m.w.length)}${m.g ? `<span class="tag">${STATUS[m.g].label}</span>` : ""}</p><p class="story" style="margin-top:14px">${esc(m.x)}</p><h3>Who moved</h3>${m.w.map(w => personRow(w)).join("")}<h3>Places</h3>${[m.from, m.to].map(p => `<button class="row" data-place="${p}"><span class="av" style="background:#dfe8e6">◦</span><span><b>${esc(PLACES[p].n)}</b><small>${esc(PLACES[p].r)}</small></span></button>`).join("")}`, "move-" + id);
  };
  const open = e => { const f = e.target.closest(".band"); if (f && !pz.moved) return FT.openMove(f.dataset.move); const n = e.target.closest(".pin"); if (!n || pz.moved) return; const ids = n.dataset.ids.split(" "); ids.length > 1 ? frame(ids, true, 160, 60) : FT.openPlace(ids[0]); };
  svg.addEventListener("click", open);
  svg.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pz.moved = false; open(e); } });
  setup.places = {
    refresh:() => refresh(pz.k === pz.home),
    ctl:() => `<button class="pill" id="routes" hidden>Routes</button><button class="pill" id="years"><span>${YEARS[period][0]}</span>${icon("chev").replace("<svg", '<svg class="chev"')}</button>`,
    show(){ if (!ready) { el("path", {d:FT.MAP.land, class:"land ld"}, g); el("path", {d:FT.MAP.borders, class:"bord"}, g); bands = el("g", {}, g); pins = el("g", {}, g); ready = true; } FT.chart.syncButtons(); refresh(true); },
    click(b){
      if (b.id === "routes") {
        const routes = data.moves.slice().sort((a,b) => a.y - b.y);
        return openPanel(`${panelHead("Routes")}<h2>Routes</h2><p class="meta">${esc(YEARS[period][0])} · ${routes.length} routes · ${people(new Set(routes.flatMap(m => m.w)).size)}</p>${routeRows(routes)}`, "routes");
      }
      openMenu(b, YEARS.map((y, i) => ({t:y[0], v:i, on:i === period})), i => {
        period = i.v;
        b.firstElementChild.textContent = i.t;
        refresh();
      });
    }
  };
}

/* ---------- Summary ---------- */
{
  const notes = []; let ready = false;
  const cite = id => { let n = notes.indexOf(id); if (n < 0) n = notes.push(id) - 1; return `<button class="fn" data-scan="${id}" aria-label="Record ${n + 1}: ${esc(art(id).t)}">${n + 1}</button>`; };
  const prose = s => esc(s).replace(/\[\[(\w+)\|(.+?)\]\]/g, (_, i, t) => `<button class="pl" data-person="${i}">${t}</button>`).replace(/\^(\w+)/g, (_, i) => cite(i));
  function miniMap(ids){
    const xy = ids.map(i => project(PLACES[i].at)), cx = (Math.min(...xy.map(p => p[0])) + Math.max(...xy.map(p => p[0]))) / 2, cy = (Math.min(...xy.map(p => p[1])) + Math.max(...xy.map(p => p[1]))) / 2, w = 74, h = 42, u = w / 580;
    return `<figure><svg class="mm" role="img" aria-label="Map of ${ids.map(i => PLACES[i].n).join(", ")}" viewBox="${cx - w / 2} ${cy - h / 2} ${w} ${h}"><path d="${FT.MAP.land}" fill="#faf9f4" stroke="#a9bdb8" stroke-width="${u}"/><path d="${FT.MAP.borders}" fill="none" stroke="#c4cbbf" stroke-width="${u}"/>
      ${ids.map((i, n) => { const [x, y] = xy[n], up = i === "dvinsk", dy = up ? -9 : i === "griva" ? 22 : 24; return `<circle cx="${x}" cy="${y}" r="${4.5 * u}" fill="#3d4f4d" stroke="#fff" stroke-width="${1.5 * u}"/><text x="${x + (up ? 14 : 0) * u}" y="${y + dy * u}" text-anchor="${up ? "start" : i === "griva" ? "middle" : "middle"}" font-family="Newsreader,Georgia,serif" font-size="${17 * u}" fill="#1e211c">${esc(PLACES[i].n)}</text>`; }).join("")}</svg><figcaption>Griva and Dvinsk are one city today: Daugavpils, Latvia.</figcaption></figure>`;
  }
  function block(b){
    if (b.startsWith("map:")) return miniMap(b.slice(4).split(","));
    if (b.startsWith("fig:")) { const a = art(b.slice(4)); return `<figure><button data-scan="${a.id}" aria-label="Open ${esc(a.t)}"><img src="img/${a.f}" alt="" loading="lazy"></button><figcaption>${esc(a.t)}, ${a.y}. ${esc(a.c.split(",")[0])}.</figcaption></figure>`; }
    return `<p>${prose(b)}</p>`;
  }
  const V = $("#v-summary");
  setup.summary = {
    ctl:() => window.self === window.top ? `<button class="pill" id="print">Print or save</button>` : "",
    click(b){ if (b.id === "print") print(); },
    show(){
      if (ready) return; ready = true;
      const body = CHAPTERS.map((c, i) => `<section id="ch${i}"><p class="kick">${esc(c.y)}</p><h2>${esc(c.t)}</h2>${c.b.map(block).join("")}</section>`).join("");
      $("#summary").innerHTML = `<div class="title"><h1>The Kesin Family</h1><p>Eight generations from Poland, Galicia, Romania, Lithuania and Latvia to New York and Seattle, told from the records.</p></div>${body}
        <div class="srcs"><h2>Records</h2><ol>${notes.map(id => { const a = art(id); return `<li><button class="pl" data-scan="${id}">${esc(a.t)}</button>, ${esc(a.d)}. ${esc(a.c)}.</li>`; }).join("")}</ol></div>`;
      $("#ticks").innerHTML = CHAPTERS.map((c, i) => `<button data-c="${i}">${esc(c.t)}</button>`).join("");
      const seen = () => { let at = 0; CHAPTERS.forEach((_, i) => { if ($("#ch" + i).getBoundingClientRect().top < innerHeight / 2) at = i; }); document.querySelectorAll("#ticks button").forEach((b, i) => b.classList.toggle("at", i === at)); };
      V.addEventListener("scroll", seen, {passive:true}); seen();
      $("#ticks").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (b) $("#ch" + b.dataset.c).scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}); });
    }
  };
}
route();
document.fonts && document.fonts.ready.then(glide);
