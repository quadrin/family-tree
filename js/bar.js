/* The controls: menu, search and, on the star atlas, the walk around the side. Everything else is in the menu. */
{
  const bar = $("#bar"), sheet = $("#sheet"), mb = $("#menuBtn"), NAMES = {tree:"Tree", artifacts:"Artifacts", timeline:"Timeline", places:"Places", summary:"Summary"};
  const pick = (k, list, on) => `<div class="opts" role="group" aria-label="${k}"><h2>${k}</h2><div>${list.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${v == on}">${esc(t)}</button>`).join("")}</div></div>`;
  function draw(){
    const t = FT.chart, sky = t.S.kind === "sky"; let h = pick("View", VIEWS.map(v => [v, NAMES[v]]), view);
    if (view === "places") h += pick("People", [["0", "Original map"], ["1", "Extended family"]], t.S.ext ? "1" : "0");
    if (view === "tree") {
      h += pick("Chart", Object.entries(t.KINDS), t.S.kind);
      h += pick("People", [["0", "Ancestors"], ["1", "Extended family"]], t.S.ext ? "1" : "0");
      h += `<label class="sel">Generations<select data-k="Generations">${[3,4,5,6,7,8,9].map(n => `<option value="${n}" ${t.gens() === n ? "selected" : ""}>${n === 9 ? "All" : n}</option>`).join("")}</select></label><label class="sel">Evidence<select data-k="Evidence">${t.LEVELS.map(l => `<option value="${l.v}" ${l.v === t.S.level ? "selected" : ""}>${l.t}</option>`).join("")}</select></label>`;
      if (sky) h += `<div class="keys"><h2>Key</h2><ul>${t.KEY.map(([p, n]) => `<li><svg viewBox="0 0 28 20">${p}</svg>${n}</li>`).join("")}</ul></div>`;
    }
    h += `<div class="foot"><button data-k="help">How to read this tree</button>${view === "tree" && sky && FT.skyNotes() ? `<p>The guide lists the art, its authors and licenses.</p>` : ""}</div>`; sheet.innerHTML = h;
  }
  const shut = back => { if (sheet.hidden) return; sheet.hidden = true; mb.setAttribute("aria-expanded", false); back && mb.focus(); };
  mb.addEventListener("click", () => { if (!sheet.hidden) return shut(); draw(); sheet.hidden = false; mb.setAttribute("aria-expanded", true); sheet.querySelector("button").focus({preventScroll:true}); });
  const act = (k, v) => { const t = FT.chart; if (k === "View") { closePanel(); go(v); } if (k === "Chart") { t.S.kind = v; if (v !== "sky") t.S.ext = false; } if (k === "People") return t.extend(v === "1"); if (k === "Generations") t.S[t.S.kind === "cut" ? "cutGens" : "gens"] = +v; if (k === "Evidence") t.level(+v); if (k !== "View") t.render(); };
  sheet.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const {k, v} = b.dataset; if (k === "help") { shut(); return guide(); } act(k, v); if (k === "View") return shut(); draw(); sheet.querySelector(`[data-k="${k}"][data-v="${v}"]`)?.focus({preventScroll:true}); });
  sheet.addEventListener("change", e => act(e.target.dataset.k, e.target.value));
  addEventListener("pointerdown", e => { if (!sheet.contains(e.target) && !mb.contains(e.target)) shut(); }, true);
  $("#findBtn").addEventListener("click", () => { shut(); $("#searchBtn").click(); });

  /* keyboard: + and - zoom, 0 fits the page, Escape shuts the menu */
  addEventListener("keydown", e => { if (e.key === "Escape") return shut(true); if (view !== "tree" || e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || !$("#panel").hidden || !sheet.hidden) return; const f = {"+":1.3, "=":1.3, "-":1 / 1.3}[e.key]; if (f) FT.chart.zoom(f); if (e.key === "0") FT.chart.zoom(0); });
  /* the controls go quiet while a person explores the sky */
  let t; const wake = () => { bar.classList.remove("quiet"); clearTimeout(t); t = setTimeout(() => sheet.hidden && view === "tree" && bar.classList.add("quiet"), 3500); };
  ["pointermove", "pointerdown", "keydown", "focusin"].forEach(n => addEventListener(n, () => $("#tree").classList.contains("drag") ? bar.classList.add("quiet") : wake(), {passive:true})); wake();
}
