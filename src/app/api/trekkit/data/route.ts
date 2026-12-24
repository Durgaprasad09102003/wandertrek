import { account } from "@/lib/auth/session";
import { after } from "next/server";
import { z } from "zod";
import { categories, modes } from "@/features/trekkit/geo";
import { allowed, Counts } from "@/features/trekkit/store";
import connectDB from "@/lib/mongodb";
const lat = z.number().min(-90).max(90),
  lng = z.number().min(-180).max(180),
  point = z.tuple([lng, lat]),
  dict = z.record(z.string(), z.string()),
  coord = z.object({ lat, lon: lng });
const series = z.record(
  z.string(),
  z.array(z.union([z.number(), z.string(), z.null()])),
);
const forecast = z.object({
  timezone: z.string(),
  current: z.record(z.string(), z.union([z.string(), z.number(), z.null()])),
  current_units: dict,
  hourly: series,
  daily: series.optional(),
});
const types = [
  "city",
  "route",
  "near",
  "weather",
  "air",
  "climate",
  "holidays",
  "rates",
] as const;
async function provider(kind: string, q: string, mode: string, radius: number) {
  async function get(url: string, ttl = 900, init?: RequestInit) {
    const r = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(
        url.includes("openpoiservice") ? 6000 : 14000,
      ),
      ...(ttl ? { next: { revalidate: ttl } } : { cache: "no-store" }),
    });
    if (!r.ok) throw Error();
    return r.json();
  }
  if (kind === "rates" && /^[A-Z]{3}$/.test(q))
    return z
      .object({
        base: z.string(),
        date: z.string(),
        rates: z.record(z.string(), z.number().positive()),
      })
      .parse(
        await get("https://api.frankfurter.dev/v1/latest?base=" + q, 3600),
      );
  if (kind === "holidays" && /^20\d\d\/[A-Z]{2}$/.test(q))
    return z
      .array(
        z.object({
          date: z.string(),
          name: z.string(),
          counties: z.array(z.string()).nullish(),
        }),
      )
      .parse(
        await get("https://date.nager.at/api/v3/PublicHolidays/" + q, 86400),
      );
  if (kind === "city") {
    const result = z
      .object({
        results: z
          .array(
            z.object({
              name: z.string(),
              country: z.string().optional(),
              latitude: lat,
              longitude: lng,
              timezone: z.string(),
            }),
          )
          .min(1),
      })
      .parse(
        await get(
          "https://geocoding-api.open-meteo.com/v1/search?count=1&name=" +
            encodeURIComponent(q),
          86400,
        ),
      ).results[0];
    return {
      name: [result.name, result.country].filter(Boolean).join(", "),
      point: [result.longitude, result.latitude],
      zone: result.timezone,
    };
  }
  if (kind === "route" && modes.includes(mode)) {
    const coordinates = z.array(point).min(2).max(8).parse(JSON.parse(q));
    const key = process.env.OPENROUTESERVICE_API_KEY;
    if (!key) throw Error();
    return z
      .object({
        features: z
          .array(
            z.object({
              geometry: z.object({ coordinates: z.array(point) }),
              properties: z.object({
                summary: z.object({
                  distance: z.number(),
                  duration: z.number(),
                }),
              }),
            }),
          )
          .min(1),
      })
      .parse(
        await get(
          "https://api.heigit.org/openrouteservice/v2/directions/" +
            mode +
            "/geojson",
          0,
          {
            method: "POST",
            headers: { Authorization: key, "Content-Type": "application/json" },
            body: JSON.stringify({ coordinates, instructions: false }),
          },
        ),
      ).features[0];
  }
  const [x, y] = point.parse(JSON.parse(q));
  if (
    kind === "near" &&
    categories.includes(mode) &&
    [500, 1000, 2000, 5000].includes(radius)
  ) {
    // HeiGIT category IDs from the OpenPoiService list operation.
    const ids: Record<string, number[]> = {
      "tourism=attraction": [622],
      "amenity=restaurant": [570],
      "tourism=hotel": [108],
      "amenity=hospital": [206],
      "amenity=pharmacy": [208],
      "amenity=police": [369],
      "railway=station": [604],
      "amenity=bus_station": [587],
      "aeroway=aerodrome": [581],
      "amenity=atm": [191],
      "amenity=fuel": [596],
      "amenity=charging_station": [593, 594],
      "amenity=parking": [601],
      "amenity=toilets": [179],
    };
    const key = process.env.OPENROUTESERVICE_API_KEY;
    if (key) {
      try {
        const pois = z
          .object({
            features: z.array(
              z.object({
                geometry: z.object({ coordinates: point }),
                properties: z.object({ osm_tags: dict.nullish() }),
              }),
            ),
          })
          .parse(
            await get("https://api.heigit.org/openpoiservice/v0/pois", 0, {
              method: "POST",
              headers: {
                Authorization: key,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                request: "pois",
                geometry: {
                  geojson: { type: "Point", coordinates: [x, y] },
                  buffer: radius,
                },
                filters: { category_ids: ids[mode] },
                limit: 50,
                sortby: "distance",
              }),
            }),
          );
        return pois.features.map(
          ({
            geometry: {
              coordinates: [lon, lat],
            },
            properties,
          }) => ({ lon, lat, tags: properties.osm_tags || {} }),
        );
      } catch {
        /* Try the public Overpass instance if HeiGIT is unavailable. */
      }
    }
    const expression =
      "[out:json][timeout:10];nwr[" +
      mode +
      "](around:" +
      radius +
      "," +
      y +
      "," +
      x +
      ");out center 60;";
    return z
      .object({
        elements: z.array(
          z.object({
            lat: lat.optional(),
            lon: lng.optional(),
            center: coord.optional(),
            tags: dict,
          }),
        ),
      })
      .parse(
        await get(
          "https://overpass-api.de/api/interpreter?data=" +
            encodeURIComponent(expression),
          0,
        ),
      ).elements;
  }
  const params = "?latitude=" + y + "&longitude=" + x + "&timezone=auto";
  if (kind === "climate") {
    const end = new Date().getUTCFullYear() - 1;
    return z
      .object({
        daily: z.object({
          time: z.array(z.string()),
          temperature_2m_mean: z.array(z.number().nullable()),
          precipitation_sum: z.array(z.number().nullable()),
        }),
      })
      .parse(
        await get(
          "https://archive-api.open-meteo.com/v1/archive" +
            params +
            "&start_date=" +
            (end - 2) +
            "-01-01&end_date=" +
            end +
            "-12-31&daily=temperature_2m_mean,precipitation_sum",
          86400,
        ),
      ).daily;
  }
  if (kind === "air")
    return forecast.parse(
      await get(
        "https://air-quality-api.open-meteo.com/v1/air-quality" +
          params +
          "&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,carbon_monoxide,sulphur_dioxide&hourly=us_aqi",
      ),
    );
  if (kind === "weather")
    return forecast.parse(
      await get(
        "https://api.open-meteo.com/v1/forecast" +
          params +
          "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,precipitation,cloud_cover&hourly=temperature_2m,precipitation_probability,precipitation,visibility,uv_index,cloud_cover&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum&temperature_unit=" +
          (mode === "F" ? "fahrenheit" : "celsius"),
      ),
    );
  throw Error();
}
export async function GET(req: Request) {
  if (!(await account())) return Response.json({}, { status: 401 });
  const params = new URL(req.url).searchParams,
    kind = z.enum(types).safeParse(params.get("kind")),
    q = params.get("q");
  if (!kind.success || !q || q.length > 600)
    return Response.json({}, { status: 400 });
  if (!allowed(req, 24)) return Response.json({}, { status: 429 });
  let success = false;
  try {
    const data = await provider(
      kind.data,
      q,
      params.get("mode") || "",
      Number(params.get("radius")),
    );
    success = true;
    return Response.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return Response.json({ error: "Unavailable" }, { status: 502 });
  } finally {
    after(async () => {
      await connectDB()
        .then(() =>
          Counts.updateOne(
            { _id: kind.data + (success ? " calls" : " failures") },
            { $inc: { count: 1 } },
            { upsert: true },
          ),
        )
        .catch(() => {});
    });
  }
}
