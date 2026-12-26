"use client";

import Link from "next/link";
import { ArrowUpRight, Mountain } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { locationText, type Destination, type Row } from "./fields";
import Photo from "./Photo";

type Summary = { text: string; location?: Row; source?: string };

export default function ExploreCard({
  place,
  children,
}: {
  place: Destination;
  children?: React.ReactNode;
}) {
  const card = useRef<HTMLElement>(null);
  const [summary, setSummary] = useState<Summary>();
  const [active, setActive] = useState(false);
  const [cover, setCover] = useState<Row>();
  const description = place.shortDescription || place.description || summary?.text;
  const image = place.coverImage?.url || place.coverImage?.placeRef ? place.coverImage : cover;
  const path = "/api/places/" + place.slug;
  const location = summary?.location
    ? locationText({ ...place, location: summary.location })
    : locationText(place);

  useEffect(() => {
    const element = card.current;
    if (!element) return;
    const controller = new AbortController();
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        if (window.matchMedia("(hover: none)").matches) setActive(true);
        if (!place.shortDescription && !place.description) {
          fetch(path + "/summary", { signal: controller.signal })
            .then((r) => (r.ok ? r.json() : { text: "" }))
            .then(setSummary)
            .catch(() => {
              if (!controller.signal.aborted) setSummary({ text: "" });
            });
        }
      },
      { rootMargin: "100px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [path, place.shortDescription, place.description]);

  useEffect(() => {
    if (!active || image) return;
    const controller = new AbortController();
    fetch(path + "/cover", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((photo) => {
        if (photo?.url) setCover(photo);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [active, image, path]);

  const badge = place.isFeatured
    ? "Featured"
    : place.isHiddenGem
      ? "Hidden gem"
      : place.isTrending
        ? "Trending"
        : "";
  return (
    <article
      ref={card}
      onPointerEnter={() => setActive(true)}
      onFocus={() => setActive(true)}
      className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border rule bg-[var(--paper)] shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative isolate flex aspect-[16/9] flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-800 to-slate-950 p-5 text-white">
        <Mountain aria-hidden className="absolute -right-6 -bottom-8 size-52 text-white/10" />
        {active && image && (
          <div className="absolute inset-0">
            <Photo photo={image} slug={place.slug} alt={place.name} />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
        <div className="relative flex flex-wrap gap-2 text-xs font-semibold">
          {[place.categories?.[0], badge].filter(Boolean).map((label) => (
            <span key={label} className="rounded-full bg-black/60 px-3 py-1">
              {label}
            </span>
          ))}
        </div>
        <div className="relative pb-5">
          {location && <p className="truncate text-sm text-white/90">{location}</p>}
          <h3 className="truncate !text-2xl !text-white">{place.name}</h3>
        </div>
      </div>
      <div className="flex grow flex-col gap-3 p-5">
        {!description && !summary ? (
          <div
            role="status"
            aria-label="Loading description"
            className="grid gap-2 py-1 motion-safe:animate-pulse"
          >
            {[100, 95, 72].map((width) => (
              <div
                key={width}
                style={{ width: width + "%" }}
                className="h-3 rounded bg-current/10"
              />
            ))}
          </div>
        ) : (
          <p className="muted line-clamp-4 leading-6">
            {description || "Explore the travel guide for " + place.name + "."}
          </p>
        )}
        {summary?.source && (
          <a
            href={summary.source}
            target="_blank"
            rel="noreferrer"
            className="muted text-xs underline"
          >
            Wikipedia contributors · CC BY-SA 4.0
          </a>
        )}
        <Link
          prefetch={false}
          href={"/places/" + place.slug}
          className="pill primary mt-auto"
          aria-label={"Explore " + place.name}
        >
          Explore <ArrowUpRight size={16} />
        </Link>
        {children}
      </div>
    </article>
  );
}
