/* Shared helpers: family relations, menus, pan and zoom, the person panel, search and the hash router. */
const {P, LINES, STATUS, PLACES, ARTIFACTS, EVENTS, MOVES, CHAPTERS} = FT;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const icon = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const NS = "http://www.w3.org/2000/svg";
const el = (tag, at, to) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); to && to.append(e); return e; };
const phone = () => innerWidth <= 820;
const art = id => ARTIFACTS.find(a => a.id === id);
const thumb = a => `img/t/${a.id}.jpg`;
const tilt = i => `--r:${[-2.2, 1.6, -1, 2.4, -1.7, .9][i % 6]}deg`;

/* ---------- relations ---------- */
const childOf = {}, GEN = {root:0};
(function walk(id){ for (const k of ["f","m"]) { const p = P[id][k]; if (p) { childOf[p] = id; GEN[p] = GEN[id] + 1; walk(p); } } })("root");
const KIN = {sibs:P.root.sibs || [], half:P.root.half || [], wife:P.pf.wife, husband:P.pm.husband};
for (const b of [...KIN.sibs, ...KIN.half]) GEN[b] = 0;
for (const i of [KIN.wife, KIN.husband]) if (i) GEN[i] = 1;
for (const i in P) if (P[i].by) GEN[i] = GEN[P[i].by];
const lineage = id => { const out = []; for (let c = id; c; c = childOf[c]) out.unshift(c); return out; };
const spouse = id => { const c = P[childOf[id]]; return c && (c.f === id ? c.m : c.f); };
const initials = p => p.n.split(/\s+/).filter(w => /^\p{Lu}/u.test(w)).map(w => w[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join("");
function relation(id){
  if (P[id].rel && GEN[id]) return P[id].rel;
  if (!GEN[id]) return `Child of ${P[P[id].f].n} and ${P[P[id].m].n}`;
  const g = GEN[id];
  const base = (g > 1 ? "grand" : "") + (P[id].s === "F" ? "mother" : "father"), n = g - 2;
  if (n < 1) return base[0].toUpperCase() + base.slice(1);
  const ord = ["", "", "2nd ", "3rd ", "4th ", "5th ", "6th ", "7th "][n];
  return n === 1 ? "Great-" + base : ord + "great-" + base;
}
const QUARTER = {self:"#e3e2d6", tan:"#e5dac2", green:"#c8d8c3", blue:"#c4d6e3", pink:"#ebcfcb"};
const tint = p => QUARTER[LINES[p.line].q];
const avatar = (p, cls = "") => p.photo ? `<img class="av ${cls}" src="${p.photo}" alt="" style="object-fit:cover">` : `<span class="av ${cls}" style="background:${tint(p)}" aria-hidden="true">${esc(initials(p))}</span>`;
/* the colours and the star of the atlas: the evidence is the size of the star */
const SKY = {self:"#f4ecd0", tan:"#f3d58c", green:"#a9d6a4", blue:"#9cc9ea", pink:"#e6b3dc"}, MAG = {doc:12, fam:12, prob:8.5, poss:6, hyp:4};
const skyColour = id => SKY[LINES[P[id].line].q];
function star(x, y, r){ let d = ""; for (let i = 0; i < 16; i++) { const q = i % 2 ? r * .36 : i % 4 ? r * .72 : r, a = i * Math.PI / 8; d += (i ? "L" : "M") + (x + Math.cos(a) * q).toFixed(1) + " " + (y + Math.sin(a) * q).toFixed(1); } return d + "Z"; }
const starIcon = (colour, r = 11) => `<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="${star(12, 12, r)}" fill="${colour}"/></svg>`;
/* the top of a person's panel: the portrait in a gold ring, with parents, child and partner as stars */
function plate(id){
  const p = P[id], sp = P[spouse(id)], apart = p.wife || p.husband || sp?.wife || sp?.husband, near = [[p.f, 17, 20, "Father"], [p.m, 83, 20, "Mother"], [childOf[id], 17, 74, "Child"], [spouse(id), 83, 74, apart ? "Other parent" : "Partner"]].filter(([i]) => i && P[i]);
  return `<div class="plate${near.length ? "" : " alone"}">${near.length ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${near.map(([i, x, y]) => `<path d="M50 50L${x} ${y}" stroke="${skyColour(i)}"${STATUS[P[i].st].lv > 1 || STATUS[p.st].lv > 1 ? ' stroke-dasharray="3 5"' : ""}/>`).join("")}</svg>` : ""}
    ${avatar(p, p.photo ? "big photo" : "big")}
    ${near.map(([i, x, y, how]) => `<button data-person="${i}" style="left:${x}%;top:${y}%"><b>${esc(P[i].n.split(" ")[0])}</b>${starIcon(skyColour(i), MAG[P[i].st])}<small>${how}</small></button>`).join("")}</div>${p.photo ? `<p class="pcred">Photo: ${esc(p.pc)}</p>` : ""}`;
}
const personRow = (id, sub) => `<button class="row" data-person="${id}">${avatar(P[id])}<span><b>${esc(P[id].n)}</b><small>${esc(sub ?? [relation(id), P[id].yr].filter(Boolean).join(" · "))}</small></span></button>`;

/* ---------- menus ---------- */
const menu = $("#menu"); let menuFrom = null;
function openMenu(btn, items, pick){
  if (menuFrom === btn) return closeMenu();
  menu.innerHTML = items.map((it, i) => `<button role="menuitemradio" data-i="${i}" aria-checked="${!!it.on}">${esc(it.t)}${it.s ? `<small>${esc(it.s)}</small>` : ""}</button>`).join("");
  menu.hidden = false; menuFrom = btn;
  const r = btn.getBoundingClientRect(), m = menu.getBoundingClientRect();
  menu.style.left = Math.max(12, Math.min(innerWidth - m.width - 12, r.right - m.width > 12 && r.left > innerWidth / 2 ? r.right - m.width : r.left)) + "px";
  menu.style.top = (r.top > innerHeight / 2 ? r.top - m.height - 8 : r.bottom + 8) + "px";
  menu.onclick = e => { const b = e.target.closest("[data-i]"); if (b) { closeMenu(); pick(items[b.dataset.i]); } };
  menu.querySelector("button").focus({preventScroll:true});
}
function closeMenu(){ menu.hidden = true; menuFrom = null; }
addEventListener("pointerdown", e => { if (!menu.hidden && !menu.contains(e.target) && !(menuFrom && menuFrom.contains(e.target))) closeMenu(); });

/* ---------- pan and zoom, for the chart and the map ---------- */
function panZoom(svg, {min = .2, max = 6, onChange} = {}){
  const g = svg.firstElementChild, v = {k:1, x:0, y:0, home:1, moved:false}, pts = new Map();
  let raf = 0;
  const put = () => { g.setAttribute("transform", `translate(${v.x} ${v.y}) scale(${v.k})`); onChange && onChange(v); };
  v.set = (k, x, y) => { cancelAnimationFrame(raf); Object.assign(v, {k, x, y}); put(); };
  v.go = (k, x, y) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return v.set(k, x, y);
    cancelAnimationFrame(raf); const a = {k:v.k, x:v.x, y:v.y}, t0 = performance.now();
    const step = t => { const u = Math.min(1, (t - t0) / 420), e = 1 - (1 - u) ** 3; v.k = a.k + (k - a.k) * e; v.x = a.x + (x - a.x) * e; v.y = a.y + (y - a.y) * e; put(); if (u < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  v.at = (f, cx = innerWidth / 2, cy = innerHeight / 2, glide) => {
    const k = Math.max(v.home * min, Math.min(v.home * max, v.k * f)), r = k / v.k;
    (glide ? v.go : v.set)(k, cx - (cx - v.x) * r, cy - (cy - v.y) * r);
  };
  svg.addEventListener("wheel", e => { e.preventDefault(); e.ctrlKey || e.metaKey ? v.at(Math.exp(-e.deltaY * .01), e.clientX, e.clientY) : v.turn ? v.turn(-e.deltaX, -e.deltaY) : v.set(v.k, v.x - e.deltaX, v.y - e.deltaY); }, {passive:false});
  svg.addEventListener("pointerdown", e => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) v.moved = false; });
  addEventListener("pointermove", e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    if (!v.moved && Math.hypot(dx, dy) < 5) return;
    v.moved = true; svg.classList.add("drag");
    if (pts.size === 2) {
      const o = [...pts].find(([i]) => i !== e.pointerId)[1];
      v.at(Math.hypot(e.clientX - o[0], e.clientY - o[1]) / Math.max(1, Math.hypot(p[0] - o[0], p[1] - o[1])), (e.clientX + o[0]) / 2, (e.clientY + o[1]) / 2);
      v.set(v.k, v.x + dx / 2, v.y + dy / 2);
    } else if (v.turn) v.turn(dx, dy);
    else v.set(v.k, v.x + dx, v.y + dy);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
  });
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, e => { pts.delete(e.pointerId); if (!pts.size && svg.classList.contains("drag")) { svg.classList.remove("drag"); v.drop?.(); } });
  return v;
}
const zoomCtl = `<div class="zoom"><button data-z="0.77" aria-label="Zoom out">−</button><button class="pc" data-z="0" aria-label="Fit to screen">100%</button><button data-z="1.3" aria-label="Zoom in">+</button></div>`;

/* ---------- tooltip ---------- */
const tip = $("#tip");
function showTip(e, html){ tip.innerHTML = html; tip.hidden = false; const w = tip.offsetWidth / 2 + 8; tip.style.left = Math.max(w, Math.min(innerWidth - w, e.clientX)) + "px"; tip.style.top = Math.max(60, e.clientY) + "px"; }
const hideTip = () => { tip.hidden = true; };

/* ---------- side panel ---------- */
const panel = $("#panel"); let panelFor = null, lastFocus = null;
function openPanel(html, key){
  if (panel.hidden) lastFocus = document.activeElement;
  panelFor = key; panel.innerHTML = html; panel.hidden = false; $("#scrim").hidden = false; panel.scrollTop = 0; panel.focus({preventScroll:true});
}
function closePanel(){ if (panel.hidden) return; panel.hidden = true; $("#scrim").hidden = true; panelFor = null; FT.markSelected(null); lastFocus && lastFocus.focus && lastFocus.focus({preventScroll:true}); }
const panelHead = t => `<div class="phead"><b>${esc(t)}</b><button class="x" data-close aria-label="Close">${icon("x")}</button></div>`;
panel.addEventListener("scroll", () => { const h = panel.querySelector(".phead"); h && h.classList.toggle("stuck", panel.scrollTop > 150); });

const eventHTML = (e, self) => `<div class="ev"><div class="meta">${esc([e.d, e.p && PLACES[e.p].n].filter(Boolean).join(" · "))}${e.g ? `<span class="tag">${STATUS[e.g].label}</span>` : ""}</div><strong>${esc(e.t)}</strong>${e.x ? `<p>${esc(e.x)}</p>` : ""}${e.a ? `<button class="doc-l" data-scan="${e.a}"><img src="${thumb(art(e.a))}" alt="">${esc(art(e.a).k)}</button>` : ""}</div>`;

function personHTML(id, tab){
  const p = P[id], line = LINES[p.line], st = STATUS[p.st];
  if (p.living) return `${panelHead(p.n)}<div class="who-is">${plate(id)}<h2>${esc(p.n)}</h2>${p.v ? `<p class="alt">${esc(p.v)}</p>` : ""}<p class="meta">${esc([relation(id), p.fate ? "" : "Living"].filter(Boolean).join(" · "))}</p>
    <div class="acts"><button class="btn" data-show="${id}">Show in tree</button></div></div>
    <h3>Family</h3>${familyHTML(id)}`;
  const scans = ARTIFACTS.filter(a => a.w.includes(id)), evs = EVENTS.filter(e => e.w.includes(id));
  const facts = [["Born", p.b], ["Died", p.d], ["Lived", p.pl], ["Work", p.occ]].filter(f => f[1]);
  const body = {
    story: () => `<div class="grade">${starIcon("#f4ecd0", MAG[p.st])}<span><b>${st.label}</b>${st.desc}</span></div>
      <p class="story">${esc(p.note)}</p>
      ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : ""}
      ${p.more ? `<h3>${p.more.length > 1 ? "Photos" : "Photo"}</h3><div class="photos">${p.more.map(([src, t]) => `<figure><img src="${src}" alt="${esc(p.n)}. ${esc(t)}"><figcaption>${esc(t)}</figcaption></figure>`).join("")}</div><p class="pcred">${p.more.length > 1 ? "Photos" : "Photo"}: ${esc(p.pc)}</p>` : ""}
      ${scans.length ? `<h3>Artifacts · ${scans.length}</h3><div class="strip">${scans.map(a => `<button data-scan="${a.id}"><img src="${thumb(a)}" alt="">${esc(a.t)}</button>`).join("")}</div>` : ""}
      ${evs.length ? `<h3>Life events</h3>${evs.map(e => eventHTML(e, id)).join("")}` : ""}`,
    family: () => familyHTML(id) + (p.fam ? `<h3>Others in the records</h3><p>${esc(p.fam)}</p>` : "") + (p.by ? "" : `<h3>Line of descent</h3>${lineage(id).reverse().slice(1).map(x => personRow(x)).join("")}`),
    sources: () => (p.rec ? `<ul class="recs">${p.rec.map(r => `<li>${esc(r)}</li>`).join("")}</ul>` : `<p>No record of this person’s own has been found. The name comes from a relative’s record.</p>`)
      + (scans.length ? `<h3>Scans</h3>${scans.map(a => `<button class="doc-l" data-scan="${a.id}"><img src="${thumb(a)}" alt="">${esc(a.t)}, ${a.y}</button>`).join("<br>")}` : ""),
    next: () => `<h3 style="margin-top:0">What would take this line further</h3><p class="story">${esc(line.next)}</p>`
  };
  return `${panelHead(p.n)}<div class="who-is">${plate(id)}<h2>${esc(p.n)}</h2>${p.v ? `<p class="alt">${esc(p.v)}</p>` : ""}
    <p class="meta">${esc([relation(id), p.yr].filter(Boolean).join(" · "))}</p>
    ${p.heb ? `<p class="heb" lang="he" dir="auto">${esc(p.heb)}</p>` : ""}${p.ht ? `<p class="meta">${esc(p.ht)}</p>` : ""}
    <div class="acts"><button class="btn" data-show="${p.by || id}">${p.by ? `Show ${esc(P[p.by].n.split(" ")[0])} in tree` : "Show in tree"}</button>${p.f || p.m ? `<button class="btn soft" data-centre="${id}">Start the chart here</button>` : ""}</div></div>
    <div class="ptabs" role="tablist">${[["story","Story"],["family","Family"],["sources","Sources"],["next","Next step"]].slice(0, p.by ? 3 : 4).map(([k, l]) => `<button role="tab" data-ptab="${k}" aria-selected="${k === tab}">${l}</button>`).join("")}</div>
    <div role="tabpanel">${body[tab]()}</div>`;
}
function familyHTML(id){
  const p = P[id], sp = spouse(id), out = [];
  if (p.f) out.push(personRow(p.f, "Father" + (P[p.f].st === "doc" || P[p.f].living ? "" : " · " + STATUS[P[p.f].st].label.toLowerCase())));
  if (p.m) out.push(personRow(p.m, "Mother" + (P[p.m].st === "doc" || P[p.m].living ? "" : " · " + STATUS[P[p.m].st].label.toLowerCase())));
  if (sp) out.push(personRow(sp, p.wife || p.husband || P[sp].wife || P[sp].husband ? "The other parent" : "Married, or the other parent"));
  if (childOf[id]) out.push(personRow(childOf[id], "Child in this tree"));
  const {sibs, half, wife, husband} = KIN, inHalf = half.includes(id), full = ["root", ...sibs];
  if (id === "pf" && wife) out.push(personRow(wife, "Married"));
  if (id === wife) out.push(personRow("pf", "Married"));
  if (id === "pm" && husband) out.push(personRow(husband, "Married"));
  if (id === husband) out.push(personRow("pm", "Married"));
  if (childOf[id] === "root") for (const b of sibs) out.push(personRow(b, "Child in this tree"));
  if (id === "pf" || id === wife) for (const b of half) out.push(personRow(b, "Child in this tree"));
  if (full.includes(id)) { for (const b of full) if (b !== id) out.push(personRow(b, P[b].s === "F" ? "Sister" : "Brother")); for (const b of half) out.push(personRow(b, "Half-sibling")); }
  if (inHalf) { for (const b of half) if (b !== id) out.push(personRow(b, "Sibling")); for (const b of full) out.push(personRow(b, P[b].s === "F" ? "Half-sister" : "Half-brother")); }
  if (p.kin && !p.by) out.push(`<h3>Other relatives</h3>`);
  for (const [k, how] of p.kin || []) out.push(personRow(k, [how, P[k].yr].join(" · ")));
  return out.join("") + (p.f || p.m || p.living || p.by ? "" : `<p class="meta">Parents not known yet.</p>`);
}
function openPerson(id, tab = "story"){ openPanel(personHTML(id, tab), "person-" + id); FT.markSelected(id); }

/* ---------- clicks that work everywhere ---------- */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-person],[data-scan],[data-close],[data-show],[data-centre],[data-ptab],[data-place]"); if (!t) return;
  const d = t.dataset;
  if (d.person) { FT.closeViewer(); closePalette(); openPerson(d.person); }
  else if (d.scan) { closePalette(); FT.openViewer(d.scan); }
  else if (d.place) { closePalette(); go("places"); FT.openPlace(d.place, true); }
  else if (d.ptab) { const id = panelFor.slice(7), y = panel.scrollTop; openPerson(id, d.ptab); panel.scrollTop = Math.min(y, 210); panel.querySelector(`[data-ptab=${d.ptab}]`).focus({preventScroll:true}); }
  else if (d.show) { closePanel(); go("tree"); FT.showInTree(d.show); }
  else if (d.centre) { closePanel(); go("tree"); FT.centreOn(d.centre); }
  else closePanel();
});
$("#scrim").addEventListener("click", closePanel);

/* ---------- search ---------- */
const palette = $("#palette"), q = $("#q"), hits = $("#hits"); let at = 0;
const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase();
function search(){
  const v = norm(q.value.trim()), ok = s => norm(s).includes(v);
  const people = Object.keys(P).filter(i => ok(P[i].n + " " + (P[i].v || ""))).sort((a, b) => GEN[a] - GEN[b]).slice(0, v ? 8 : 6);
  const places = v ? Object.keys(PLACES).filter(i => ok(PLACES[i].n + " " + PLACES[i].r)).slice(0, 4) : [];
  const scans = v ? ARTIFACTS.filter(a => ok(a.t + " " + a.k + " " + a.y)).slice(0, 5) : [];
  hits.innerHTML = [...people.map(i => personRow(i)),
    ...places.map(i => `<button class="row" data-place="${i}"><span class="av" style="background:#dfe8e6">◦</span><span><b>${esc(PLACES[i].n)}</b><small>Place · ${esc(PLACES[i].r)}</small></span></button>`),
    ...scans.map(a => `<button class="row" data-scan="${a.id}"><img class="av" src="${thumb(a)}" alt="" style="object-fit:cover"><span><b>${esc(a.t)}</b><small>${esc(a.k)} · ${a.y}</small></span></button>`)
  ].map(h => `<li>${h}</li>`).join("") || `<li class="meta" style="padding:14px">No match for “${esc(q.value)}”.</li>`;
  at = 0; mark();
}
const mark = () => hits.querySelectorAll(".row").forEach((r, i) => { r.classList.toggle("at", i === at); if (i === at) r.scrollIntoView({block:"nearest"}); });
function openPalette(){ closeMenu(); palette.hidden = false; $("#scrim").hidden = false; q.value = ""; search(); q.focus(); }
function closePalette(){ if (palette.hidden) return; palette.hidden = true; if (panel.hidden) $("#scrim").hidden = true; }
q.addEventListener("input", search);
$("#scrim").addEventListener("click", closePalette);
$("#searchBtn").addEventListener("click", openPalette);
palette.addEventListener("keydown", e => {
  const n = hits.querySelectorAll(".row").length;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : n - 1)) % (n || 1); mark(); }
  if (e.key === "Enter" && e.target === q) { const r = hits.querySelectorAll(".row")[at]; r && r.click(); }
});
addEventListener("keydown", e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palette.hidden ? openPalette() : closePalette(); }
  if (e.key === "Escape") { if (!palette.hidden) closePalette(); else if (!menu.hidden) closeMenu(); else if (!$("#viewer").hidden) FT.closeViewer(); else closePanel(); }
});

/* ---------- the guide ---------- */
function guide(){
  openPanel(`${panelHead("How to read this tree")}<h2>How to read this tree</h2>
    <p class="story">Each name stands on a record, and the colour shows how strong that record is.</p>
    ${["doc","prob","poss","hyp"].map(s => `<div class="grade" style="background:none;padding:6px 0;margin:0"><i class="sw ${s}"></i><span><b>${STATUS[s].label}</b>${STATUS[s].desc}</span></div>`).join("")}
    <h3>Colours</h3><p>Each colour is one grandparent. Green is Mezisko, blue is Goldenberg and Rang, and pink is Moskowitz, Trilling and Rozenbaum. Tan is a line that is not traced.</p>
    <h3>Four ways to draw it</h3><p>Open the menu at the top left and choose a chart. The site opens on the <b>Star atlas</b>: a brighter star has better evidence, and an open circle is only an idea. <b>Fan chart</b> and <b>Pedigree</b> show the years and the evidence in more detail. In the <b>Paper-cut</b>, a dashed hole is a parent who is not known yet.</p>
    <h3>Moving around</h3><p>Drag to move. Pinch, or hold Ctrl or ⌘ and scroll, to zoom. The + and − keys also zoom, and 0 fits the page. Point at a star to light the line from that person to ${esc(P.root.n.split(" ")[0])}. On a phone, select the person and then “Show in tree”. Select a person to read about them. “Start the chart here” draws only that person and their ancestors.</p>
    <h3>Walk around the side</h3><p>On the star atlas, the third button at the top left turns the sky. The atlas is flat only from the front: from the side, each generation is further back. Drag, or use the arrow keys, to turn it. “Back to the front” or Escape returns you to the flat atlas.</p>
    ${FT.skyNotes?.() ? `<h3>The zodiac figures</h3><p>${FT.skyNotes()}</p>` : ""}
    <h3>Empty slots</h3><p>In the fan chart, a thin dotted cell at the end of a line means that the parents are not known yet.</p>
    <h3>Sources</h3><p>Civil and rabbinate registers of Przemyśl, Międzyrzec Podlaski, Warsaw, Iași, Griva, Dvinsk and Kharkiv; Lithuanian and Courland family lists; New York vital records, naturalizations and ship manifests; gravestones; and family knowledge. The credit for each portrait is below the portrait. Certificate numbers are covered in the scans. Research as of 23 December 2026.</p>`, "guide");
}
$("#helpBtn").addEventListener("click", guide);
$("#logo").addEventListener("click", e => openMenu(e.currentTarget, [{t:"How to read this tree", f:guide}, {t:"Back to the start of the tree", f:() => { closePanel(); go("tree"); FT.centreOn("root"); }}, {t:"Read the summary", f:() => { closePanel(); go("summary"); }}], i => i.f()));

/* ---------- router ---------- */
const VIEWS = ["tree", "artifacts", "timeline", "places", "summary"]; let view = null;
const setup = {};                       /* each view adds {ctl, seg, show} */
function go(name){ if (location.hash !== "#" + name) { try { history.pushState(null, "", "#" + name); } catch { /* some frames refuse this */ } } route(name); }
function route(to){
  const h = typeof to === "string" ? to : location.hash.slice(1), name = VIEWS.includes(h) ? h : "tree"; if (name === view) return;
  view = name; document.body.dataset.view = name; closeMenu(); hideTip();
  VIEWS.forEach(v => { $("#v-" + v).hidden = v !== name; });
  document.querySelectorAll("#tabs a").forEach(a => a.hash === "#" + name ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  const s = setup[name]; $("#ctl").innerHTML = s.ctl ? s.ctl() : ""; $("#topSeg").hidden = !s.seg; $("#topSeg").innerHTML = s.seg ? s.seg() : "";
  glide(); s.show && s.show();
}
function glide(){ const a = $("#tabs [aria-current]"), g = $(".glide"); if (a) { g.style.width = a.offsetWidth + "px"; g.style.transform = `translateX(${a.offsetLeft}px)`; } }
$("#tabs").addEventListener("click", e => { const a = e.target.closest("a"); if (a) { e.preventDefault(); closePanel(); go(a.hash.slice(1)); } });
addEventListener("hashchange", route); addEventListener("popstate", route);
$("#ctl").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setup[view].click(b); });
$("#topSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setup[view].pick(b.dataset.v); });
