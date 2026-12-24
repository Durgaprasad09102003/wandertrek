import { useEffect, useState } from "react";
import ct from "countries-and-timezones";
import { TZDate } from "@date-fns/tz";
import { field, fmt, Result, Rows, useClock } from "./shared";
import { convert, units } from "./math";
import type { Kit } from "./registry";
export const zones = Intl.supportedValuesOf("timeZone").concat("UTC");
function Clocks(k: Kit) {
  const now = useClock(),
    { v, rows, update } = k,
    f = field(k),
    zone = v.zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const valid =
    zones.includes(zone) ||
    zone === Intl.DateTimeFormat().resolvedOptions().timeZone;
  const date =
    v.when && valid
      ? new TZDate(
          ...(v.when
            .split(/[-T:]/)
            .map(Number)
            .map((n, i) => (i === 1 ? n - 1 : n)) as [
            number,
            number,
            number,
            number,
            number,
          ]),
          zone,
        )
      : new Date(now);
  const time = (z: string, d: Date) =>
    new Date(d.getTime()).toLocaleString("en-US", {
      timeZone: z,
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      timeZoneName: "shortOffset",
      hour12: v.format !== "24 h",
    });
  return (
    <>
      <Result>
        Local ·{" "}
        {time(Intl.DateTimeFormat().resolvedOptions().timeZone, new Date(now))}
      </Result>
      <div className="tk-grid">
        {f("zone", "Source city / time zone", "text", zone, zones)}
        {f("when", "Time to convert (blank for live)", "datetime-local")}
        {f("format", "Display", ["12 h", "24 h"])}
      </div>
      {valid && Number.isFinite(date.getTime()) ? (
        <>
          <button
            onClick={() =>
              !rows.some((r) => r.zone === zone) && update([...rows, { zone }])
            }
          >
            Save city
          </button>
          {Array.from(new Set([zone, ...rows.map((r) => r.zone), "UTC"])).map(
            (z) => (
              <div key={z} className="tk-item">
                <b>
                  {ct.getCountryForTimezone(z)?.name} · {z}{" "}
                  {new TZDate(+date, z).getHours() >= 6 &&
                  new TZDate(+date, z).getHours() < 18
                    ? "☀"
                    : "☾"}
                </b>{" "}
                · {time(z, date)} ·{" "}
                {(new TZDate(date.getTime(), zone).getTimezoneOffset() -
                  new TZDate(date.getTime(), z).getTimezoneOffset()) /
                  60}{" "}
                h{" "}
                {rows.some((r) => r.zone === z) && (
                  <button
                    onClick={() => update(rows.filter((r) => r.zone !== z))}
                  >
                    Remove
                  </button>
                )}
              </div>
            ),
          )}
        </>
      ) : (
        <p>Select a valid time zone from the list.</p>
      )}
    </>
  );
}
const codes = Intl.supportedValuesOf("currency");
function Currency(k: Kit) {
  const { v, set, rows, update } = k,
    f = field(k),
    base = v.a ?? "USD",
    target = v.b ?? "INR",
    names = new Intl.DisplayNames(["en"], { type: "currency" });
  const [data, load] = useState<{
      base: string;
      date: string;
      rates: Record<string, number>;
      cached?: boolean;
    }>(),
    [error, show] = useState("");
  useEffect(() => {
    if (!codes.includes(base)) return;
    const ctrl = new AbortController(),
      timer = setTimeout(async () => {
        const key = "trek-rate:" + base;
        try {
          const res = await fetch("/api/trekkit/data?kind=rates&q=" + base, {
            signal: ctrl.signal,
          });
          if (!res.ok) throw Error();
          const result = await res.json();
          load(result);
          show("");
          localStorage.setItem(key, JSON.stringify(result));
        } catch {
          if (ctrl.signal.aborted) return;
          show("Live rates unavailable");
          const stored = localStorage.getItem(key);
          if (stored) load({ ...JSON.parse(stored), cached: true });
        }
      }, 350);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [base]);
  const [recent, remember] = useState<string[]>([]);
  useEffect(() => {
    if (
      !codes.includes(base) ||
      !codes.includes(target) ||
      !data?.rates[target]
    )
      return;
    const t = setTimeout(() => {
      try {
        const next = Array.from(
          new Set([
            base + " / " + target,
            ...JSON.parse(localStorage.getItem("trekkit:pairs") || "[]"),
          ]),
        ).slice(0, 5) as string[];
        remember(next);
        localStorage.setItem("trekkit:pairs", JSON.stringify(next));
      } catch {}
    }, 500);
    return () => clearTimeout(t);
  }, [base, target, data]);
  const flag = (code: string) =>
    code === "EUR"
      ? "🇪🇺"
      : code
          .slice(0, 2)
          .split("")
          .map((c) => String.fromCodePoint(127397 + c.charCodeAt(0)))
          .join("");
  const n = Number(v.amount ?? 1),
    rate =
      data?.base === base
        ? target === base
          ? 1
          : codes.includes(target)
            ? data.rates[target]
            : undefined
        : undefined;
  return (
    <>
      <div className="tk-grid">
        {f("amount", "Amount", "number", "1")}
        {f("a", "From", "text", base, codes)}
        {f("b", "To", "text", target, codes)}
      </div>
      <div className="tk-row">
        <button onClick={() => set({ a: target, b: base })}>Swap</button>
        <button
          disabled={!rate}
          onClick={() => update([...rows, { a: base, b: target }])}
        >
          Save pair
        </button>
      </div>
      {error}{" "}
      {data && rate && n >= 0 && v.amount !== "" ? (
        <Result>
          {flag(base)} {names.of(base)} → {flag(target)} {names.of(target)}
          <strong>
            {fmt(n * rate)} {target}
          </strong>
          1 {base} = {rate} {target} · {data.cached ? "Cached " : ""}
          {data.date} · Frankfurter
          {["USD", "EUR", "GBP", "INR", "JPY"].map((c) =>
            data.rates[c] ? (
              <p key={c}>
                {c} {fmt(n * data.rates[c])}
              </p>
            ) : null,
          )}
        </Result>
      ) : (
        <p>
          Choose supported currencies and enter a non-negative amount. Rates
          load automatically.
        </p>
      )}
      {recent.length > 0 && (
        <div className="tk-row">
          Recent{" "}
          {recent.map((pair) => (
            <button
              key={pair}
              onClick={() => {
                const [a, b] = pair.split(" / ");
                set({ a, b });
              }}
            >
              {pair}
            </button>
          ))}
        </div>
      )}
      {rows.map((r, i) => (
        <button key={i} onClick={() => set(r)}>
          {r.a} → {r.b}
        </button>
      ))}
      <Rows kit={k} edit={false} />
    </>
  );
}
export default function Convert(k: Kit) {
  if (k.id === 4) return <Clocks {...k} />;
  if (k.id === 1) return <Currency {...k} />;
  const { v, set } = k,
    f = field(k),
    temp = k.id === 2,
    g = temp ? "Temperature" : v.group || "Length",
    options = Object.keys(units[g]),
    a = v[g + "a"] ?? options[0],
    b = v[g + "b"] ?? options[1],
    n = Number(v.n ?? 1),
    out = convert(g, a, b, n);
  return (
    <>
      {!temp && f("group", "Category", Object.keys(units).slice(0, -1))}
      <div className="tk-grid">
        {f("n", "Value", "number", "1")}
        {f(g + "a", "From", options, a)}
        {f(g + "b", "To", options, b)}
      </div>
      <button onClick={() => set({ [g + "a"]: b, [g + "b"]: a })}>
        Swap units
      </button>
      {Number.isFinite(out) && v.n !== "" ? (
        <Result>
          <strong>
            {fmt(out)} {b}
          </strong>
          {temp
            ? "°F = °C × 1.8 + 32 · K = °C + 273.15"
            : "L/100 km" === a || "L/100 km" === b
              ? "L/100 km = 100 ÷ km/L"
              : "Multiply by " + fmt(convert(g, a, b, 1))}
        </Result>
      ) : (
        <p role="alert">
          {temp
            ? "Enter a temperature at or above absolute zero."
            : "Enter a valid non-negative value. Mileage must be positive."}
        </p>
      )}
      <h3>Reference</h3>
      {(temp ? [0, 20, 37, 100] : [1, 5, 10, 100]).map((x) => (
        <p key={x}>
          {x} {temp ? "Celsius" : a} ={" "}
          {options
            .filter((o) => o !== (temp ? "Celsius" : a))
            .map((o) => fmt(convert(g, temp ? "Celsius" : a, o, x)) + " " + o)
            .join(" · ")}
        </p>
      ))}
    </>
  );
}
