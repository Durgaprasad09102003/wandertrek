"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Share2, Play } from "lucide-react";
import Photo from "./Photo";
import type { Row } from "./fields";
import type { Clip } from "./providers";

export function Sections({ links, slug }: { links: string[][]; slug?: string }) {
  const [active, set] = useState("overview");
  useEffect(() => {
    const elements = links.map(([k]) => document.getElementById(k)).filter(Boolean);
    function scroll() {
      set(elements.filter((el) => el!.getBoundingClientRect().top < 145).pop()?.id || "overview");
    }
    window.addEventListener("scroll", scroll, { passive: true });
    scroll();
    return () => window.removeEventListener("scroll", scroll);
  }, [links]);
  useEffect(() => {
    if (slug) fetch("/api/places/" + slug + "/view", { method: "POST" }).catch(() => {});
  }, [slug]);
  return (
    <nav aria-label="Guide sections" className="sticky top-0 z-30 border-b rule bg-[var(--paper)]">
      <div className="wrap rail">
        {links.map(([k, label]) => (
          <a
            key={k}
            href={"#" + k}
            className={
              "rounded-full px-4 py-2 text-sm font-semibold " +
              (active === k ? "bg-emerald-700 text-white" : "")
            }
            aria-current={active === k ? "location" : undefined}
          >
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}
export function Share() {
  const [label, set] = useState("Share");
  return (
    <button
      className="pill"
      onClick={async () => {
        try {
          if (navigator.share) await navigator.share({ url: location.href });
          else {
            await navigator.clipboard.writeText(location.href);
            set("Copied");
          }
        } catch {
          set("Share");
        }
      }}
    >
      <Share2 size={16} />
      {label}
    </button>
  );
}
export function Tabs({ labels, children }: { labels: string[]; children: React.ReactNode[] }) {
  const [index, set] = useState(0);
  return (
    <>
      <div className="rail">
        {labels.map((l, i) => (
          <button className="pill" aria-pressed={i === index} key={l} onClick={() => set(i)}>
            {l}
          </button>
        ))}
      </div>
      {children[index]}
    </>
  );
}
export function Nearby({ items, miles }: { items: Row[]; miles: boolean }) {
  const [km, set] = useState(0);
  const display = (n: number) => (miles ? Number((n * 0.621371).toFixed(1)) + " mi" : n + " km");
  const visible = items.filter((i) => !km || (i.distance && +i.distance <= km));
  return (
    <>
      <div className="rail">
        {[0, 5, 10, 25, 50, 100].map((n) => (
          <button key={n} className="pill" aria-pressed={n === km} onClick={() => set(n)}>
            {n ? "Within " + display(n) : "All"}
          </button>
        ))}
      </div>
      {!visible.length && <p>No matching places nearby.</p>}
      <div className="tiles">
        {visible.map((i, k) => (
          <article key={k} className="panel">
            {(i.image || i.placeRef) && (
              <div className="relative mb-3 aspect-video overflow-hidden rounded-xl">
                <Photo photo={{ ...i, url: i.image }} slug={i.slug} alt={i.name} />
              </div>
            )}
            <p className="muted">{i.category}</p>
            <h3>{i.name}</h3>
            <p>
              {[i.distance && display(Number(i.distance)), i.distanceType, i.travelTime]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="muted">{i.description}</p>
            {i.slug && (
              <Link className="accent" href={"/places/" + i.slug}>
                Explore →
              </Link>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
export function Gallery({ photos, slug }: { photos: Row[]; slug?: string }) {
  const [tab, setTab] = useState("All"),
    [index, setIndex] = useState(0),
    [zoom, setZoom] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const filtered = photos.filter((p) => tab === "All" || (p.kind || "External") === tab);
  const p = filtered[index];
  function move(n: number) {
    setIndex((index + n + filtered.length) % filtered.length);
    setZoom(false);
  }
  return (
    <>
      <div className="rail">
        {["All", "Official", "Admin uploaded", "External"].map((t) => (
          <button
            key={t}
            className="pill"
            aria-pressed={tab === t}
            onClick={() => {
              setTab(t);
              setIndex(0);
            }}
          >
            {t} photos
          </button>
        ))}
      </div>
      <div className="tiles">
        {filtered.map((photo, i) => (
          <div key={i} className="group relative aspect-[4/3] overflow-hidden rounded-xl">
            <button
              className="absolute inset-0 z-[1]"
              onClick={() => {
                setIndex(i);
                setZoom(false);
                ref.current?.showModal();
              }}
              aria-label={"Open photo " + (i + 1)}
            />
            <Photo
              photo={photo}
              slug={slug}
              index={photos.indexOf(photo)}
              alt={photo.title || "Destination photo"}
            />
          </div>
        ))}
      </div>
      {!filtered.length && <p>No photos in this category.</p>}
      <dialog
        ref={ref}
        className="h-dvh w-screen bg-black p-4 text-white"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
      >
        {p && (
          <>
            <div className="flex flex-wrap justify-center gap-3 py-3">
              {index + 1} / {filtered.length}
              <button onClick={() => move(-1)}>Previous</button>
              <button onClick={() => move(1)}>Next</button>
              <button onClick={() => setZoom(!zoom)}>Zoom {zoom ? "out" : "in"}</button>
              <button onClick={() => ref.current?.close()}>Close</button>
            </div>
            <div className="h-[74vh] overflow-auto">
              <div
                key={index}
                className={"relative [&_img]:object-contain " + (zoom ? "h-[160%] w-[180%]" : "h-full")}
              >
                <Photo photo={p} slug={slug} index={photos.indexOf(p)} alt={p.title} eager />
              </div>
            </div>
            <p className="text-center">
              {p.title} {p.caption}
            </p>
          </>
        )}
      </dialog>
    </>
  );
}
export function Videos({
  slug,
  initial,
}: {
  slug: string;
  initial: { items: Clip[]; next: string; unavailable: boolean };
}) {
  const [data, set] = useState(initial),
    [busy, wait] = useState(false),
    [error, fail] = useState(false);
  async function more() {
    wait(true);
    fail(false);
    try {
      const r = await fetch(
        "/api/places/" + slug + "/videos?pageToken=" + encodeURIComponent(data.next),
      );
      if (!r.ok) throw Error();
      const res = await r.json();
      set({ ...res, items: [...data.items, ...res.items] });
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="tiles">
        {data.items.map((v, i) => (
          <a
            key={i}
            className="panel group"
            target="_blank"
            rel="noreferrer"
            href={"https://www.youtube.com/watch?v=" + v.id}
          >
            <div className="relative mb-3 aspect-video overflow-hidden rounded-xl">
              <Photo
                photo={{ url: "https://i.ytimg.com/vi/" + v.id + "/hqdefault.jpg" }}
                alt={v.title}
              />
              <Play className="absolute top-1/2 left-1/2 -translate-1/2 text-white drop-shadow-lg" />
            </div>
            <strong>
              {v.featured ? "Featured · " : ""}
              {v.title}
            </strong>
            <p className="muted">
              {[v.channel, v.duration, v.date, v.views && v.views + " views"]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <span className="accent">Play on YouTube ↗</span>
          </a>
        ))}
      </div>
      {(error || data.unavailable) && <p>Video discovery is unavailable.</p>}
      {data.next && (
        <button disabled={busy} className="pill mt-5" onClick={more}>
          Load more videos
        </button>
      )}
    </>
  );
}
