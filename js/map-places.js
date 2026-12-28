/* Additional places for the family map. Coordinates are [longitude, latitude]
   for a town, district or port, never a household. */
{
  const places = FT.PLACES;
  Object.assign(places, {
    bakalarzewo:{n:"Bakałarzewo", r:"Poland", at:[22.652,54.094]},
    lancut:{n:"Łańcut", r:"Poland", at:[22.232,50.069]},
    bucharest:{n:"Bucharest", r:"Romania", at:[26.103,44.427]},
    kamianets:{n:"Kamianets-Podilskyi", r:"Podolia · now Ukraine", at:[26.585,48.679]},
    riga:{n:"Riga", r:"Now Latvia", at:[24.106,56.949]},
    liepaja:{n:"Liepāja", r:"Latvia", at:[21.011,56.505]},
    lida:{n:"Lida", r:"Now Belarus", at:[25.284,53.894]},
    minsk:{n:"Minsk", r:"Belarus", at:[27.562,53.903]},
    hamburg:{n:"Hamburg", r:"Port of Hamburg, Germany", at:[9.966,53.542]},
    london:{n:"London", r:"England", at:[-.128,51.507]},
    islington:{n:"Islington", r:"London, England", at:[-.103,51.538]},
    toronto:{n:"Toronto", r:"Ontario, Canada", at:[-79.383,43.653]},
    nyc:{n:"New York City", r:"New York", at:[-73.918,40.694]},
    queens:{n:"Queens", r:"New York", at:[-73.794,40.728]},
    arverne:{n:"Arverne", r:"New York", at:[-73.795,40.590]},
    portChester:{n:"Port Chester", r:"New York", at:[-73.666,41.001]},
    monsey:{n:"Monsey", r:"New York", at:[-74.068,41.112]},
    newburgh:{n:"Newburgh", r:"New York", at:[-74.011,41.504]},
    ellenville:{n:"Ellenville", r:"New York", at:[-74.395,41.717]},
    newark:{n:"Newark", r:"New Jersey", at:[-74.172,40.736]},
    chatham:{n:"Chatham", r:"New Jersey", at:[-74.384,40.740]},
    millburn:{n:"Millburn", r:"New Jersey", at:[-74.304,40.725]},
    fallRiver:{n:"Fall River", r:"Massachusetts", at:[-71.156,41.702]},
    lenox:{n:"Lenox", r:"Massachusetts", at:[-73.285,42.356]},
    hartford:{n:"Hartford", r:"Connecticut", at:[-72.685,41.764]},
    stamford:{n:"Stamford", r:"Connecticut", at:[-73.539,41.053]},
    dc:{n:"Washington, D.C.", r:"District of Columbia", at:[-77.037,38.907]},
    jacksonville:{n:"Jacksonville", r:"Florida", at:[-81.656,30.332]},
    fortMyers:{n:"Fort Myers", r:"Florida", at:[-81.872,26.641]},
    coralGables:{n:"Coral Gables", r:"Florida", at:[-80.268,25.721]},
    stPeteBeach:{n:"St. Pete Beach", r:"Florida", at:[-82.742,27.725]},
    scottsdale:{n:"Scottsdale", r:"Arizona", at:[-111.926,33.495]},
    vegas:{n:"Las Vegas", r:"Nevada", at:[-115.140,36.170]},
    sanJose:{n:"San Jose", r:"California", at:[-121.886,37.338]}
  });

  // Match complete names. Bare “New York”, counties and uncertain towns stay unplaced.
  const key = s => s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f.]/g, "").replace(/ł/g, "l");
  const names = new Map();
  const add = (id, ...values) => values.forEach(s => names.set(key(s), id));
  for (const [id, p] of Object.entries(places)) add(id, p.n, p.n + ", " + p.r);
  add("miedzyrzec", "Międzyrzec");
  add("przemysl", "Przemyśl, Galicia", "Przemyśl hospital", "Jewish hospital, Przemyśl", "Judengasse, Przemyśl");
  add("sereje", "Seirijai", "Sereje (Seirijai), Suwałki");
  add("sambor", "Sambir", "Sambor, Galicia");
  add("friedrichstadt", "Friedrichstadt, Russian Empire", "Friedrichstadt, Courland", "Jaunjelgava");
  add("jakobstadt", "Jakobstadt, Courland", "Jēkabpils");
  add("griva", "Griva, Courland");
  add("dvinsk", "Daugavpils", "Daugavpils (Dvinsk)", "Dünaburg");
  add("kharkiv", "Kharkov");
  add("kamianets", "Kamentz Pod., Russian Empire", "Kamenetz-Podolsk");
  add("lida", "Lida, Russian Empire");
  add("hamburg", "Port of Hamburg", "Hamburg, Germany");
  add("islington", "Islington, London");
  add("toronto", "Toronto, Canada");
  add("bronx", "Bronx", "Bronx, New York");
  add("manhattan", "Mount Sinai Hospital, Manhattan");
  add("seattle", "Seattle", "Seattle area", "Bellevue, Washington", "Seattle, Washington");
  add("stPeteBeach", "St. Petersburg Beach, Florida");

  FT.placeFor = value => {
    if (typeof value !== "string") return;
    // In the registers, a house number or street sometimes precedes the town.
    const s = key(value)
      .replace(/^house \d+, (?:brzeska street, |judengasse, )?/, "")
      .replace(/^(?:3 maja|dobromilska|ogrodowa|ratuszowa|slowackiego) \d+, /, "")
      .replace(/^\d+ [a-z ]+ (?:street|st), /, "");
    return names.get(s);
  };
}
