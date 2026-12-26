import { rows, type Destination, type Row } from "./fields";
import { findLocations } from "./open-meteo";
import { suggestions } from "./wikimedia";

// Keep the original label for display. Only parse geographic hints after the first comma.
function destinationLabel(label: string) {
  const [first, ...rest] = label.split(",").map((part) => part.trim());
  const context = rest.filter(Boolean).join(", ");
  const hints = context
    .split(/[,;&/|\u2013\u2014]|\s+-\s+|\s+and\s+/i)
    .flatMap((part) => part.split(/-(?=[A-Z])/))
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  return { name: first || label.trim(), context, hints };
}

type PixabayHit = {
  previewURL: string;
  pageURL: string;
  user: string;
  tags: string;
};

async function pixabay(query: string, key: string): Promise<Row[]> {
  const params = new URLSearchParams({
    key,
    q: query.slice(0, 100),
    image_type: "photo",
    safesearch: "true",
    per_page: "6",
  });
  const response = await fetch("https://pixabay.com/api/?" + params, {
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(6500),
  });
  if (!response.ok) throw new Error("Pixabay unavailable");
  const { hits } = await response.json();
  return hits.map((hit: PixabayHit) => ({
    url: hit.previewURL.replace("_150.", "_1280."),
    preview: hit.previewURL,
    title: hit.tags || query,
    source: "Pixabay",
    attribution: hit.user,
    creditUrl: hit.pageURL,
    kind: "External",
  }));
}

async function destinationPhotos(label: string, key: string) {
  const { name, context, hints } = destinationLabel(label);
  if (hints.length === 1) {
    const local = await pixabay(name + " " + context, key);
    if (local.length) return local;
  }
  return pixabay(name, key);
}

export async function liveCover(place: Destination) {
  if (place.coverImage?.url || place.coverImage?.placeRef) return place.coverImage;
  const key = process.env.PIXABAY_API_KEY?.trim();
  return key ? ((await destinationPhotos(place.name, key).catch(() => []))[0] ?? null) : null;
}

export async function liveGuide(place: Destination, includePhotos = true): Promise<Destination> {
  const p: Destination & { informationSources?: Row[] } = { ...place };
  const { name, hints } = destinationLabel(p.name);
  const key = process.env.PIXABAY_API_KEY?.trim();
  const cover = !p.coverImage?.url && !p.coverImage?.placeRef;
  const gallery = !p.gallery?.some((r) => r.url || r.placeRef);
  const loc = p.location || {};
  const [photos, wiki, cities] = await Promise.all([
    includePhotos && key && (cover || gallery)
      ? destinationPhotos(p.name, key).catch(() => [])
      : [],
    (!p.description && !p.shortDescription) || (hints.length && !loc.latitude && !loc.longitude)
      ? suggestions(name, true).catch(() => null)
      : null,
    !loc.latitude && !loc.longitude ? findLocations(name).catch(() => []) : [],
  ]);
  const target = name.toLowerCase();
  const matches = cities.filter(
    (c: Row) =>
      c.city.toLowerCase() === target &&
      hints.every((h) => [c.state, c.country].some((v) => v?.toLowerCase() === h)) &&
      ["state", "country", "city"].every(
        (k) => !loc[k] || loc[k].toLowerCase() === c[k]?.toLowerCase(),
      ),
  );
  const articles = wiki?.articles.filter((a) => {
    if (/may (also )?refer to/i.test(a.text)) return false;
    const text = (a.title + " " + a.text).toLowerCase();
    return (
      hints.every((h) => text.includes(h)) ||
      (a.point &&
        matches.some(
          (c: Row) =>
            Math.hypot(a.point!.lat - Number(c.latitude), a.point!.lon - Number(c.longitude)) < 0.3,
        ))
    );
  });
  // Prefer the highest-ranked geographic article over population order for shared names.
  const ranked = articles?.find(
    (a) =>
      a.point &&
      (a.title.toLowerCase() === target || a.title.toLowerCase().startsWith(target + ", ")),
  );
  const point = ranked?.point;
  const city =
    (point &&
      matches.find(
        (c: Row) =>
          Math.hypot(point.lat - Number(c.latitude), point.lon - Number(c.longitude)) < 0.3,
      )) ||
    (point && !loc.state && !loc.country && !loc.city ? undefined : matches[0]);
  if (city) p.location = { ...loc, ...city };
  const region = p.location?.state;
  const article = articles?.find((a) => {
    const title = a.title.toLowerCase();

    if (
      a.point &&
      p.location?.latitude &&
      p.location.longitude &&
      Math.hypot(
        a.point.lat - Number(p.location.latitude),
        a.point.lon - Number(p.location.longitude),
      ) > 1
    )
      return false;
    return (
      (a === ranked && !loc.state && !loc.country && !loc.city) ||
      title === target ||
      (region && title === target + ", " + region.toLowerCase())
    );
  });
  if (article) {
    if (article.point && !p.location?.latitude && !p.location?.longitude) {
      p.location = {
        ...loc,
        latitude: String(article.point.lat),
        longitude: String(article.point.lon),
      };
    }
    if (!p.description && !p.shortDescription) {
      p.shortDescription = article.text;
      p.informationSources = [...rows(p, "informationSources"), article.source];
    }
  }
  if (cover && photos.length) p.coverImage = photos[0];
  if (gallery && photos.length) p.gallery = photos;
  return p;
}
