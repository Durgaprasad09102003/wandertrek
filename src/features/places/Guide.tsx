import Link from "next/link";
import {
  MapPin,
  Calendar,
  Clock,
  Wallet,
  Thermometer,
  Ticket,
  Mountain,
  Train,
  Plane,
  Bus,
  Users,
  Footprints,
  CheckCircle,
  MinusCircle,
  HelpCircle,
} from "lucide-react";
import { groups, months, rows, type Destination, type Row, price, locationText } from "./fields";
import { Sections, Share, Tabs, Nearby, Gallery, Videos } from "./Interactive";
import Card from "./Card";
import Photo from "./Photo";
import type { weather, videos } from "./providers";

function Rich({ text }: { text: string }) {
  return (
    <div className="prose-block">
      {text.split("\n").map((line, i) => {
        const content = line
          .replace(/^(#{1,4}|[-*]) /, "")
          .split("**")
          .map((s, j) => (j % 2 ? <strong key={j}>{s}</strong> : s));
        return /^#{1,4} /.test(line) ? (
          <h3 key={i}>{content}</h3>
        ) : /^[-*] /.test(line) ? (
          <ul key={i} className="list-disc pl-5">
            <li>{content}</li>
          </ul>
        ) : (
          <p key={i}>{content}</p>
        );
      })}
    </div>
  );
}
function entries(p: Destination, key: string, subset?: Row[]) {
  const g = groups.find((g) => g.key === key)!;
  const items = subset || rows(p, key);
  if (!items.length) return null;
  return (
    <div className={g.repeat ? "tiles" : "grid gap-3"}>
      {items.map((item, i) => {
        const title = item.name || item.item;
        const body = g.fields.filter(
          (f) =>
            item[f.key] &&
            !["name", "image", "item", "mode", "title"].includes(f.key) &&
            !(key === "informationSources" && f.key === "notes"),
        );
        return (
          <div key={i} className={g.repeat ? "panel" : "grid gap-3"}>
            {item.image && (
              <div className="relative mb-3 aspect-video overflow-hidden rounded-xl">
                <Photo photo={{ url: item.image }} alt={title} />
              </div>
            )}
            {title && (
              <h3 className="mb-2 flex items-center gap-2">
                {key === "facilities" &&
                  (item.status === "Available" ? (
                    <CheckCircle className="accent" />
                  ) : item.status === "Unavailable" ? (
                    <MinusCircle />
                  ) : (
                    <HelpCircle />
                  ))}
                {title}
              </h3>
            )}
            {body.map((f) => (
              <div key={f.key} className="mb-1">
                <span className="muted">{f.label} </span>
                {f.type === "url" ? (
                  <a className="accent" target="_blank" rel="noreferrer" href={item[f.key]}>
                    Open ↗
                  </a>
                ) : f.type === "long" ? (
                  <Rich text={item[f.key]} />
                ) : (
                  <span>{item[f.key]}</span>
                )}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
export type Extras = {
  miles?: boolean;
  updated?: string;
  live?: Awaited<ReturnType<typeof weather>>;
  clips?: Awaited<ReturnType<typeof videos>>;
  near?: Row[];
  related?: Destination[];
  preview?: boolean;
};
export default function Guide({
  p,
  live,
  clips,
  near = [],
  related = [],
  preview = false,
  miles = false,
  updated,
}: Extras & { p: Destination }) {
  const l = p.location || {},
    t = p.bestTimeToVisit || {},
    trans = p.transportation || {},
    hours = p.openingHours || {};
  const coords = l.latitude && l.longitude ? l.latitude + "," + l.longitude : "";
  const map = encodeURIComponent(coords || locationText(p));
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
  const quick = [
    [Calendar, "Best time", t.bestMonths || t.season],
    [Clock, "Duration", t.duration && t.duration + " days"],
    [Wallet, "Est. per person", price(p)],
    [Thermometer, "Current temperature", live?.temperature],
    [
      Clock,
      "Opening hours",
      hours.allDay === "Yes" ? "24 hours" : [hours.opening, hours.closing].filter(Boolean).join(" – "),
    ],
    [Ticket, "Entry", p.entryFees?.entry === "Free" ? "Free" : p.entryFees?.adult || p.entryFees?.entry],
    [Mountain, "Altitude", l.altitude],
    [Footprints, "Difficulty", t.difficulty],
    [Train, "Railway", trans.railwayStation],
    [Plane, "Airport", trans.airport],
    [Bus, "Bus station", trans.busStation],
    [
      Users,
      "Suitable for",
      p.travellerSuitability
        ?.filter((x) => x.status === "Suitable")
        .map((x) => x.name)
        .join(", "),
    ],
  ] as const;
  const parts: { id: string; label: string; title: string; node: React.ReactNode }[] = [];
  function add(id: string, label: string, title: string, node: React.ReactNode) {
    if (node) parts.push({ id, label, title, node });
  }
  function combine(...keys: string[]) {
    const present = keys.filter((k) => rows(p, k).some((i) => Object.values(i).some(Boolean)));
    return present.length ? (
      <>
        {present.map((k) => (
          <div key={k} className="mt-4">
            {keys.length > 1 && <h3 className="mb-3">{groups.find((g) => g.key === k)?.label}</h3>}
            {entries(p, k)}
          </div>
        ))}
      </>
    ) : null;
  }
  add(
    "about",
    "About",
    "About " + p.name,
    (p.description || p.history || p.highlights || rows(p, "about").length) && (
      <>
        {p.description && <Rich text={p.description} />}{" "}
        {p.history && (
          <>
            <h3>History</h3>
            <Rich text={p.history} />
          </>
        )}
        {p.highlights && (
          <>
            <h3>Why visit</h3>
            <Rich text={p.highlights} />
          </>
        )}
        {entries(p, "about")}
      </>
    ),
  );
  add(
    "location",
    "Location",
    "Location and map",
    Object.values(l).some(Boolean) && (
      <>
        <div className="tiles">
          {Object.entries(l).map(
            ([k, v]) =>
              v && (
                <p key={k}>
                  <span className="muted capitalize">{k} </span>
                  {v}
                </p>
              ),
          )}
        </div>
        {coords && (
          <iframe
            loading="lazy"
            title="Google Maps"
            className="my-5 h-80 w-full rounded-2xl"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            src={
              key
                ? "https://www.google.com/maps/embed/v1/place?key=" +
                  encodeURIComponent(key) +
                  "&q=" +
                  map
                : "https://maps.google.com/maps?q=" + map + "&output=embed"
            }
          />
        )}
        {map && (
          <div className="mt-4 flex flex-wrap gap-3">
            <a className="pill" href={"https://www.google.com/maps/search/?api=1&query=" + map}>
              Open in Google Maps
            </a>
            <a
              className="pill primary"
              href={"https://www.google.com/maps/dir/?api=1&destination=" + map}
            >
              Get directions
            </a>
          </div>
        )}
      </>
    ),
  );
  const climate = combine("climate");
  add(
    "weather",
    "Weather",
    "Climate and weather",
    (live || climate) && (
      <>
        {live && (
          <>
            <h3>
              Current weather ·{" "}
              <a
                className="underline"
                href={
                  live.provider === "Open-Meteo"
                    ? "https://open-meteo.com/"
                    : "https://openweathermap.org/"
                }
              >
                {live.provider}
              </a>{" "}
              · Local time
            </h3>
            <div className="tiles my-4">
              {Object.entries(live)
                .filter(([k]) => k !== "forecast" && k !== "provider")
                .map(([k, v]) => (
                  <p key={k}>
                    <span className="muted capitalize">{k.replace("feelsLike", "Feels like")} </span>
                    {String(v)}
                  </p>
                ))}
            </div>
            {live.forecast.length > 0 && (
              <>
                <h3>Forecast · Rain probability</h3>
                <div className="rail">
                  {live.forecast.map((f) => (
                    <div key={f.time} className="panel shrink-0">
                      {f.time}
                      <br />
                      {f.temperature} · {f.condition}
                      <br />
                      Rain {f.rain}
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
        {climate && (
          <>
            <h3>General seasonal climate</h3>
            {climate}
          </>
        )}
      </>
    ),
  );
  const calendar = rows(p, "monthlyTravelGuide");
  add(
    "best",
    "Best time",
    "When to visit",
    calendar.length || combine("bestTimeToVisit") ? (
      <>
        {entries(p, "bestTimeToVisit")}
        {calendar.length > 0 && (
          <div className="tiles mt-5">
            {months.map((name) => {
              const m = calendar.find((i) => i.name === name);
              return (
                <details className="panel" key={name}>
                  <summary>
                    <strong>{name}</strong>
                    <br />
                    <span
                      className={
                        "mt-1 inline-block rounded-lg px-2 text-sm " +
                        (m?.level === "Highly recommended"
                          ? "bg-green-100 text-green-900"
                          : m?.level === "Moderate"
                            ? "bg-yellow-100 text-yellow-900"
                            : m?.level === "Not recommended"
                              ? "bg-red-100 text-red-900"
                              : "")
                      }
                    >
                      {m?.level || "Not listed"}
                    </span>
                  </summary>
                  {m && entries(p, "monthlyTravelGuide", [m])}
                </details>
              );
            })}
          </div>
        )}
      </>
    ) : null,
  );
  add(
    "hours",
    "Entry",
    "Hours and entry fees",
    (p.officialWebsite || combine("openingHours", "entryFees")) && (
      <>
        {combine("openingHours", "entryFees")}
        {p.officialWebsite && (
          <a className="accent" href={p.officialWebsite}>
            Official website ↗
          </a>
        )}
      </>
    ),
  );
  const routes = rows(p, "routes"),
    modes = [...new Set(routes.map((r) => r.mode || "Local"))];
  add(
    "reach",
    "How to reach",
    "How to reach",
    routes.length || combine("transportation") ? (
      <>
        {entries(p, "transportation")}
        {routes.length > 0 && (
          <>
            <p className="muted">Transport prices are estimates.</p>
            <Tabs labels={modes}>
              {modes.map((m) =>
                entries(
                  p,
                  "routes",
                  routes.filter((r) => (r.mode || "Local") === m),
                ),
              )}
            </Tabs>
          </>
        )}
      </>
    ) : null,
  );
  add("activities", "Activities", "Things to do", combine("activities"));
  add(
    "nearby",
    "Nearby places",
    "Nearby places",
    near.length ? <Nearby miles={miles} items={near} /> : null,
  );
  add("stay", "Stay", "Accommodation", combine("accommodations"));
  add("food", "Food", "Local food and restaurants", combine("localFood", "restaurants"));
  add("budget", "Budget", "Estimated budget per person", combine("budget", "expenses"));
  const trips = rows(p, "itineraries");
  add(
    "itinerary",
    "Itinerary",
    "Suggested itineraries",
    trips.length
      ? [...new Set(trips.map((r) => r.title))].map((title) => (
          <div key={title}>
            <h3>{title}</h3>
            <ol className="ml-3 border-l-2 border-emerald-500">
              {trips
                .filter((r) => r.title === title)
                .map((r, i) => (
                  <li
                    key={i}
                    className="relative py-2 pl-5 before:absolute before:top-6 before:-left-2 before:size-3 before:rounded-full before:bg-emerald-500"
                  >
                    {entries(p, "itineraries", [r])}
                  </li>
                ))}
            </ol>
          </div>
        ))
      : null,
  );
  add("facilities", "Facilities", "Travel facilities", combine("facilities"));
  add(
    "safety",
    "Safety",
    "Safety and travel guidelines",
    combine("safetyGuidelines", "emergencyContacts"),
  );
  add("packing", "Packing", "Things to carry", combine("packingList"));
  add("travellers", "Suitability", "Traveller suitability", combine("travellerSuitability"));
  add("events", "Events", "Festivals and local events", combine("festivals"));
  const faq = rows(p, "faqs");
  add(
    "faq",
    "FAQs",
    "Frequently asked questions",
    faq.length
      ? faq.map((f, i) => (
          <details key={i} className="border-b rule py-4">
            <summary className="font-semibold">{f.question}</summary>
            <Rich text={f.answer || ""} />
          </details>
        ))
      : null,
  );
  add("sources", "Sources", "Information sources", combine("informationSources"));
  const photos = (p.gallery || []).filter((r) => r.url || r.placeRef);
  add(
    "photos",
    "Photos",
    "Photo gallery",
    photos.length ? <Gallery photos={photos} slug={preview ? undefined : p.slug} /> : null,
  );
  add(
    "videos",
    "Videos",
    "Travel videos",
    clips?.items.length ? <Videos slug={p.slug} initial={clips} /> : null,
  );
  add(
    "related",
    "Related",
    "More to explore",
    related.length ? (
      <div className="grid gap-5 md:grid-cols-3">
        {related.map((r) => (
          <Card key={r.slug} place={r} />
        ))}
      </div>
    ) : null,
  );
  return (
    <main>
      <section id="overview" className="relative isolate overflow-hidden bg-emerald-950 text-white">
        <Photo photo={p.coverImage} slug={preview ? undefined : p.slug} alt={p.name} eager />
        <div className="relative bg-gradient-to-t from-black/95 via-black/55 to-black/30">
          <div className="wrap flex min-h-[58vh] flex-col justify-between gap-16 py-10">
            <div className="flex items-center justify-between">
              <nav>
                <Link href="/">Home</Link> / <Link href="/places">Places</Link> / {p.name}
              </nav>
              {!preview && <Share />}
            </div>
            <div>
              <div className="mb-3 flex flex-wrap gap-2">
                {[
                  ...(p.categories || []),
                  p.isFeatured && "Featured",
                  p.isTrending && "Trending",
                  p.isHiddenGem && "Hidden gem",
                ]
                  .filter(Boolean)
                  .map((x, i) => (
                    <span className="rounded-full bg-white/20 px-3 py-1 text-sm" key={i}>
                      {x}
                    </span>
                  ))}
              </div>
              <h1 className="text-5xl font-bold tracking-tight wrap-anywhere md:text-7xl">{p.name}</h1>
              <p>{p.alternativeNames}</p>
              {locationText(p) && (
                <p className="my-4 flex gap-2">
                  <MapPin />
                  {locationText(p)}
                </p>
              )}
              <p className="max-w-3xl text-lg">{p.shortDescription}</p>
              <p className="mt-4 text-sm text-white/80">
                {p.updatedAt && "Updated " + (updated || String(p.updatedAt).slice(0, 10)) + " · "}
                {p.lastVerifiedAt
                  ? "Verified " + p.lastVerifiedAt
                  : "Details not independently verified"}
              </p>
            </div>
          </div>
        </div>
      </section>
      <Sections
        links={[["overview", "Overview"], ...parts.map((s) => [s.id, s.label])]}
        slug={preview ? undefined : p.slug}
      />
      <div className="wrap grid gap-6 py-8">
        <div className="tiles">
          {quick.map(([Icon, label, value]) =>
            value ? (
              <div key={label} className="panel">
                <Icon className="accent" />
                <p className="muted mt-3">{label}</p>
                <strong>{value}</strong>
              </div>
            ) : null,
          )}
        </div>
        {parts.map((s) => (
          <section key={s.id} id={s.id} className="panel">
            <h2 className="mb-5">{s.title}</h2>
            {s.node}
          </section>
        ))}
      </div>
    </main>
  );
}
