import { liveGuide } from "@/features/places/live-guide";
import { account } from "@/lib/auth/session";
import { localDate } from "@/features/settings/config";
import TrackView from "@/components/settings/TrackView";
import { isAdmin, requireMember } from "@/lib/auth/access";
import PlaceActions from "@/features/places/PlaceActions";
import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Guide from "@/features/places/Guide";
import { published, related, nearby, visible } from "@/features/places/query";
import { weather, videos } from "@/features/places/providers";
import Place from "@/models/Place";
import type { Row } from "@/features/places/fields";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const load = cache(async (slug: string) => {
  await requireMember();
  const p = await published(slug);
  if (!p) notFound();
  return liveGuide(p);
});
const base = process.env.APP_URL || "http://localhost:3000";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).slug);
  const title = p.seo?.title || p.name + " travel guide | WanderTrek",
    description = p.seo?.description || p.shortDescription || p.description?.slice(0, 160);
  const url = new URL("/places/" + p.slug, base).href;
  const images = [
    {
      url: p.coverImage?.url || new URL("/images/travel-hero.jpg", base).href,
      alt: p.coverImage?.alt || p.name,
    },
  ];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export default async function Page({ params }: Props) {
  const p = await load((await params).slug);
  const user = (await account())?.user;
  const prefs = user?.appearancePreferences || {};
  if (prefs.time === "12-hour") {
    for (const item of (p as unknown as { itineraries?: Row[] }).itineraries || []) {
      if (/^([01]\d|2[0-3]):[0-5]\d$/.test(item.time)) {
        const h = Number(item.time.slice(0, 2));
        item.time = (h % 12 || 12) + item.time.slice(2) + (h >= 12 ? " pm" : " am");
      }
    }
  }
  const configured = p.nearbyAttractions || [];
  const [live, clips, close, more, links] = await Promise.all([
    weather(p).catch(() => null),
    videos(p).catch(() => undefined),
    nearby(p, 100),
    related(p),
    Place.distinct("slug", { ...visible, slug: { $in: configured.map((i) => i.slug).filter(Boolean) } }),
  ]);
  if (live && prefs.temperature === "Fahrenheit") {
    const f = (v: string) => Math.round((parseFloat(v) * 9) / 5 + 32) + "\u00b0F";
    live.temperature = f(live.temperature);
    live.feelsLike = f(live.feelsLike);
    for (const item of live.forecast) item.temperature = f(item.temperature);
  }
  const near: Row[] = configured.map((r) => ({ ...r, slug: links.includes(r.slug) ? r.slug : "" }));
  for (const item of close)
    if (!near.some((r) => r.slug === item.slug))
      near.push({
        ...item.coverImage,
        name: item.name,
        image: item.coverImage?.url,
        slug: item.slug,
        category: item.categories?.[0],
        description: item.shortDescription,
        distance: (item.metres / 1000).toFixed(1),
        distanceType: "Straight-line",
      });
  const data = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: p.name,
    description: p.shortDescription,
    image: p.coverImage?.url,
    url: new URL("/places/" + p.slug, base).href,
    geo: p.location?.latitude
      ? { "@type": "GeoCoordinates", latitude: p.location.latitude, longitude: p.location.longitude }
      : undefined,
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
      />
      {!p._id.startsWith("sheet-") && (await isAdmin()) && (
        <div className="wrap mb-4 flex flex-wrap items-center justify-between gap-2">
          <strong>{p.name}</strong>
          <PlaceActions id={p._id} name={p.name} />
        </div>
      )}
      {user?.privacyPreferences?.Storehistory && <TrackView slug={p.slug} />}
      <Guide
        updated={localDate(p.updatedAt, prefs, false)}
        miles={prefs.distance === "Miles"}
        p={p}
        live={live}
        clips={clips}
        near={near}
        related={more}
      />
    </>
  );
}
