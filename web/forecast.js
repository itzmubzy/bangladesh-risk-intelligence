// Weather and air forecasts for the district points. Used by the home page and the farmer view.
async function getJSON(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

async function loadForecast(names) {
  const points = await getJSON("points.json"); // same points as the daily archive
  const where = `&forecast_days=3&timezone=Asia%2FDhaka&latitude=${names.map((n) => points[n][0])}&longitude=${names.map((n) => points[n][1])}`;
  const result = parseForecast(await getJSON("https://api.open-meteo.com/v1/forecast?models=gfs_seamless"
    + "&daily=precipitation_sum,temperature_2m_max,wind_gusts_10m_max" + where), names);
  // a separate service: if it fails, only air quality shows no data
  try {
    addAir(result, await getJSON("https://air-quality-api.open-meteo.com/v1/air-quality?hourly=us_aqi" + where), names);
  } catch (error) { console.error(error); }
  return result;
}
