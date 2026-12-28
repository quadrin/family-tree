/* Build the Places index on a change of family or period, never during a pan.
   The timeline keeps its own text, order and list of participants. */
FT.mapData = (extended, lo = 0, hi = 9999) => {
  const byPlace = new Map(), moves = [];
  const eligible = id => P[id] && !P[id].living && P[id].fate !== "unknown";
  const inPeriod = y => y == null ? lo === 0 && hi === 9999 : y >= lo && y <= hi;
  function add(e) {
    if (!PLACES[e.p] || !inPeriod(e.y)) return;
    if (!byPlace.has(e.p)) byPlace.set(e.p, []);
    byPlace.get(e.p).push(e);
  }
  for (const e of EVENTS) {
    const w = e.w.filter(eligible);
    if (w.length) add({...e, w});
  }
  for (const m of MOVES) {
    const w = m.w.filter(eligible);
    if (inPeriod(m.y) && w.length) moves.push({...m, w});
  }
  if (!extended) return {byPlace, moves};

  // Check the subject and type as well as the year. A birth and a death
  // can be less than a day apart, and registers often mention the parents.
  function vital(id, kind) {
    const person = P[id], p = FT.placeFor(person[kind + "p"]);
    if (!p) return;
    const date = person[kind], year = String(date).match(/\b\d{4}\b/), y = year ? +year[0] : null;
    if (!inPeriod(y)) return;
    const birth = kind === "b", subjects = birth ? "births" : "deaths";
    const title = birth ? /\b(born|births?)\b/i : /\b(die|dies|death)\b/i;
    const prior = byPlace.get(p)?.find(e => e.y === y &&
      (e[subjects] ? e[subjects].includes(id) : e.w.includes(id) && title.test(e.t)));
    if (prior) {
      if (!prior.w.includes(id)) {
        prior.w.push(id);
        if (/^probably/i.test(date)) prior.x = (prior.x || "") + " The identification with " + person.n + " remains uncertain.";
      }
      return;
    }
    add({p, y, d:date || "Year unknown", t:person.n + (birth ? " is born" : " dies"),
      x:person[kind + "n"], w:[id], g:person.st === "doc" ? undefined : person.st});
  }

  // A place in a register need not be a birth, death or move. Keep
  // explicit years and add an undated entry only for an unrepresented place.
  function locations(id) {
    const person = P[id];
    if (!person.pl) return;
    for (const item of person.pl.split(/; (?:later )?|, then | and /)) {
      const date = item.match(/(?:, (by )?(\d{4})| \((\d{4})\))$/);
      const p = FT.placeFor(date ? item.slice(0, date.index) : item);
      const y = date ? +(date[2] || date[3]) : null;
      if (!p || !inPeriod(y)) continue;
      if (byPlace.get(p)?.some(e => e.w.includes(id) && (y == null || e.y === y))) continue;
      add({p, y, d:date ? (date[1] || "") + y : "Year unknown",
        t:person.n + " appears in records for " + PLACES[p].n, w:[id]});
    }
  }

  // Documented journeys live with the traveller. A destination alone
  // gives an event. Only draw a band when the other endpoint is known.
  function journey(id, trip, i) {
    const {from, to, y, t, x, g} = trip, d = trip.d || String(y);
    if (!PLACES[to] || !inPeriod(y)) return;
    const w = [...new Set([id, ...(trip.with || [])])].filter(eligible);
    const prior = trip.join && byPlace.get(to)?.find(e => e.y === y && e.w.includes(id));
    if (prior) prior.w = [...new Set([...prior.w, ...w])];
    else add({p:to, y, d, t, x, g, w});
    if (!PLACES[from]) return;
    if (trip.departure) add({p:from, y, d:String(y), t:trip.departure, w, g});
    moves.push({id:"trip-" + id + "-" + i, from, to, y, d, w, g, c:P[id].line,
      name:trip.family || P[id].n, x:x || t});
  }

  for (const id of EXT) {
    if (!eligible(id)) continue;
    vital(id, "b");
    vital(id, "d");
    P[id].trips?.forEach((trip, i) => journey(id, trip, i));
  }
  for (const id of EXT) if (eligible(id)) locations(id);
  for (const events of byPlace.values()) events.sort((a, b) => (a.y ?? Infinity) - (b.y ?? Infinity));
  return {byPlace, moves};
};
