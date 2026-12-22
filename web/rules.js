// Demo rules, untested against real events. Shared by the page and tests/rules.test.js.
const HAOR = ["Sunamganj", "Netrakona", "Habiganj"];
const HZ = ["flood", "rain", "wind", "heat", "air"]; // also the tie order for the headline hazard
const LIMITS = { flood: [89, 44], rain: [89, 44], heat: [35, 33], wind: [62, 40], air: [151, 101] }; // [high, medium]

function levelOf(hz, value, date, district) {
  if (hz === "flood") {
    if (!HAOR.includes(district)) return "notapplicable";
    const md = date.slice(5);
    if (md < "03-15" || md > "05-15") return "offseason";
  }
  if (typeof value !== "number" || !isFinite(value)) return "nodata";
  const [high, medium] = LIMITS[hz];
  return value >= high ? "high" : value >= medium ? "medium" : "low";
}

const valuesFor = (hz, weather) => weather?.[hz === "flood" ? "rain" : hz];

function dayLevels(hz, weather, dates, district) {
  return dates.map((date, i) => levelOf(hz, valuesFor(hz, weather)?.[i], date, district));
}

// Missing data must never fall through to "low".
function verdict(levels) {
  for (const level of ["high", "medium", "nodata", "low", "offseason"]) {
    const day = levels.indexOf(level);
    if (day >= 0) return { level, day: level === "high" || level === "medium" ? day : -1 };
  }
  return { level: "notapplicable", day: -1 };
}

function headline(verdicts) {
  for (const level of ["high", "medium", "nodata", "low"]) {
    const hz = HZ.find((h) => verdicts[h].level === level);
    if (hz) return hz;
  }
  return "rain";
}

// First day with medium or high rain or wind: nobody should be sent into the field then.
function unsafeDay(weather, dates, district) {
  const rain = dayLevels("rain", weather, dates, district), wind = dayLevels("wind", weather, dates, district);
  return dates.findIndex((_, i) => [rain[i], wind[i]].some((l) => l === "medium" || l === "high"));
}

// Daily peak of the hourly US AQI. A day with under 18 hours is unknown, not clean.
function addAir(forecast, result, names) {
  if (!Array.isArray(result) || result.length !== names.length) throw new Error("unexpected air forecast");
  names.forEach((name, i) => {
    const { time, us_aqi } = result[i].hourly;
    forecast.by[name].air = forecast.days.map((day) => {
      const values = us_aqi.filter((v, k) => time[k].startsWith(day) && typeof v === "number");
      return values.length >= 18 ? Math.max(...values) : null;
    });
  });
}

function parseForecast(result, names) {
  if (!Array.isArray(result) || result.length !== names.length) throw new Error("unexpected forecast");
  const by = {};
  names.forEach((name, i) => {
    const d = result[i].daily;
    by[name] = { rain: d.precipitation_sum, heat: d.temperature_2m_max, wind: d.wind_gusts_10m_max };
  });
  return { days: result[0].daily.time, by };
}

if (typeof module !== "undefined") module.exports = { HAOR, HZ, levelOf, dayLevels, verdict, headline, valuesFor, unsafeDay, addAir, parseForecast };
