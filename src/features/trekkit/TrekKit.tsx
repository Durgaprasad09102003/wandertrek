"use client";
import { useEffect, useState, useRef } from "react";
import { AccountSync } from "./sync";
import Help from "./Help";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Backpack,
  Star,
  Moon,
  Sun,
  ArrowUpRight,
  Banknote,
  Thermometer,
  Ruler,
  Clock,
  Wallet,
  Users,
  Receipt,
  Fuel,
  PiggyBank,
  CloudSun,
  Sunrise,
  CalendarRange,
  Wind,
  Map,
  Route,
  MapPin,
  CalendarDays,
  Timer,
  Globe,
  Plug,
  Languages,
  Compass,
  QrCode,
} from "lucide-react";
import {
  type Library,
  type Kit,
  type Tool,
  tools,
  categories,
  empty,
} from "./registry";
import { Export } from "./shared";
import "./kit.css";
const icons = [
  Banknote,
  Thermometer,
  Ruler,
  Clock,
  Wallet,
  Users,
  Receipt,
  Fuel,
  PiggyBank,
  CloudSun,
  Sunrise,
  CalendarRange,
  Wind,
  Moon,
  Map,
  Route,
  MapPin,
  CalendarDays,
  Backpack,
  Timer,
  Globe,
  Plug,
  Languages,
  Compass,
  QrCode,
];
const Convert = dynamic(() => import("./Convert")),
  Money = dynamic(() => import("./Money")),
  Nature = dynamic(() => import("./Nature")),
  Plan = dynamic(() => import("./Plan")),
  World = dynamic(() => import("./World")),
  Files = dynamic(() => import("./Files"));
type State = {
  library: Library;
  favorites: number[];
  recent: number[];
  dark: boolean;
};
const initial: State = { library: {}, favorites: [], recent: [], dark: false };
function read(owner: string): State {
  try {
    return (
      JSON.parse(localStorage.getItem("trekkit:ui:" + owner) || "null") ||
      initial
    );
  } catch {
    return initial;
  }
}
export default function TrekKit({ id }: { id: number }) {
  const [state, change] = useState(initial),
    [ready, loaded] = useState(false),
    [catalog, configure] = useState(tools),
    [query, search] = useState(""),
    [filter, select] = useState("All"),
    [name, rename] = useState("Draft"),
    [status, notify] = useState(""),
    [owner, identify] = useState(""),
    [online, connect] = useState(true);
  const [reference, refer] = useState<Kit["reference"]>();
  const [sync] = useState(() => new AccountSync());
  const changed = useRef(false),
    mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    let live = true;
    function network() {
      connect(navigator.onLine);
    }
    network();
    window.addEventListener("online", network);
    window.addEventListener("offline", network);

    fetch("/api/trekkit?id=" + id, {
      cache: "no-store",
      signal: AbortSignal.timeout(11000),
    })
      .then((r) => {
        if (r.status === 401) {
          location.replace("/login");
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .catch(() => null)
      .then((data) => {
        if (!live) return;
        if (!data?.member || !data.owner) {
          notify("Unable to verify your account. Reload to try again.");
          return;
        }
        const local = read(data.owner);
        const current = {
          ...initial,
          dark: local.dark,
          library: data.library || {},
          favorites: data.favorites || [],
        };
        identify(data.owner);
        if (data?.reference?.plugs) refer(data.reference);
        sync.open(data?.owner || "", data?.revision || 0);

        if (data?.config)
          configure(tools.map((t) => ({ ...t, ...data.config[t.id] })));
        change({
          ...current,
          recent: id
            ? [id, ...local.recent.filter((n) => n !== id)].slice(0, 6)
            : local.recent,
        });
        loaded(true);
      });
    return () => {
      live = false;
      window.removeEventListener("online", network);
      window.removeEventListener("offline", network);
    };
  }, [id, sync]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        "trekkit:ui:" + owner,
        JSON.stringify({ recent: state.recent, dark: state.dark }),
      );
    } catch {
      queueMicrotask(() => notify("Browser storage unavailable"));
    }
    if (!owner || !changed.current) return;
    let sent = false;
    function flush() {
      if (sent) return;
      sent = true;
      sync.save(
        {
          library: Object.fromEntries(
            Object.entries(state.library).filter(([k]) => !/^2[45]:/.test(k)),
          ),
          favorites: state.favorites,
        },
        notify,
      );
    }
    const timer = setTimeout(flush, 400);
    window.addEventListener("pagehide", flush);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", flush);
      if (!mounted.current) void flush();
    };
  }, [state, owner, ready, sync]);
  function patch(p: Partial<State>) {
    changed.current = true;
    change((old) => ({ ...old, ...p }));
  }
  useEffect(() => {
    if (!owner) return;
    async function verify() {
      if (document.hidden) return;
      try {
        const r = await fetch("/api/trekkit/session", { cache: "no-store" });
        if (r.status === 401) {
          location.replace("/login");
          return;
        }
        if (!r.ok || (await r.json()).owner !== owner) location.reload();
      } catch {
        location.reload();
      }
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) location.reload();
    }
    window.addEventListener("pageshow", restore);
    window.addEventListener("focus", verify);
    document.addEventListener("visibilitychange", verify);
    return () => {
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("focus", verify);
      document.removeEventListener("visibilitychange", verify);
    };
  }, [owner]);
  if (!ready)
    return (
      <div className="tk">
        <main role="status">{status || "Checking your account?"}</main>
      </div>
    );
  const active = catalog.find((t) => t.id === id),
    available = catalog
      .filter((t) => t.enabled)
      .sort((a, b) => a.order - b.order);
  const favorite = (n: number) => (
    <button
      aria-label="Favourite tool"
      aria-pressed={state.favorites.includes(n)}
      onClick={() =>
        patch({
          favorites: state.favorites.includes(n)
            ? state.favorites.filter((x) => x !== n)
            : [...state.favorites, n],
        })
      }
    >
      <Star
        size={17}
        fill={state.favorites.includes(n) ? "currentColor" : "none"}
      />
    </button>
  );
  function cards(title: string, list: Tool[]) {
    return list.length ? (
      <section>
        <h2>{title}</h2>
        <div className="tk-cards">
          {list.map((t) => {
            const Icon = icons[t.id - 1];
            return (
              <article className="tk-card" key={t.id}>
                <div className="tk-row">
                  <span className="tk-badge" style={{ background: t.color }}>
                    <Icon />
                  </span>
                  {favorite(t.id)}
                </div>
                <small>
                  {t.category}
                  {t.offline ? " · Local calculations" : ""}
                </small>
                <h3>{t.name}</h3>
                <p>{t.maintenance || t.description}</p>
                <Link href={t.route} prefetch={false}>
                  Open tool <ArrowUpRight size={16} />
                </Link>
              </article>
            );
          })}
        </div>
      </section>
    ) : null;
  }
  const matches = available.filter(
    (t) =>
      (filter === "All" || filter === t.category) &&
      [...t.keywords, t.description]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const prefix = id + ":",
    key = prefix + name,
    book = state.library[key] || empty();
  function save(library: Library) {
    if (id === 24 || id === 25) {
      change({ ...state, library });
      return;
    }
    patch({ library });
  }
  const kit: Kit = {
    reference,
    id,
    v: book.values,
    rows: book.rows,
    replace: (b) => save({ ...state.library, [key]: b }),
    set: (f) => kit.replace({ ...book, values: { ...book.values, ...f } }),
    update: (rows) => kit.replace({ ...book, rows }),
  };
  function duplicate(blank: boolean) {
    const next = prompt("Save as")?.trim();
    if (!next || next.length > 60 || state.library[prefix + next]) return;
    save({ ...state.library, [prefix + next]: blank ? empty() : book });
    rename(next);
  }
  const Icon = icons[id - 1] || Backpack;
  const Component =
    id <= 4
      ? Convert
      : id <= 9
        ? Money
        : id <= 14 || id === 16 || id === 17
          ? Nature
          : id <= 20
            ? Plan
            : id < 25
              ? World
              : Files;
  return (
    <div className={"tk" + (state.dark ? " dark" : "")}>
      <nav>
        <Link href="/tools">
          <Backpack /> TrekKit
        </Link>
        <Link href="/dashboard">WanderTrek</Link>
        <Link href="/settings">Settings</Link>
        <button
          aria-label="Toggle theme"
          onClick={() => change({ ...state, dark: !state.dark })}
        >
          {state.dark ? <Sun /> : <Moon />}
        </button>
      </nav>
      <main>
        {!online && <p>Offline · live services unavailable</p>}
        <small role="status">{status}</small>
        {!active ? (
          <>
            <section className="tk-hero">
              <b>{available.length} tools · Free for members</b>
              <h1>TrekKit</h1>
              <h3>Smart Tools for Every Journey.</h3>
              <p>
                Plan the days, split the bills and find your way, from your
                first idea to the journey home.
              </p>
              <input
                aria-label="Search tools"
                type="search"
                placeholder="Search tools, e.g. fuel or packing"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </section>
            <div className="tk-actions">
              {["All", ...categories].map((c) => (
                <button
                  key={c}
                  className={filter === c ? "primary" : ""}
                  onClick={() => select(c)}
                >
                  {c}
                </button>
              ))}
              {query && (
                <button onClick={() => search("")}>Clear search</button>
              )}
            </div>
            {!query && filter === "All" && (
              <>
                {cards(
                  "Favourites",
                  available.filter((t) => state.favorites.includes(t.id)),
                )}
                {cards(
                  "Recently used",
                  state.recent.flatMap((n) =>
                    available.filter((t) => t.id === n),
                  ),
                )}
                {cards(
                  "Popular tools",
                  available.filter((t) => t.featured),
                )}
              </>
            )}
            {cards(
              query
                ? "Search results"
                : filter === "All"
                  ? "All tools"
                  : filter,
              matches,
            ) || <ResultEmpty />}
          </>
        ) : !active.enabled || active.maintenance ? (
          <p>{active.maintenance || "This tool is unavailable."}</p>
        ) : (
          <>
            <div className="tk-row">
              <Link href="/tools">← All tools</Link> / {active.category}{" "}
              {favorite(id)}
              <button
                onClick={async () => {
                  try {
                    if (navigator.share)
                      await navigator.share({
                        title: active.name,
                        url: location.href,
                      });
                    else {
                      await navigator.clipboard.writeText(location.href);
                      notify("Tool link copied");
                    }
                  } catch {
                    notify("Sharing unavailable or cancelled");
                  }
                }}
              >
                Share tool
              </button>
            </div>
            <div className="tk-row">
              <span className="tk-badge" style={{ background: active.color }}>
                <Icon />
              </span>
              <h1>{active.name}</h1>
            </div>
            <p>{active.description}</p>
            <section className="tk-panel tk-stack">
              {id < 24 && (
                <div className="tk-row no-print">
                  <label>
                    Saved plans
                    <select
                      value={name}
                      onChange={(e) => rename(e.target.value)}
                    >
                      {Array.from(
                        new Set([
                          "Draft",
                          ...Object.keys(state.library)
                            .filter((k) => k.startsWith(prefix))
                            .map((k) => k.slice(prefix.length)),
                        ]),
                      ).map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <button onClick={() => duplicate(true)}>New</button>
                  <button onClick={() => duplicate(false)}>Save a copy</button>
                  <button
                    onClick={() => {
                      if (confirm("Remove this plan?")) {
                        const next = { ...state.library };
                        delete next[key];
                        save(next);
                        rename("Draft");
                      }
                    }}
                  >
                    Delete / reset
                  </button>
                  <small>Account autosave</small>
                </div>
              )}
              <div id="tk-body">
                <Component key={key} {...kit} />
              </div>
              {id < 24 && (
                <Export title={active.name + " · " + name} rows={book.rows} />
              )}
            </section>
            <Help tool={active} />
            <div className="no-print">
              {cards(
                "Related tools",
                available
                  .filter((t) => t.category === active.category && t.id !== id)
                  .slice(0, 4),
              )}
            </div>
          </>
        )}
        <footer>Powered by WanderTrek</footer>
      </main>
    </div>
  );
}
function ResultEmpty() {
  return <p>No tools match. Try a different keyword or category.</p>;
}
