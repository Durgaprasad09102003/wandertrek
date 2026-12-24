import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { TZDate } from "@date-fns/tz";
import { useState } from "react";
import dynamic from "next/dynamic";
import { split, distance } from "./math";
import Guide from "./Guide";
import { zones } from "./Convert";
import {
  field,
  number,
  Result,
  Rows,
  saveRow,
  today,
  calendar,
  useClock,
  fmt,
} from "./shared";
import { interests, type Kit, type Fields } from "./registry";
import { locate, request, type Geo } from "./geo";
const MapView = dynamic(() => import("./MapView"), { ssr: false });
function Countdown(k: Kit) {
  const now = useClock(),
    f = field(k),
    { v, set } = k,
    zone = v.zone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [y, m, d, h, min] = (v.time || "").split(/[T:-]/).map(Number);
  const target =
      v.time && zones.includes(zone)
        ? +new TZDate(y, m - 1, d, h, min, 0, zone)
        : NaN,
    left = Math.max(0, Math.ceil((target - now) / 1000)),
    start = Number(v.created || now);
  const stamp = (t: number) =>
    ":" + new Date(t).toISOString().split(".")[0].replace(/[-:]/g, "") + "Z";
  return (
    <>
      {f("trip", "Trip name")}
      {f("cover", "Cover photo", ["None", "Munnar", "Manali", "Gokarna"])}
      {["Munnar", "Manali", "Gokarna"].includes(v.cover) && (
        <div
          style={{
            height: 200,
            borderRadius: 20,
            background:
              "url(/images/" + v.cover.toLowerCase() + ".jpg) center/cover",
          }}
        />
      )}
      {f("time", "Departure", "datetime-local")}
      {f("zone", "Time zone", "text", zone, zones)}
      {Number.isFinite(target) ? (
        <>
          <Result>
            <strong>
              {left
                ? Math.floor(left / 86400) +
                  " days " +
                  Math.floor((left / 3600) % 24) +
                  " h " +
                  Math.floor((left / 60) % 60) +
                  " m " +
                  (left % 60) +
                  " s"
                : "Departed"}
            </strong>
            {v.trip} · {v.destination} · {v.time} {zone}
          </Result>
          {v.created ? (
            <progress
              value={Math.max(0, now - start)}
              max={Math.max(1, target - start)}
            />
          ) : (
            <button onClick={() => set({ created: String(now) })}>
              Start progress tracking
            </button>
          )}
          <button
            onClick={() =>
              calendar(
                v.trip || "Departure",
                stamp(target),
                stamp(target + 3600000),
              )
            }
          >
            Add to calendar
          </button>
        </>
      ) : (
        <p>Choose a departure time and valid zone.</p>
      )}
    </>
  );
}
export function packing(v: Fields) {
  const info = [v.weather, v.style, v.activities, v.season, v.stay, v.mode]
    .join(" ")
    .toLowerCase();
  const items = [
    "Documents|ID and tickets",
    "Clothing|Outfits",
    "Electronics|Phone charger",
    "Toiletries|Toothbrush",
    "Care|Personal supplies",
    "Health|First aid kit",
    "Food|Water bottle",
    "Travel|Day bag",
  ];
  if (/rain|wet|monsoon/.test(info))
    items.push("Weather|Raincoat", "Weather|Waterproof bag");
  if (/cold|snow|winter/.test(info)) items.push("Weather|Warm layers");
  if (/beach|sea|swim/.test(info))
    items.push("Beach|Swimwear", "Beach|Sunscreen");
  if (/trek|hik/.test(info))
    items.push("Trekking|Hiking shoes", "Trekking|Trail map");
  if (/camp/.test(info)) items.push("Camping|Tent", "Camping|Sleeping bag");
  if (/international/.test(info))
    items.push(
      "International|Passport",
      "International|Required travel documents",
    );
  return items.map((item) => {
    const [category, name] = item.split("|");
    return {
      category,
      name,
      quantity:
        name === "Outfits"
          ? String(Math.min(7, Math.max(1, Math.ceil(number(v, "days", 1)))))
          : "1",
      packed: "",
    };
  });
}
function Packing(k: Kit) {
  const { v, rows, update } = k,
    f = field(k),
    done = rows.filter((x) => x.packed).length;
  return (
    <>
      <div className="tk-grid">
        {f("days", "Duration in days", "number", "1")}
        {f("season", "Season")}
        {f("weather", "Weather", ["Mild", "Rainy", "Cold", "Hot"])}
        {f("style", "Trip type", [
          "City",
          "International",
          "Camping",
          "Trekking",
          "Beach",
        ])}
        {f("mode", "Transport")}
        {f("activities", "Activities")}
        {f("stay", "Accommodation")}
      </div>
      <button
        className="primary"
        onClick={() => {
          if (!rows.length || confirm("Replace current items?"))
            update(packing(v));
        }}
      >
        Generate checklist
      </button>
      <div className="tk-grid">
        {f("name", "Item")}
        {f("category", "Category")}
        {f("quantity", "Quantity", "number", "1")}
      </div>
      <button
        disabled={
          !v.name ||
          !Number.isInteger(number(v, "quantity", 1)) ||
          !number(v, "quantity", 1)
        }
        onClick={() =>
          saveRow(
            k,
            {
              name: v.name,
              quantity: v.quantity || "1",
              category: v.category || "Extra",
              packed: v.packed || "",
            },
            { name: "", packed: "" },
          )
        }
      >
        Save item
      </button>
      <progress max={rows.length || 1} value={done} />
      <strong>
        {done} / {rows.length} packed
      </strong>
      {Array.from(new Set(rows.map((r) => r.category))).map((c) => (
        <div key={c}>
          <h3>
            {c} · {rows.filter((r) => r.category === c && r.packed).length}/
            {rows.filter((r) => r.category === c).length}
          </h3>
          {rows.map((r, i) =>
            r.category === c ? (
              <div key={i} className="tk-row tk-item">
                <label>
                  <input
                    type="checkbox"
                    checked={!!r.packed}
                    onChange={() =>
                      update(
                        rows.map((s, j) =>
                          i === j ? { ...s, packed: s.packed ? "" : "yes" } : s,
                        ),
                      )
                    }
                  />
                  {r.quantity} × {r.name}
                </label>
                <button onClick={() => k.set({ ...r, editing: String(i) })}>
                  Edit
                </button>
                <button onClick={() => update(rows.filter((_, j) => i !== j))}>
                  Delete
                </button>
              </div>
            ) : null,
          )}
        </div>
      ))}
      <button onClick={() => update(rows.map((r) => ({ ...r, packed: "" })))}>
        Unpack all
      </button>
    </>
  );
}
function Leave(k: Kit) {
  const { v, rows, set } = k,
    f = field(k),
    [message, show] = useState(""),
    year = v.year ?? today().slice(0, 4),
    off = (v.off ?? "0,6").split(",").map(Number),
    leave = Math.min(number(v, "leave", 2), 30),
    duration = number(v, "duration", 3);
  const holidays = new Set(rows.map((r) => r.date)),
    start = new Date(Number(year), 0, 1),
    options: { first: Date; last: Date; days: number; cost: number }[] = [];
  if (/^20\d\d$/.test(year) && duration >= 1)
    for (let i = 0; i < 366; i++) {
      const first = addDays(start, i);
      if (first.getFullYear() !== Number(year)) break;
      let cost = 0,
        days = 0;
      for (; days < 60; days++) {
        const day = addDays(first, days);
        if (day.getFullYear() !== Number(year)) break;
        if (
          !off.includes(day.getDay()) &&
          !holidays.has(format(day, "yyyy-MM-dd"))
        ) {
          if (cost + 1 > leave) break;
          cost++;
        }
        if (days + 1 >= duration)
          options.push({ first, last: day, days: days + 1, cost });
      }
    }
  options.sort((a, b) =>
    v.order === "Longest"
      ? b.days - a.days || a.cost - b.cost
      : a.cost - b.cost || b.days - a.days,
  );
  async function fetchDays() {
    try {
      show("Loading…");
      const results = await request<
        { name: string; date: string; counties?: string[] }[]
      >({
        kind: "holidays",
        q: year + "/" + (v.country || "IN").toUpperCase(),
      });
      k.update([
        ...rows.filter((r) => r.source !== "Nager.Date"),
        ...results
          .filter((r) => !r.counties || r.counties.includes(v.region))
          .map((r) => ({ date: r.date, name: r.name, source: "Nager.Date" })),
      ]);
      show("Loaded Nager.Date holidays");
    } catch {
      show("No calendar available. Add holidays manually.");
    }
  }
  return (
    <>
      <div className="tk-grid">
        {f("country", "Country code", "text", "IN")}
        {f("region", "Region code")}
        {f("year", "Year", "number", year)}
        {f("off", "Days off (Sun 0 to Sat 6)", "text", "0,6")}
        {f("leave", "Leave allowance", "number", "2")}
        {f("duration", "Minimum days", "number", "3")}
        {f("order", "Sort", ["Fewest leave days", "Longest"])}
      </div>
      <button onClick={fetchDays}>Load public holidays</button>
      {message}
      <div className="tk-grid">
        {f("date", "Custom holiday", "date")}
        {f("name", "Holiday name")}
      </div>
      <button
        disabled={!v.date}
        onClick={() => saveRow(k, { date: v.date, name: v.name || "Holiday" })}
      >
        Add holiday
      </button>
      <Rows kit={k} edit={false} />
      <h3>Suggested breaks</h3>
      {v.saved && <Result>{v.saved}</Result>}
      {!options.length && "No matching dates."}
      {options.slice(0, 20).map(({ first, last, days, cost }, i) => {
        const label =
          format(first, "PP") +
          " – " +
          format(last, "PP") +
          " · " +
          days +
          " days · " +
          cost +
          " leave";
        return (
          <div key={i} className="tk-row tk-item">
            {label}
            <button onClick={() => set({ saved: label })}>Save</button>
            <button
              onClick={() =>
                calendar(
                  "Travel break",
                  ";VALUE=DATE:" + format(first, "yyyyMMdd"),
                  ";VALUE=DATE:" + format(addDays(last, 1), "yyyyMMdd"),
                )
              }
            >
              ICS
            </button>
          </div>
        );
      })}
    </>
  );
}
function Itinerary(k: Kit) {
  const { rows, v, update } = k,
    f = field(k),
    [places, mark] = useState<Geo[]>([]),
    [error, show] = useState("");
  const days =
      differenceInCalendarDays(parseISO(v.end || ""), parseISO(v.start || "")) +
      1,
    stops = (v.destination || "")
      .split(";")
      .map((x) => x.trim())
      .filter(Boolean),
    valid = days > 0 && days <= 90 && stops.length > 0;
  function generate() {
    if (!valid || (rows.length && !confirm("Replace this itinerary?"))) return;
    const next: Fields[] = [];
    const count = v.pace === "Relaxed" ? 1 : v.pace === "Fast" ? 3 : 2;
    if (stops.length > days * count) {
      show("Add travel days or increase the pace to fit every stop.");
      return;
    }
    const costs = split(
      Math.round(number(v, "budget") * 100),
      Array(days * count).fill(1),
    );
    show("");
    for (let i = 0; i < days; i++) {
      for (let j = 0; j < count; j++)
        next.push({
          date: format(addDays(parseISO(v.start), i), "yyyy-MM-dd"),
          stop: stops[
            Math.floor(((i * count + j) * stops.length) / (days * count))
          ],
          activity: [v.interest || "Food", "Local sightseeing", "Evening walk"][
            j
          ],
          arrival: ["09:00", "13:00", "17:00"][j],
          departure: ["11:00", "15:00", "19:00"][j],
          transport: v.mode || "",
          stay: "",
          meal: "",
          notes: "",
          cost: (costs[i * count + j] / 100).toFixed(2),
        });
    }
    update(next);
  }
  async function optimize() {
    if (stops.length < 2 || stops.length > 7 || !v.origin) {
      show("Enter a start and two to seven destinations.");
      return;
    }
    try {
      show("Checking proximity…");
      let current = await locate(v.origin);
      const left = await Promise.all(
        stops.map(async (name) => ({ name, geo: await locate(name) })),
      );
      const ordered: string[] = [];
      while (left.length) {
        left.sort(
          (a, b) =>
            distance(current.point, a.geo.point) -
            distance(current.point, b.geo.point),
        );
        const stop = left.shift()!;
        ordered.push(stop.name);
        current = stop.geo;
      }
      k.set({ destination: ordered.join("; ") });
      show(
        "Ordered by nearest straight-line stop. Rebuild to update the schedule.",
      );
    } catch {
      show("Could not locate all destinations. Keep the manual order.");
    }
  }
  async function map() {
    try {
      show("Locating…");
      mark(
        await Promise.all(
          Array.from(
            new Set([v.origin, ...rows.map((r) => r.stop)].filter(Boolean)),
          )
            .slice(0, 8)
            .map(locate),
        ),
      );
      show("");
    } catch {
      show("Unable to locate a stop. Use a city or coordinates.");
    }
  }
  return (
    <>
      <div className="tk-grid">
        {f("origin", "Starting city")}
        {f("start", "Start", "date")}
        {f("end", "End", "date")}
        {f("people", "Travellers", "number", "1")}
        {f("budget", "Group budget", "number")}
        {f("interest", "Interest", interests)}
        {f("pace", "Pace", ["Balanced", "Relaxed", "Fast"])}
        {f("mode", "Transport preference")}
      </div>
      <button onClick={optimize}>Order by proximity</button>
      <button className="primary" disabled={!valid} onClick={generate}>
        Build schedule (1–90 days)
      </button>
      <p>
        Draft times and spending allocations are editable. Confirm opening times
        and travel durations.
      </p>
      <div className="tk-grid">
        {f("date", "Day", "date")}
        {f("stop", "Destination")}
        {f("activity", "Activity")}
        {f("arrival", "Arrival", "time")}
        {f("departure", "Departure", "time")}
        {f("transport", "Transport")}
        {f("stay", "Accommodation")}
        {f("meal", "Food stop")}
        {f("cost", "Estimated cost", "number")}
        {f("notes", "Notes")}
      </div>
      <button
        disabled={
          !v.date || !v.stop || number(v, "cost") !== Number(v.cost || 0)
        }
        onClick={() =>
          saveRow(
            k,
            Object.fromEntries(
              [
                "date",
                "stop",
                "activity",
                "arrival",
                "departure",
                "transport",
                "stay",
                "meal",
                "cost",
                "notes",
              ].map((key) => [key, v[key] || ""]),
            ),
          )
        }
      >
        Save stop
      </button>
      <Result>
        Total · {fmt(rows.reduce((s, r) => s + number(r, "cost"), 0))}
        {Array.from(new Set(rows.map((r) => r.date))).map((d) => (
          <p key={d}>
            {d} ·{" "}
            {fmt(
              rows
                .filter((r) => r.date === d)
                .reduce((s, r) => s + number(r, "cost"), 0),
            )}
          </p>
        ))}
      </Result>
      <Rows kit={k} />
      {rows.length > 0 && (
        <>
          <Result>
            Pack ·{" "}
            {packing({
              activities: v.interest || "",
              days: String(days),
              mode: v.mode || "",
            })
              .map((x) => x.name)
              .join(", ")}
          </Result>
          <Guide name={rows[0].stop} />
        </>
      )}
      <button disabled={!rows.length} onClick={map}>
        Map first eight locations
      </button>
      {error}
      {places.length > 0 && (
        <MapView
          points={places.map((g) => g.point)}
          labels={places.map((g) => g.name)}
          line={places.map((g) => g.point)}
        />
      )}
    </>
  );
}
export default function Plan(k: Kit) {
  const f = field(k);
  if (k.id === 18) return <Leave {...k} />;
  return (
    <>
      {f(
        "destination",
        k.id === 15 ? "Destinations separated by ;" : "Destination",
      )}
      {k.id === 19 ? (
        <Packing {...k} />
      ) : k.id === 20 ? (
        <Countdown {...k} />
      ) : (
        <Itinerary {...k} />
      )}
    </>
  );
}
