const test = require("node:test");
const assert = require("node:assert");
const { levelOf, dayLevels, verdict, headline, parseForecast, unsafeDay, addAir } = require("../web/rules.js");

const APRIL = ["2026-04-10", "2026-04-11", "2026-04-12"];

test("thresholds", () => {
  for (const [hz, value, want] of [["rain", 43.9, "low"], ["rain", 44, "medium"], ["rain", 89, "high"],
    ["heat", 32.9, "low"], ["heat", 33, "medium"], ["heat", 35, "high"],
    ["wind", 39.9, "low"], ["wind", 40, "medium"], ["wind", 62, "high"]])
    assert.strictEqual(levelOf(hz, value, "2026-04-01", "Dhaka"), want, `${hz} ${value}`);
});

test("haor flood only in season and only in the three districts", () => {
  for (const [date, want] of [["2026-03-14", "offseason"], ["2026-03-15", "high"], ["2026-05-15", "high"], ["2026-05-16", "offseason"]])
    assert.strictEqual(levelOf("flood", 100, date, "Netrakona"), want, date);
  assert.strictEqual(levelOf("flood", 100, "2026-04-01", "Dhaka"), "notapplicable");
});

test("missing values never read as low", () => {
  assert.strictEqual(levelOf("rain", null, "2026-04-01", "Dhaka"), "nodata");
  assert.deepStrictEqual(dayLevels("rain", null, APRIL, "Dhaka"), ["nodata", "nodata", "nodata"]);
  assert.strictEqual(verdict(["low", "nodata", "low"]).level, "nodata");
});

test("verdict takes the worst day and says which", () => {
  assert.deepStrictEqual(verdict(["low", "high", "medium"]), { level: "high", day: 1 });
  assert.deepStrictEqual(verdict(["nodata", "low", "medium"]), { level: "medium", day: 2 });
  assert.deepStrictEqual(verdict(["low", "low", "offseason"]), { level: "low", day: -1 });
  assert.deepStrictEqual(verdict(["offseason", "offseason", "offseason"]), { level: "offseason", day: -1 });
});

test("headline hazard prefers danger, then missing data", () => {
  const v = (level) => ({ level, day: -1 });
  assert.strictEqual(headline({ flood: v("offseason"), rain: v("low"), wind: v("nodata"), heat: v("low"), air: v("low") }), "wind");
  assert.strictEqual(headline({ flood: v("medium"), rain: v("low"), wind: v("low"), heat: v("high"), air: v("high") }), "heat");
});

test("forecast is matched to districts, short answers are rejected", () => {
  const one = { daily: { time: APRIL, precipitation_sum: [1, 2, 3], temperature_2m_max: [30, 31, 32], wind_gusts_10m_max: [9, 8, 7] } };
  const got = parseForecast([one, one], ["Dhaka", "Bogura"]);
  assert.deepStrictEqual(got.days, APRIL);
  assert.deepStrictEqual(got.by.Bogura, { rain: [1, 2, 3], heat: [30, 31, 32], wind: [9, 8, 7] });
  assert.throws(() => parseForecast([one], ["Dhaka", "Bogura"]));
});

test("first day when rain or wind makes the field unsafe", () => {
  const w = (rain, wind) => ({ rain, wind });
  assert.strictEqual(unsafeDay(w([100, 0, 0], [10, 10, 10]), APRIL, "Dhaka"), 0);
  assert.strictEqual(unsafeDay(w([0, 0, 0], [20, 45, 70]), APRIL, "Dhaka"), 1);
  assert.strictEqual(unsafeDay(w([0, 0, 43], [39, 0, 0]), APRIL, "Dhaka"), -1);
  assert.strictEqual(unsafeDay(null, APRIL, "Dhaka"), -1);
});

test("air quality limits", () => {
  for (const [value, want] of [[100, "low"], [101, "medium"], [150, "medium"], [151, "high"], [null, "nodata"]])
    assert.strictEqual(levelOf("air", value, "2026-12-22", "Dhaka"), want, `${value}`);
});

test("hourly air values become a daily peak, and thin days stay unknown", () => {
  const time = [], us_aqi = [];
  APRIL.forEach((day, d) => { for (let h = 0; h < 24; h++) { time.push(`${day}T${String(h).padStart(2, "0")}:00`); us_aqi.push(d === 2 && h > 10 ? null : 50 + h + d * 100); } });
  const forecast = { days: APRIL, by: { Dhaka: {}, Bogura: {} } };
  addAir(forecast, [{ hourly: { time, us_aqi } }, { hourly: { time, us_aqi } }], ["Dhaka", "Bogura"]);
  assert.deepStrictEqual(forecast.by.Dhaka.air, [73, 173, null]);
  assert.throws(() => addAir(forecast, [{}], ["Dhaka", "Bogura"]));
});
