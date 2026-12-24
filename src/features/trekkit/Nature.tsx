import { LineChart, Line, Tooltip, XAxis, ResponsiveContainer } from "recharts";
import { useState } from "react";
import dynamic from "next/dynamic";
import SunTimeline from "./SunTimeline";
import Guide from "./Guide";
import SunCalc from "suncalc";
import { TZDate } from "@date-fns/tz";
import { addDays, format, parseISO, getDaysInMonth } from "date-fns";
import {
  type Forecast,
  type Point,
  type Geo,
  categories,
  modes,
  locate,
  gps,
  request,
} from "./geo";
import type { Kit } from "./registry";
import { distance } from "./math";
import { field, fmt, Metrics, Result, today } from "./shared";
// Blue hour approximated by solar elevation from -6° to -4°.
SunCalc.addTime(-4, "blueEnd", "blueStart");
const MapView = dynamic(() => import("./MapView"), { ssr: false });
type Road = {
  geometry: { coordinates: Point[] };
  properties: { summary: { distance: number; duration: number } };
};
type Nearby = {
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags: Record<string, string>;
};
type History = {
  time: string[];
  temperature_2m_mean: number[];
  precipitation_sum: number[];
};
function Sky({ geo, day, moon }: { geo: Geo; day: string; moon: boolean }) {
  const [x, y] = geo.point,
    [year, month, d] = day.split("-").map(Number),
    date = new TZDate(year, month - 1, d, 12, 0, 0, geo.zone);
  const sun = SunCalc.getTimes(date, y, x),
    lunar = SunCalc.getMoonIllumination(date);
  const time = (t?: Date) =>
    t && Number.isFinite(+t)
      ? t.toLocaleTimeString("en-GB", {
          timeZone: geo.zone,
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";
  const events = Array.from({ length: 4 }, (_, i) =>
    SunCalc.getMoonTimes(
      new Date(Date.UTC(year, month - 1, d + i - 2)),
      y,
      x,
      true,
    ),
  );
  const find = (key: "rise" | "set") =>
    events
      .map((e) => e[key])
      .find((t) => t && format(new TZDate(+t, geo.zone), "yyyy-MM-dd") === day);
  const calendar = Array.from({ length: getDaysInMonth(date) }, (_, i) =>
    SunCalc.getMoonIllumination(
      new TZDate(year, month - 1, i + 1, 12, 0, 0, geo.zone),
    ),
  );
  return moon ? (
    <>
      <Metrics
        items={{
          Illumination: fmt(lunar.fraction * 100) + "%",
          Phase: [
            "New",
            "Waxing crescent",
            "First quarter",
            "Waxing gibbous",
            "Full",
            "Waning gibbous",
            "Last quarter",
            "Waning crescent",
          ][Math.round(lunar.phase * 8) % 8],
          Moonrise: time(find("rise")),
          Moonset: time(find("set")),
          "Dark from": time(sun.night),
          "Until next dawn": time(
            SunCalc.getTimes(addDays(date, 1), y, x).nightEnd,
          ),
        }}
      />
      <Result>
        {["New", "Full"].map((name, index) => {
          const candidates = Array.from({ length: 32 }, (_, i) =>
            addDays(date, i),
          );
          const best = candidates.find(
            (t, i) =>
              i > 0 &&
              i < 31 &&
              [i - 1, i + 1].every(
                (j) =>
                  Math.abs(SunCalc.getMoonIllumination(t).fraction - index) <=
                  Math.abs(
                    SunCalc.getMoonIllumination(candidates[j]).fraction - index,
                  ),
              ),
          );
          return (
            <p key={name}>
              Next approximate {name.toLowerCase()} moon ·{" "}
              {best ? format(best, "PPP") : "—"}
            </p>
          );
        })}
      </Result>
      <h3>Moon calendar · approximate local noon</h3>
      <div className="tk-row">
        {calendar.map((m, i) => (
          <div key={i} className="tk-item">
            {i + 1}{" "}
            {
              ["🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘"][
                Math.round(m.phase * 8) % 8
              ]
            }{" "}
            {Math.round(m.fraction * 100)}%
          </div>
        ))}
      </div>
    </>
  ) : (
    <>
      <SunTimeline geo={geo} date={date} />
      <Metrics
        items={{
          Sunrise: time(sun.sunrise),
          Sunset: time(sun.sunset),
          "Solar noon": time(sun.solarNoon),
          "Daylight hours": (+sun.sunset - +sun.sunrise) / 36e5,
          "Morning gold": time(sun.sunrise) + " – " + time(sun.goldenHourEnd),
          "Evening gold": time(sun.goldenHour) + " – " + time(sun.sunset),
          "Morning blue":
            time(sun.dawn) +
            " – " +
            time((sun as typeof sun & { blueEnd: Date }).blueEnd),
          "Evening blue":
            time((sun as typeof sun & { blueStart: Date }).blueStart) +
            " – " +
            time(sun.dusk),
          "Civil dawn / dusk": time(sun.dawn) + " / " + time(sun.dusk),
          "Astronomical dawn / dusk":
            time(sun.nightEnd) + " / " + time(sun.night),
        }}
      />
    </>
  );
}
function Report({
  data,
  air,
  day,
}: {
  data: Forecast;
  air: boolean;
  day?: string;
}) {
  const h = data.hourly,
    d = data.daily,
    c = data.current,
    aq = Number(c.us_aqi),
    index = [50, 100, 150, 200, 300, Infinity].findIndex((n) => aq <= n);
  const keys = air
    ? ["us_aqi"]
    : day
      ? ["cloud_cover", "temperature_2m"]
      : [
          "temperature_2m",
          "precipitation_probability",
          "precipitation",
          "visibility",
          "uv_index",
        ];
  const start = String(c.time).slice(0, 13);
  const times = h.time
    .map((x, i) => ({ x: String(x), i }))
    .filter(({ x }) =>
      day
        ? (x.startsWith(day) && +x.slice(11, 13) >= 18) ||
          (x.startsWith(format(addDays(parseISO(day), 1), "yyyy-MM-dd")) &&
            +x.slice(11, 13) < 6)
        : x >= start,
    )
    .slice(0, 24);
  return (
    <>
      {!day && !air && c.weather_code != null && (
        <h3>
          {Number(c.weather_code) === 0
            ? "☀ Clear"
            : Number(c.weather_code) <= 3
              ? "☁ Cloudy"
              : Number(c.weather_code) <= 48
                ? "Fog"
                : Number(c.weather_code) <= 67
                  ? "Rain or drizzle"
                  : Number(c.weather_code) <= 77
                    ? "Snow"
                    : Number(c.weather_code) <= 86
                      ? "Showers"
                      : "Thunderstorms"}
        </h3>
      )}
      {!day && (
        <Metrics
          items={Object.fromEntries(
            Object.entries(c).map(([k, x]) => [
              k.replaceAll("_", " "),
              x == null ? "—" : x + " " + (data.current_units[k] || ""),
            ]),
          )}
        />
      )}
      {air && c.us_aqi != null && (
        <Result>
          <span
            style={{
              display: "inline-block",
              background: [
                "#00a050",
                "#facc15",
                "#fb923c",
                "#dc2626",
                "#9333ea",
                "#881337",
              ][index],
              width: 18,
              height: 18,
              borderRadius: 10,
            }}
          />{" "}
          US AQI ·{" "}
          {
            [
              "Good",
              "Moderate",
              "Unhealthy for sensitive groups",
              "Unhealthy",
              "Very unhealthy",
              "Hazardous",
            ][index]
          }{" "}
          · <a href="https://www.airnow.gov/aqi/aqi-basics/">AirNow guidance</a>{" "}
          · CAMS / Open-Meteo
        </Result>
      )}
      {d && !day && (
        <div className="tk-grid">
          {d.time.map((t, i) => (
            <div key={i} className="tk-item">
              {t}
              <strong>
                {d.temperature_2m_min[i]}° – {d.temperature_2m_max[i]}°
              </strong>
              Rain {d.precipitation_sum[i]} mm
              <br />
              {String(d.sunrise[i]).slice(11)} – {String(d.sunset[i]).slice(11)}
            </div>
          ))}
        </div>
      )}
      {times.length > 0 && (
        <div style={{ height: 190, minWidth: 0 }}>
          <ResponsiveContainer>
            <LineChart
              data={times.map(({ x, i }) => ({
                time: x.slice(11),
                [keys[0]]: h[keys[0]][i],
                rain: h.precipitation?.[i],
              }))}
            >
              <XAxis dataKey="time" />
              <Tooltip />
              <Line stroke="#0891b2" dataKey={keys[0]} strokeWidth={3} />
              {!day && !air && <Line stroke="#d97706" dataKey="rain" />}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      {day && times.length > 0 && (
        <Result>
          Lowest forecast cloud cover ·{" "}
          {times
            .filter(({ i }) => h.cloud_cover[i] != null)
            .sort(
              (a, b) => Number(h.cloud_cover[a.i]) - Number(h.cloud_cover[b.i]),
            )
            .slice(0, 3)
            .map(({ x, i }) => x + " (" + h.cloud_cover[i] + "%)")
            .join(", ")}
          . Compare with darkness and moon times above.
        </Result>
      )}
      <details open={!!day}>
        <summary>
          {day
            ? "Night forecast · lower cloud cover is better"
            : "Hourly forecast"}{" "}
          · {data.timezone}
        </summary>
        <p>
          {keys.join(" / ").replaceAll("_", " ")}{" "}
          {!day && !air && " (°, %, mm, m, index)"}
        </p>
        {times.length
          ? times.map(({ x, i }) => (
              <div className="tk-item" key={i}>
                {x} · {keys.map((key) => h[key]?.[i] ?? "—").join(" / ")}
                <progress
                  max={air ? 300 : 100}
                  value={
                    Number(
                      h[
                        air
                          ? "us_aqi"
                          : day
                            ? "cloud_cover"
                            : "precipitation_probability"
                      ][i],
                    ) || 0
                  }
                />
              </div>
            ))
          : "Outside forecast range"}
      </details>
    </>
  );
}
export default function Nature(k: Kit) {
  const { id, v, set } = k,
    f = field(k),
    day = v.date || today(),
    route = id === 16,
    near = id === 17,
    sky = id === 11 || id === 14;
  const [result, render] = useState<React.ReactNode>(),
    [busy, wait] = useState(false),
    [error, show] = useState("");
  async function run(current = false) {
    wait(true);
    show("");
    render(null);
    try {
      let q = v.city || "";
      if (current) {
        const pos = await gps();
        q = pos.latitude + "," + pos.longitude;
      }
      if (!q.trim()) throw Error("Enter a city or coordinates.");
      const geo = await locate(q),
        point = JSON.stringify(geo.point);
      let body: React.ReactNode;
      if (route) {
        const names = [
          ...(v.stops || "").split(";").filter(Boolean),
          v.end || "",
        ];
        if (!v.end || names.length > 7)
          throw Error("Enter a destination and up to six stops.");
        const locations = [
            geo,
            ...(await Promise.all(names.map((name) => locate(name.trim())))),
          ],
          points = locations.map((g) => g.point);
        const road = await request<Road>({
          kind: "route",
          q: JSON.stringify(points),
          mode: v.mode || modes[0],
        }).catch(() => null);
        const summary = road?.properties.summary;
        body = (
          <>
            <Result>
              {locations.map((g) => g.name).join(" → ")}
              <strong>
                {summary
                  ? fmt(summary.distance / 1000) +
                    " km · " +
                    Math.round(summary.duration / 60) +
                    " min"
                  : "Road routing unavailable"}
              </strong>
              Straight segments ·{" "}
              {fmt(
                points
                  .slice(1)
                  .reduce((s, p, i) => s + distance(p, points[i]), 0),
              )}{" "}
              km
            </Result>
            <MapView
              points={points}
              line={road?.geometry.coordinates || points}
            />
            <a
              href={
                "https://www.google.com/maps/dir/" +
                points.map(([x, y]) => y + "," + x).join("/")
              }
            >
              Open directions
            </a>
            <small>
              © openrouteservice.org by HeiGIT · © OpenStreetMap contributors
            </small>
          </>
        );
      } else if (near) {
        const items = await request<Nearby[]>({
          kind: "near",
          mode: v.type || categories[0],
          q: point,
          radius: v.radius || "1000",
        }).catch(() => null);
        const places = (items ?? [])
          .flatMap((r) => {
            const { lon, lat } = r.center || r;
            if (lat == null || lon == null) return [];
            const p: Point = [lon, lat];
            return [{ p, t: r.tags, km: distance(geo.point, p) }];
          })
          .sort((a, b) => a.km - b.km);
        body = (
          <>
            <MapView
              points={[geo.point, ...places.map((r) => r.p)]}
              labels={[geo.name, ...places.map((r) => r.t.name)]}
            />
            <small>
              © HeiGIT OpenPoiService / Overpass · © OpenStreetMap contributors
            </small>
            {!places.length && (
              <Result>
                {items
                  ? "No matches in this area."
                  : "Nearby search is unavailable. Retry or open the external map."}{" "}
                <a
                  href={
                    "https://www.google.com/maps/search/?api=1&query=" +
                    encodeURIComponent(
                      (v.type || categories[0]).split("=")[1] +
                        " near " +
                        geo.point[1] +
                        "," +
                        geo.point[0],
                    )
                  }
                >
                  Search on Google Maps
                </a>
              </Result>
            )}
            {places.map(({ p, t, km }, i) => (
              <div className="tk-item" key={i}>
                <strong>
                  {t.name || v.type || "Attraction"} · {fmt(km)} km
                </strong>
                {[t["addr:street"], t["addr:city"], t.phone, t["contact:phone"]]
                  .filter(Boolean)
                  .join(" · ")}{" "}
                <a
                  href={
                    "https://www.google.com/maps/dir/?api=1&destination=" +
                    p[1] +
                    "," +
                    p[0]
                  }
                >
                  Directions
                </a>
              </div>
            ))}
          </>
        );
      } else if (id === 12) {
        const history = await request<History>({ kind: "climate", q: point });
        const months = Array.from({ length: 12 }, (_, i) => {
          const indexes = history.time.flatMap((date, j) =>
            Number(date.slice(5, 7)) === i + 1 &&
            history.temperature_2m_mean[j] != null &&
            history.precipitation_sum[j] != null
              ? [j]
              : [],
          );
          const temp =
              indexes.reduce((s, j) => s + history.temperature_2m_mean[j], 0) /
              indexes.length,
            rain =
              indexes.reduce((s, j) => s + history.precipitation_sum[j], 0) / 3;
          return {
            month: new Date(2020, i, 1).toLocaleString("en", { month: "long" }),
            temp,
            rain,
            score:
              Math.abs(temp - Number(v.temp || 24)) +
              rain / (v.rain === "Prefer dry" ? 10 : 50),
          };
        }).sort((a, b) => a.score - b.score);
        body = (
          <>
            <Guide name={q} filters={v} />
            <h3>Closest matches · last three complete years</h3>
            {months.map((m) => (
              <p key={m.month}>
                {m.month} · {fmt(m.temp)} °C · {fmt(m.rain)} mm/month
              </p>
            ))}
          </>
        );
      } else {
        const data =
          id === 11
            ? null
            : await request<Forecast>({
                kind: id === 13 ? "air" : "weather",
                q: point,
                mode: v.unit || "C",
              }).catch(() => null);
        body = (
          <>
            {sky && <Sky geo={geo} day={day} moon={id === 14} />}
            {data ? (
              <Report
                data={data}
                day={id === 14 ? day : undefined}
                air={id === 13}
              />
            ) : (
              id !== 11 && "Forecast unavailable. Retry or change location."
            )}
          </>
        );
      }
      render(
        <>
          <h3>
            {geo.name} · {geo.zone}
          </h3>
          {body}
        </>,
      );
    } catch (e) {
      show((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="tk-grid">
        {f(
          "city",
          route
            ? "Start city or latitude,longitude"
            : "City or latitude,longitude",
        )}
        {route && (
          <>
            {f("stops", "Stops separated by ;")}
            {f("end", "Destination")}
            {f("mode", "Mode", modes)}
          </>
        )}
        {near && (
          <>
            {f("type", "Category", categories)}
            {f("radius", "Radius (m)", ["1000", "500", "2000", "5000"])}
          </>
        )}
        {id === 10 && f("unit", "Temperature", ["C", "F"])}
        {sky && f("date", "Date", "date", day)}
        {id === 12 && (
          <>
            {f("activity", "Activity in local guides")}
            {f("crowds", "Crowd level in local guides")}
            {f("temp", "Ideal °C", "number", "24")}
            {f("rain", "Rainfall", ["Any", "Prefer dry"])}
          </>
        )}
      </div>
      <div className="tk-row">
        <button disabled={busy} className="primary" onClick={() => run()}>
          {busy ? "Loading…" : error ? "Retry" : "Explore"}
        </button>
        <button disabled={busy} onClick={() => run(true)}>
          Use GPS
        </button>
        {route && (
          <button
            onClick={() =>
              set({
                city: v.end || "",
                end: v.city || "",
                stops: (v.stops || "").split(";").reverse().join(";"),
              })
            }
          >
            Reverse
          </button>
        )}
        {sky &&
          [-1, 1].map((n) => (
            <button
              key={n}
              onClick={() =>
                set({ date: format(addDays(parseISO(day), n), "yyyy-MM-dd") })
              }
            >
              {n === 1 ? "Next" : "Previous"} day
            </button>
          ))}
      </div>
      <small>
        Search uses Open-Meteo / GeoNames. Coordinates use your device time zone
        for astronomy. Select Explore to refresh.
      </small>
      <p role="alert">{error}</p>
      {result}
      <a href="https://open-meteo.com/">Weather data by Open-Meteo</a>
    </>
  );
}
