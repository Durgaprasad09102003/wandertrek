import { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import ct from "countries-and-timezones";
import countries from "world-countries";
import { type Kit, tools } from "./registry";
import { field, Export, Metrics, Result, Rows } from "./shared";
import { gps } from "./geo";
import { QR } from "./Files";
const MapView = dynamic(() => import("./MapView"), { ssr: false });
import { defaults, type Reference } from "./reference";
const languages = ["English", "Hindi", "Telugu", "Spanish"];
function Assistant({ contacts }: Pick<Reference, "contacts">) {
  const [coords, position] = useState<GeolocationCoordinates>(),
    [angle, turn] = useState<number>(),
    [error, show] = useState(""),
    [enabled, enable] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    function move(e: DeviceOrientationEvent) {
      const compass = (
        e as DeviceOrientationEvent & { webkitCompassHeading?: number }
      ).webkitCompassHeading;
      if (compass != null) turn(compass);
      else if (e.absolute && e.alpha != null) turn((360 - e.alpha) % 360);
    }
    window.addEventListener("deviceorientationabsolute", move);
    window.addEventListener("deviceorientation", move);
    return () => {
      window.removeEventListener("deviceorientationabsolute", move);
      window.removeEventListener("deviceorientation", move);
    };
  }, [enabled]);
  async function start() {
    try {
      if (!window.DeviceOrientationEvent) throw Error();
      const api = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<string>;
      };
      if (
        api.requestPermission &&
        (await api.requestPermission()) !== "granted"
      )
        throw Error();
      enable(true);
      show("");
    } catch {
      show("Heading unavailable. Check device support and permission.");
    }
  }
  const point = coords ? coords.latitude + "," + coords.longitude : "",
    url = "https://www.google.com/maps/search/?api=1&query=" + point;
  return (
    <>
      <button onClick={start}>Enable compass</button>
      <Result>
        {angle == null
          ? enabled
            ? "Waiting for absolute orientation. This device may lack a compass."
            : "Hold your phone flat. Follow device calibration prompts."
          : Math.round(angle) +
            "° " +
            ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
              Math.round(angle / 45) % 8
            ]}
      </Result>
      <button
        onClick={() =>
          gps()
            .then((p) => {
              position(p);
              show("");
            })
            .catch((e) => show(e.message))
        }
      >
        Find my location
      </button>
      {error}
      {coords && (
        <>
          <Metrics
            items={{
              Coordinates: point,
              "Accuracy (m)": coords.accuracy,
              "Altitude (m)": coords.altitude ?? "—",
              "Speed (m/s)": coords.speed ?? "—",
            }}
          />
          <MapView points={[[coords.longitude, coords.latitude]]} />
          <Export text={url} title="My location" />
          <QR key={url} value={url} />
        </>
      )}
      <h3>Emergency contacts · choose your location</h3>
      {contacts.map(([name, num, src]) => (
        <div className="tk-row" key={name}>
          <a href={"tel:" + num}>
            {name} · {num}
          </a>
          <a href={src}>Official source</a>
        </div>
      ))}
      {["hospital", "police", "pharmacy"].map((t) => (
        <a
          key={t}
          href={
            "https://www.google.com/maps/search/?api=1&query=" +
            t +
            "+near+" +
            (point || "me")
          }
        >
          Find nearby {t}
        </a>
      ))}
    </>
  );
}
export default function World(k: Kit) {
  const f = field(k),
    { v, set } = k,
    [translated, display] = useState(""),
    [pair, remember] = useState("");
  const { contacts, plugs, phrases } = k.reference ?? defaults;
  if (k.id === 24) return <Assistant contacts={contacts} />;
  if (k.id === 23) {
    const a = v.source || "English",
      b = v.target || "Telugu",
      i = languages.indexOf(a) + 1,
      j = languages.indexOf(b) + 1,
      text = v.text || "",
      value =
        phrases.find((r) => r[i].toLowerCase() === text.trim().toLowerCase())?.[
          j
        ] || (pair === JSON.stringify([a, b, text]) ? translated : "");
    return (
      <>
        <div className="tk-grid">
          {f("source", "From", languages, a)}
          {f("target", "To", languages, b)}
        </div>
        <button
          onClick={() => {
            set({ source: b, target: a, text: value });
            display("");
          }}
        >
          Swap
        </button>
        <label>
          Phrase
          <textarea
            value={text}
            onChange={(e) => {
              set({ text: e.target.value });
              display("");
            }}
          />
        </label>
        <Result>
          {value ||
            "Choose an offline phrase below. Free-text translation needs a configured provider."}
        </Result>
        <div className="tk-row">
          <button
            onClick={() => {
              set({ text: "" });
              display("");
            }}
          >
            Clear
          </button>
          <button
            disabled={!text}
            onClick={async () => {
              try {
                const r = await fetch("/api/trekkit/translate", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ q: text, source: i, target: j }),
                });
                if (!r.ok) throw Error();
                remember(JSON.stringify([a, b, text]));
                display((await r.json()).translatedText);
              } catch {
                display("");
                alert(
                  "Online translation unavailable. Use the offline phrasebook.",
                );
              }
            }}
          >
            Translate online
          </button>
          <button
            disabled={!value}
            onClick={() => k.update([...k.rows, { text, value }])}
          >
            Save phrase
          </button>
        </div>
        {value && <Export text={value} title="Phrase" />}
        {phrases.map((r) => (
          <button
            key={r[0]}
            onClick={() => {
              set({ text: r[i] });
              display("");
            }}
          >
            {r[0]} · {r[i]} → {r[j]}
          </button>
        ))}
        <Rows kit={k} edit={false} />
      </>
    );
  }
  if (k.id === 22) {
    const a = Object.hasOwn(plugs, v.home) ? v.home : "India",
      b = Object.hasOwn(plugs, v.to) ? v.to : "United States",
      home = plugs[a],
      dest = plugs[b];
    return (
      <>
        <div className="tk-grid">
          {f("home", "Home", Object.keys(plugs), a)}
          {f("to", "Destination", Object.keys(plugs), b)}
          {f("min", "Device minimum V", "number")}
          {f("max", "Device maximum V", "number")}
        </div>
        {[a, b].map((n, i) => (
          <Result key={i}>
            {n} · Types {plugs[n][0]} · {plugs[n][1]} V · {plugs[n][2]} Hz
          </Result>
        ))}
        <p>
          {home[0] !== dest[0]
            ? "An adapter may be necessary."
            : "Compare actual plug and socket types."}{" "}
          An adapter changes the physical connection. It does not change voltage
          or frequency.
        </p>
        {v.min && v.max && (
          <strong>
            {+v.min <= dest[1] && +v.max >= dest[1]
              ? "Rated range includes nominal voltage. Check frequency and grounding."
              : "Check compatibility with the manufacturer before use."}
          </strong>
        )}
        <a href="https://www.worldstandards.eu/electricity/plug-voltage-by-country/">
          Reference and illustrations
        </a>
      </>
    );
  }
  const c = countries.find((c) => c.name.common === (v.country ?? "India"));
  return (
    <>
      {f(
        "country",
        "Country",
        "text",
        "India",
        countries.map((c) => c.name.common).sort(),
      )}
      {c ? (
        <>
          <h3>
            {c.flag} {c.name.official}
          </h3>
          <Metrics
            items={{
              Capital: c.capital.join(", "),
              "Time zones": ct.getCountry(c.cca2)?.timezones.join(", ") || "—",
              Region: c.region + " · " + c.subregion,
              Currency: Object.keys(c.currencies).join(", "),
              Languages: Object.values(c.languages).join(", "),
              Dialling:
                c.idd.root +
                (c.idd.suffixes.length === 1 ? c.idd.suffixes[0] : ""),
              "Area (km²)": c.area,
              Neighbours:
                c.borders
                  .map((b) => countries.find((x) => x.cca3 === b)?.name.common)
                  .join(", ") || "—",
            }}
          />
        </>
      ) : (
        <p>Choose a country from the list.</p>
      )}
      <div className="tk-row">
        {[1, 4, 10, 22, 24].map((i) => (
          <Link key={i} href={tools[i - 1].route}>
            {tools[i - 1].name}
          </Link>
        ))}
      </div>
      <a href="https://github.com/mledoze/countries">Countries data · ODbL</a>
    </>
  );
}
