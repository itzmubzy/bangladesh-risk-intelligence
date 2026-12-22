const DISTRICTS = {
  Sunamganj: { bn: "সুনামগঞ্জ", at: [25.07, 91.40] },
  Netrokona: { bn: "নেত্রকোনা", at: [24.88, 90.73] },
  Habiganj: { bn: "হবিগঞ্জ", at: [24.37, 91.42] },
};
let lang = "bn";
let data = null;
let rain = null; // null: loading, false: failed

const t = (bn, en) => (lang === "bn" ? bn : en);
const name = (d) => t(DISTRICTS[d].bn, d);
const num = (n) => n.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB");
const day = (iso) => new Date(iso + "T00:00:00").toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB",
  { day: "numeric", month: "short", year: "numeric" });

function rows(id, cells) {
  document.getElementById(id).replaceChildren(...cells.map((row, i) => {
    const tr = document.createElement("tr");
    tr.append(...row.map((text) => Object.assign(document.createElement(i ? "td" : "th"), { textContent: text })));
    return tr;
  }));
}

function render() {
  document.documentElement.lang = lang;
  document.getElementById("lang").textContent = t("English", "বাংলা");
  for (const el of document.querySelectorAll("[data-bn]")) el.textContent = el.dataset[lang];

  if (data) {
    const g = data.gate;
    rows("gate", [
      [t("পরীক্ষার শর্ত", "Needed to test the rule"), t("দরকার", "Need"), t("এ পর্যন্ত প্রমাণিত", "Verified so far")],
      [t("বন্যা, ২০০০–২০১৪", "Floods, 2000–2014"), num(5), num(g.tuning_floods)],
      [t("বন্যামুক্ত মৌসুম, ২০০০–২০১৪", "Flood-free seasons, 2000–2014"), num(5), num(g.tuning_dry)],
      [t("বন্যা, ২০১৫–২০২৬ (এখনো সংগ্রহ হয়নি)", "Floods, 2015–2026 (not collected yet)"), num(5), num(g.test_floods)],
    ]);
    rows("events", [
      [t("জেলা", "District"), t("পানি ঢোকার সময়", "Water arrived"), t("বোরো জমিতে পানি", "On Boro land"), t("নির্ভরযোগ্যতা", "Confidence")],
      ...data.events.map((e) => [
        name(e.district),
        `${day(e.earliest_onset)} – ${day(e.latest_onset)}`,
        e.boro_inundation === "yes" ? t("হ্যাঁ", "Yes") : t("অজানা", "Unknown"),
        e.cause === "unknown" ? t("অনিশ্চিত রেকর্ড", "Unconfirmed") : { high: t("বেশি", "High"), medium: t("মাঝারি", "Medium"), low: t("কম", "Low") }[e.confidence],
      ]),
    ]);
  }

  if (rain === false) rows("rain", [[t("বর্তমান তথ্য নেই", "No current data")]]);
  else if (rain) rows("rain", [
    [t("জেলা", "District"), ...rain.days.map(day)],
    ...Object.keys(DISTRICTS).map((d, i) => [name(d),
      ...rain.mm[i].map((v) => (v == null ? t("তথ্য নেই", "no data") : `${num(Math.round(v))} ${t("মিমি", "mm")}`))]),
  ]);
}

function drawMap(shapes) {
  const map = L.map("map", { scrollWheelZoom: false, attributionControl: false });
  const study = (f) => Object.keys(DISTRICTS).find((d) => f.properties.name.replace("Netrakona", "Netrokona") === d);
  const layer = L.geoJSON(shapes, {
    style: (f) => ({ color: "#6d807a", weight: 1, fillColor: study(f) ? "#1b7f9c" : "#cfd8d5", fillOpacity: study(f) ? 0.75 : 0.6 }),
    onEachFeature: (f, l) => l.bindTooltip(() => (study(f) ? name(study(f)) : `${f.properties.name}: ${t("আওতার বাইরে", "not covered")}`)),
  }).addTo(map);
  const focus = L.featureGroup(layer.getLayers().filter((l) => study(l.feature)));
  const fit = () => { map.invalidateSize(); map.fitBounds(focus.getBounds().pad(0.4)); };
  fit();
  new ResizeObserver(fit).observe(document.getElementById("map"));
}

function satellite() {
  const figures = [["2010-03-20", "বন্যার আগে", "Before the flood"], ["2010-05-03", "বন্যার সময়", "During the flood"]];
  document.getElementById("images").append(...figures.map(([date, bn, en]) => {
    const figure = document.createElement("figure");
    const img = Object.assign(document.createElement("img"), {
      loading: "lazy", width: 800, height: 650, alt: `Satellite image of the haor districts, ${date}`,
      src: "https://wvs.earthdata.nasa.gov/api/v1/snapshot?REQUEST=GetSnapshot&CRS=EPSG:4326"
        + `&LAYERS=MODIS_Terra_CorrectedReflectance_Bands721&TIME=${date}&BBOX=24.0,90.5,25.3,92.1&WIDTH=800&HEIGHT=650&FORMAT=image/jpeg`,
    });
    const caption = document.createElement("figcaption");
    caption.dataset.bn = `${bn} (${date})`;
    caption.dataset.en = `${en} (${date})`;
    figure.append(img, caption);
    return figure;
  }));
}

async function json(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

async function forecast() {
  const places = Object.values(DISTRICTS);
  const result = await json("https://api.open-meteo.com/v1/forecast?models=gfs_seamless&daily=precipitation_sum&forecast_days=3&timezone=Asia%2FDhaka"
    + `&latitude=${places.map((p) => p.at[0])}&longitude=${places.map((p) => p.at[1])}`);
  return { days: result[0].daily.time, mm: result.map((r) => r.daily.precipitation_sum) };
}

document.getElementById("lang").addEventListener("click", () => { lang = lang === "bn" ? "en" : "bn"; render(); });
satellite();
render();
const unavailable = (id) => (error) => {
  console.error(error);
  document.getElementById(id).textContent = t("তথ্য আনা যায়নি। পাতাটি আবার লোড করুন।", "Could not load this. Please reload.");
};
json("data.json").then((d) => { data = d; render(); }).catch((e) => { unavailable("gate")(e); unavailable("events")(e); });
json("districts.geojson").then(drawMap).catch(unavailable("map"));
forecast().then((r) => { rain = r; render(); }, () => { rain = false; render(); });
