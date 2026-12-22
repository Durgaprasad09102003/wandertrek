"use client";
import { useEffect, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  Mountain,
  TreePine,
  Sun,
  Waves,
  Tent,
  MapPin,
  Landmark,
  PawPrint,
  Compass,
} from "lucide-react";
import { choices, sorts, type Destination } from "./fields";
import PlaceActions from "./PlaceActions";
import { useRouter } from "next/navigation";
import Card from "./Card";
export type Results = { items: Destination[]; total: number; page: number; limit: number };
export function Pagination({ data, onPage }: { data: Results; onPage: (p: number) => void }) {
  const pages = Math.ceil(data.total / data.limit);
  return pages > 1 ? (
    <div className="my-8 flex items-center justify-center gap-4">
      <button className="pill" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>
        Previous
      </button>
      {data.page} / {pages}
      <button className="pill" disabled={data.page >= pages} onClick={() => onPage(data.page + 1)}>
        Next
      </button>
    </div>
  ) : null;
}
export function useResults(initial: Results, base: string) {
  const [data, setData] = useState(initial),
    [params, setParams] = useState<Record<string, string>>({}),
    [status, setStatus] = useState("");
  const query = new URLSearchParams(params).toString();
  useEffect(() => {
    if (!query) return;
    const c = new AbortController();
    const id = setTimeout(async () => {
      setStatus("Loading…");
      try {
        const r = await fetch(base + "?" + query, { signal: c.signal });
        if (!r.ok) throw Error();
        const json = await r.json();
        if (!c.signal.aborted) {
          setData(json);
          setStatus("");
        }
      } catch {
        if (!c.signal.aborted) setStatus("Unable to load places. Try again.");
      }
    }, 300);
    return () => {
      clearTimeout(id);
      c.abort();
    };
  }, [query, base]);
  function change(key: string, value: string) {
    setParams((old) => ({ ...old, page: "1", [key]: value }));
  }
  return { data, params, change, setParams, status };
}
const advancedFilters: Record<string, string> = {
  continent: "Continent",
  country: "Country",
  state: "State",
  district: "District",
  season: "Best season",
  currency: "Currency code",
  budget: "Max. per person",
  duration: "Max. days",
  difficulty: "Difficulty",
  Solo: "Solo",
  Families: "Families",
  transport: "Public transport",
  entry: "Entry",
  kind: "Popularity",
};
const options = {
  ...choices,
  Solo: choices.fit,
  Families: choices.fit,
  transport: choices.yes,
  kind: ["Popular", "Hidden"],
};
function icon(label: string) {
  if (/Forest|Garden/.test(label)) return TreePine;
  if (/Beach|Desert/.test(label)) return Sun;
  if (/Lake|River|Water|Island/.test(label)) return Waves;
  if (/Mountain|Hill|Trek/.test(label)) return Mountain;
  if (/Temple|Histor|Heritage|Museum/.test(label)) return Landmark;
  if (/Camping|Adventure/.test(label)) return Tent;
  if (/Wildlife|National/.test(label)) return PawPrint;
  return label === "All Places" ? Compass : MapPin;
}
export default function Browse({
  initial,
  categories,
  admin,
  filters,
  track,
}: {
  filters: Record<string, string>;
  track: boolean;
  initial: Results;
  categories: string[];
  admin: boolean;
}) {
  const router = useRouter();
  const [notice, notify] = useState("");
  const { data, params, change, setParams, status } = useResults(initial, "/api/places/search");
  return (
    <>
      <section
        className="bg-cover bg-center px-5 py-20 text-center text-white md:py-28"
        style={{
          backgroundImage: "linear-gradient(#02161066,#021610c9),url('/images/travel-hero.jpg')",
        }}
      >
        <p className="mb-4 text-sm font-semibold tracking-[.25em] uppercase">
          Travista · {initial.total} {initial.total === 1 ? "destination" : "destinations"}
        </p>
        <h1 className="text-4xl font-bold tracking-tight md:text-6xl">Discover Your Next Adventure</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-white/85">
          Find places to visit, compare trip costs and plan your route.
        </p>
        <form
          className="mx-auto mt-9 flex max-w-2xl items-center gap-2 rounded-3xl bg-[var(--paper)] p-2 pl-5 text-[var(--ink)] shadow-xl"
          onSubmit={(e) => {
            e.preventDefault();
            if (track && params.q?.trim())
              fetch("/api/settings/history", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ type: "search", value: params.q.slice(0, 120) }),
              }).catch(() => {});
            document.getElementById("results")?.scrollIntoView();
          }}
        >
          <Search />
          <input
            aria-label="Search destinations"
            className="!border-0"
            placeholder="Place, region, activity or attraction"
            value={params.q || ""}
            onChange={(e) => change("q", e.target.value)}
          />
          <button className="pill primary">Explore</button>
        </form>
      </section>
      <section id="results" className="wrap py-10">
        {Object.keys(filters).length > 0 && (
          <button className="pill primary mb-3" onClick={() => setParams({ ...filters, page: "1" })}>
            Use my travel preferences
          </button>
        )}
        <div className="rail">
          {["All Places", ...categories].map((label) => {
            const Icon = icon(label);
            const v = label === "All Places" ? "" : label;
            return (
              <button
                key={label}
                className="pill"
                aria-pressed={(params.category || "") === v}
                onClick={() => change("category", v)}
              >
                <Icon size={16} />
                {label}
              </button>
            );
          })}
        </div>
        <details className="my-5">
          <summary className="accent flex items-center gap-2">
            <SlidersHorizontal size={18} />
            All filters
          </summary>
          <div className="tiles panel mt-3">
            {Object.entries(advancedFilters).map(([key, title]) => {
              const list = (options as Record<string, string[]>)[key];
              const props = {
                value: params[key] || "",
                onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
                  change(key, e.target.value),
              };
              return (
                <label key={key}>
                  {title}
                  {list ? (
                    <select {...props}>
                      <option value="">Any</option>
                      {list.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  ) : (
                    <input {...props} type={["budget", "duration"].includes(key) ? "number" : "text"} />
                  )}
                </label>
              );
            })}
          </div>
        </details>
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <h2 className="mr-auto">
            {data.total} {data.total === 1 ? "place" : "places"}
          </h2>
          <button className="accent" onClick={() => setParams({ page: "1" })}>
            Clear all filters
          </button>
          <div>
            <select
              aria-label="Sort places"
              value={params.sort || "recent"}
              onChange={(e) => change("sort", e.target.value)}
            >
              {Object.entries(sorts).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
        {notice && (
          <p role="status" className="accent mb-4">
            {notice}
          </p>
        )}
        <p role="status">{status || (!data.total ? "No places found. Try a wider search." : "")}</p>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.items.map((p) => (
            <Card key={p.slug} place={p}>
              {admin && (
                <PlaceActions
                  id={p._id}
                  name={p.name}
                  onDeleted={() => {
                    notify(p.name + " moved to Trash.");
                    setParams((old) => ({
                      ...old,
                      page: String(data.items.length === 1 ? Math.max(1, data.page - 1) : data.page),
                      refresh: String(Date.now()),
                    }));
                    router.refresh();
                  }}
                />
              )}
            </Card>
          ))}
        </div>
        <Pagination
          data={data}
          onPage={(page) => {
            change("page", String(page));
            document.getElementById("results")?.scrollIntoView();
          }}
        />
      </section>
    </>
  );
}
