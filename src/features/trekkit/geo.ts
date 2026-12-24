export type Point = [number, number];
export const categories = [
  "tourism=attraction",
  "amenity=restaurant",
  "tourism=hotel",
  "amenity=hospital",
  "amenity=pharmacy",
  "amenity=police",
  "railway=station",
  "amenity=bus_station",
  "aeroway=aerodrome",
  "amenity=atm",
  "amenity=fuel",
  "amenity=charging_station",
  "amenity=parking",
  "amenity=toilets",
];
export const modes = ["driving-car", "foot-walking", "cycling-regular"];
export type Geo = { name: string; point: Point; zone: string };
export type Forecast = {
  current: Record<string, number | string | null>;
  current_units: Record<string, string>;
  hourly: Record<string, (number | string | null)[]>;
  daily: Record<string, (number | string | null)[]>;
  timezone: string;
};
export async function request<T>(params: Record<string, string>): Promise<T> {
  const r = await fetch("/api/trekkit/data?" + new URLSearchParams(params), {
    signal: AbortSignal.timeout(23000),
  });
  if (!r.ok)
    throw Error("Service unavailable. Check the location or try again.");
  return r.json();
}
export async function locate(q: string): Promise<Geo> {
  const pair = q.split(",").map(Number);
  if (
    pair.length === 2 &&
    Math.abs(pair[0]) <= 90 &&
    Math.abs(pair[1]) <= 180 &&
    q.split(",").every((x) => x.trim())
  )
    return {
      name: q,
      point: [pair[1], pair[0]],
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
  return request({ kind: "city", q });
}
export function gps() {
  return new Promise<GeolocationCoordinates>((resolve, reject) => {
    if (!navigator.geolocation) return reject(Error("GPS unavailable"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve(p.coords),
      () =>
        reject(
          Error("Location unavailable. Check permissions or enter a city."),
        ),
      { timeout: 12000 },
    );
  });
}
