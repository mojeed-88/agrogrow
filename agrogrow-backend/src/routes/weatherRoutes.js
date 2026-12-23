const router = require("express").Router();
const auth = require("../middleware/auth");

// Open-Meteo provides forecast data without an API key for this learning/demo project.
router.get("/", auth, async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  if (req.query.lat === undefined || req.query.lon === undefined || !Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return res.status(400).json({ message: "Provide valid latitude (-90 to 90) and longitude (-180 to 180)." });
  }
  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude: String(lat), longitude: String(lon),
      daily: "weather_code,temperature_2m_max,precipitation_sum,relative_humidity_2m_mean",
      forecast_days: "5", timezone: "auto"
    });
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Weather provider request failed.");
    const data = await response.json();
    const descriptions = { 0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Depositing rime fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain", 80: "Rain showers", 81: "Rain showers", 82: "Heavy rain showers", 95: "Thunderstorm" };
    const forecast = (data.daily?.time || []).map((time, index) => ({
      time,
      description: descriptions[data.daily.weather_code[index]] || "Weather conditions",
      temperatureC: data.daily.temperature_2m_max[index],
      rainfallMm: data.daily.precipitation_sum[index] ?? 0,
      humidity: data.daily.relative_humidity_2m_mean[index] ?? 0
    }));
    return res.json({ location: `Forecast for ${lat.toFixed(2)}, ${lon.toFixed(2)}`, forecast });
  } catch (error) {
    console.error("Weather request failed:", error.message);
    return res.status(502).json({ message: "Unable to retrieve the weather forecast right now." });
  }
});
module.exports = router;
