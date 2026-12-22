import type { Row } from "./fields";
import { Problem } from "./validate";
import { suggestions as wikipedia } from "./wikimedia";

export type PhotoChoice = {
  photo: Row;
  source: Row;
  license?: string;
  licenseUrl?: string;
  download?: string;
};
function link(url: string) {
  const target = new URL(url);
  target.searchParams.set("utm_source", "wandertrek");
  target.searchParams.set("utm_medium", "referral");
  return target.href;
}
async function search(url: string, authorization: string) {
  const response = await fetch(url, {
    headers: { Authorization: authorization },
    signal: AbortSignal.timeout(6500),
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error("Photo search unavailable");
  return response.json();
}
type Pexels = {
  url: string;
  photographer: string;
  photographer_url: string;
  alt: string;
  src: { large2x: string };
};
type Unsplash = {
  urls: { regular: string };
  links: { html: string; download_location: string };
  alt_description: string;
  user: { name: string; links: { html: string } };
};
async function pexels(q: string, key: string): Promise<PhotoChoice[]> {
  const { photos } = await search(
    "https://api.pexels.com/v1/search?" +
      new URLSearchParams({ query: q, per_page: "6", orientation: "landscape" }),
    key,
  );
  return photos.map((p: Pexels) => ({
    photo: {
      url: p.src.large2x,
      title: p.alt || q,
      source: "Pexels",
      attribution: p.photographer,
      creditUrl: p.photographer_url,
      kind: "External",
    },
    source: { name: "Pexels · " + p.photographer, url: p.url, category: "Photography" },
  }));
}
async function unsplash(q: string, key: string): Promise<PhotoChoice[]> {
  const { results } = await search(
    "https://api.unsplash.com/search/photos?" +
      new URLSearchParams({ query: q, per_page: "6", orientation: "landscape", content_filter: "high" }),
    "Client-ID " + key,
  );
  return results.map((p: Unsplash) => ({
    photo: {
      url: p.urls.regular,
      title: p.alt_description || q,
      source: "Unsplash",
      attribution: p.user.name,
      creditUrl: link(p.user.links.html),
      kind: "External",
    },
    source: { name: "Unsplash · " + p.user.name, url: link(p.links.html), category: "Photography" },
    download: p.links.download_location,
  }));
}
export async function trackSelection(value: unknown) {
  if (
    typeof value !== "string" ||
    value.length > 1500 ||
    !/^https:\/\/api\.unsplash\.com\/photos\/[\w-]+\/download(?:\?[^#]*)?$/.test(value)
  )
    throw new Problem("Invalid photo selection");
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) throw new Problem("Unsplash is not configured", 503);
  const url = new URL(value);
  const endpoint = "https://api.unsplash.com" + url.pathname;
  const tracking = url.searchParams.get("ixid");
  const response = await fetch(
    endpoint + (tracking ? "?" + new URLSearchParams({ ixid: tracking }) : ""),
    {
      headers: { Authorization: "Client-ID " + key },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(6000),
    },
  ).catch(() => null);
  if (!response?.ok) throw new Problem("Unable to confirm Unsplash selection. Try again.", 503);
  return { ok: true };
}
export async function suggestions(query: string) {
  const q = query.trim();
  if (q.length < 2 || q.length > 150) throw new Problem("Enter a destination name (2–150 characters)");
  const pk = process.env.PEXELS_API_KEY?.trim(),
    uk = process.env.UNSPLASH_ACCESS_KEY?.trim();
  const [wiki, p, u] = await Promise.all([
    wikipedia(q).catch(() => null),
    pk ? pexels(q, pk).catch(() => null) : [],
    uk ? unsplash(q, uk).catch(() => null) : [],
  ]);
  const notices: string[] = [];
  if (!wiki) notices.push("Wikipedia is unavailable.");
  else if (!wiki.photos) notices.push("Commons photos are unavailable.");
  if (!p) notices.push("Pexels search failed. Check your key or quota.");
  if (!u) notices.push("Unsplash search failed. Check your key or quota.");
  const missing = [!pk && "Pexels", !uk && "Unsplash"].filter(Boolean);
  if (missing.length) notices.push("Optional API keys missing for " + missing.join(" and ") + ".");
  const photos: PhotoChoice[] = [...(p || []), ...(u || []), ...(wiki?.photos || [])];
  return { articles: wiki?.articles || [], photos, notices };
}
