import { Problem } from "./validate";
import type { Row } from "./fields";

async function get(url: string, params: Record<string, string>, seconds: number) {
  const response = await fetch(url + "?" + new URLSearchParams(params), {
    next: { revalidate: seconds },
    signal: AbortSignal.timeout(4500),
  });
  if (!response.ok) throw new Error("Weather service unavailable");
  return response.json();
}
type City = { name: string; country?: string; admin1?: string; latitude: number; longitude: number };
export async function findLocations(query: string) {
  const name = query.trim();
  if (name.length < 2 || name.length > 150) throw new Problem("Enter a city or town name");
  try {
    const data = await get(
      "https://geocoding-api.open-meteo.com/v1/search",
      { name, count: "5", language: "en" },
      86400,
    );
    return (data.results ?? []).map((r: City) => ({
      city: r.name,
      country: r.country ?? "",
      state: r.admin1 ?? "",
      latitude: String(r.latitude),
      longitude: String(r.longitude),
    }));
  } catch {
    throw new Problem("Location search unavailable. Enter coordinates in Advanced.", 503);
  }
}
function condition(code: number) {
  if (code === 0) return "Clear";
  if (code === 1) return "Mainly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code === 85 || code === 86) return "Snow showers";
  if (code >= 95) return "Thunderstorms";
  return "Unknown";
}
export async function openMeteo(latitude: string, longitude: string) {
  const {
    current: c,
    hourly: h,
    daily: d,
  } = await get(
    "https://api.open-meteo.com/v1/forecast",
    {
      latitude,
      longitude,
      timezone: "auto",
      wind_speed_unit: "ms",
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
      hourly: "temperature_2m,weather_code,precipitation_probability",
      daily: "sunrise,sunset",
      forecast_days: "2",
    },
    900,
  );
  const temp = (n: number) => (Number.isFinite(n) ? Math.round(n) + "°C" : "—");
  const local = (s?: string) => s?.slice(5, 16).replace("T", " ") || "—";
  const forecast: Row[] = [];
  for (const [i, time] of h.time.entries()) {
    if (time <= c.time) continue;
    forecast.push({
      time: local(time),
      temperature: temp(h.temperature_2m[i]),
      condition: condition(h.weather_code[i]),
      rain: h.precipitation_probability[i] == null ? "—" : h.precipitation_probability[i] + "%",
    });
    if (forecast.length === 8) break;
  }
  return {
    provider: "Open-Meteo",
    temperature: temp(c.temperature_2m),
    feelsLike: temp(c.apparent_temperature),
    condition: condition(c.weather_code),
    humidity: c.relative_humidity_2m + "%",
    wind: c.wind_speed_10m + " m/s",
    sunrise: local(d.sunrise[0]),
    sunset: local(d.sunset[0]),
    updated: local(c.time),
    forecast,
  };
}
