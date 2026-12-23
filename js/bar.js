/* The three controls: menu, search and sound. Everything else is in the menu. */
{
  const bar = $("#bar"), sheet = $("#sheet"), mb = $("#menuBtn"), sb = $("#soundBtn"), NAMES = {tree:"Tree", artifacts:"Artifacts", timeline:"Timeline", places:"Places", summary:"Summary"};
  const pick = (k, list, on) => `<div class="opts" role="group" aria-label="${k}"><h2>${k}</h2><div>${list.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${v == on}">${esc(t)}</button>`).join("")}</div></div>`;
  function draw(){
    const t = FT.chart, sky = t.S.kind === "sky"; let h = pick("View", VIEWS.map(v => [v, NAMES[v]]), view);
    if (view === "tree") {
      h += pick("Chart", Object.entries(t.KINDS), t.S.kind);
      h += `<label class="sel">Generations<select data-k="Generations">${[3,4,5,6,7,8,9].map(n => `<option value="${n}" ${t.gens() === n ? "selected" : ""}>${n === 9 ? "All" : n}</option>`).join("")}</select></label><label class="sel">Evidence<select data-k="Evidence">${t.LEVELS.map(l => `<option value="${l.v}" ${l.v === t.S.level ? "selected" : ""}>${l.t}</option>`).join("")}</select></label>`;
      if (sky) h += `<div class="keys"><h2>Key</h2><ul>${t.KEY.map(([p, n]) => `<li><svg viewBox="0 0 28 20">${p}</svg>${n}</li>`).join("")}</ul></div>`;
    }
    h += `<div class="foot"><button data-k="help">How to read this tree</button>${view === "tree" && sky && FT.skyNotes() ? `<p>The guide lists the mosaic photos, their authors and licenses.</p>` : ""}</div>`; sheet.innerHTML = h;
  }
  const shut = back => { if (sheet.hidden) return; sheet.hidden = true; mb.setAttribute("aria-expanded", false); back && mb.focus(); };
  mb.addEventListener("click", () => { if (!sheet.hidden) return shut(); draw(); sheet.hidden = false; mb.setAttribute("aria-expanded", true); sheet.querySelector("button").focus({preventScroll:true}); });
  const act = (k, v) => { const t = FT.chart; if (k === "View") { closePanel(); go(v); } if (k === "Chart") t.S.kind = v; if (k === "Generations") t.S[t.S.kind === "cut" ? "cutGens" : "gens"] = +v; if (k === "Evidence") t.level(+v); if (k !== "View") t.render(); };
  sheet.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const {k, v} = b.dataset; if (k === "help") { shut(); return guide(); } act(k, v); if (k === "View") return shut(); draw(); sheet.querySelector(`[data-k="${k}"][data-v="${v}"]`)?.focus({preventScroll:true}); });
  sheet.addEventListener("change", e => act(e.target.dataset.k, e.target.value));
  addEventListener("pointerdown", e => { if (!sheet.contains(e.target) && !mb.contains(e.target)) shut(); }, true);
  $("#findBtn").addEventListener("click", () => { shut(); $("#searchBtn").click(); });

  /* sound: on from the first press, unless this visitor turned it off before */
  let muted = false; try { muted = localStorage.getItem("ft-muted") === "1"; } catch { /* no storage */ }
  const show = () => { sb.setAttribute("aria-pressed", !muted); sb.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off"); sb.title = sb.getAttribute("aria-label"); };
  const sync = () => { if (FT.sound.on === muted) FT.sound.toggle(); };
  const first = e => { if (!e.isTrusted || sb.contains(e.target) || ["Tab", "Shift", "Escape"].includes(e.key)) return; ["click", "keydown"].forEach(t => removeEventListener(t, first, true)); sync(); };
  ["click", "keydown"].forEach(t => addEventListener(t, first, true));
  sb.addEventListener("click", () => { ["click", "keydown"].forEach(t => removeEventListener(t, first, true)); muted = !muted; try { localStorage.setItem("ft-muted", muted ? "1" : "0"); } catch { /* no storage */ } show(); sync(); }); show();

  /* keyboard: + and - zoom, 0 fits the page, Escape shuts the menu */
  addEventListener("keydown", e => { if (e.key === "Escape") return shut(true); if (view !== "tree" || e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || !$("#panel").hidden || !sheet.hidden) return; const f = {"+":1.3, "=":1.3, "-":1 / 1.3}[e.key]; if (f) FT.chart.zoom(f); if (e.key === "0") FT.chart.zoom(0); });
  /* the controls go quiet while a person explores the sky */
  let t; const wake = () => { bar.classList.remove("quiet"); clearTimeout(t); t = setTimeout(() => sheet.hidden && view === "tree" && bar.classList.add("quiet"), 3500); };
  ["pointermove", "pointerdown", "keydown", "focusin"].forEach(n => addEventListener(n, () => $("#tree").classList.contains("drag") ? bar.classList.add("quiet") : wake(), {passive:true})); wake();
}
