import { openMeteo } from "./open-meteo";
import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";
import { Problem } from "./validate";
import { rows, videoId, type Destination, type Row } from "./fields";
import { model, models, Schema } from "mongoose";
import Place from "@/models/Place";

async function request(url: string, init: RequestInit = {}) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8500), ...init });
  if (!r.ok) throw new Problem("Provider unavailable", 503);
  return r.json();
}
function secret(name: string) {
  const value = process.env[name];
  if (!value) throw new Problem("Provider not configured", 503);
  return value;
}
export async function weather(place: Destination) {
  const l = place.location;
  if (!l?.latitude || !l.longitude) return null;
  if (!process.env.WEATHER_API_KEY) return openMeteo(l.latitude, l.longitude);
  const base = "https://api.openweathermap.org/data/2.5/";
  const params = new URLSearchParams({
    lat: l.latitude,
    lon: l.longitude,
    units: "metric",
    appid: secret("WEATHER_API_KEY"),
  });
  const cached = { next: { revalidate: 900 } };
  const [w, f] = await Promise.all([
    request(base + "weather?" + params, cached),
    request(base + "forecast?" + params, cached).catch(() => null),
  ]);
  const time = (n: number) =>
    new Date((n + w.timezone) * 1000).toISOString().slice(5, 16).replace("T", " ");
  const forecast: Row[] = (f?.list || [])
    .slice(0, 8)
    .map(
      (x: { dt: number; pop: number; main: { temp: number }; weather: { description: string }[] }) => ({
        time: time(x.dt),
        temperature: Math.round(x.main.temp) + "°C",
        condition: x.weather[0].description,
        rain: Math.round(x.pop * 100) + "%",
      }),
    );
  return {
    provider: "OpenWeather",
    temperature: Math.round(w.main.temp) + "°C",
    feelsLike: Math.round(w.main.feels_like) + "°C",
    condition: w.weather[0].description,
    humidity: w.main.humidity + "%",
    wind: w.wind.speed + " m/s",
    sunrise: time(w.sys.sunrise),
    sunset: time(w.sys.sunset),
    updated: time(w.dt),
    forecast,
  };
}
export interface Clip {
  id: string;
  title: string;
  channel?: string;
  date?: string;
  views?: string;
  duration?: string;
  featured?: boolean;
}
export async function videos(p: Destination, page = "") {
  const manual = p.youtubeVideos || [],
    blocked = new Set(manual.map((v) => videoId(v.url)));
  const ids = page
    ? []
    : manual
        .filter((v) => v.exclude !== "Yes")
        .sort((a, b) => Number(b.featured === "Yes") - Number(a.featured === "Yes"))
        .map((v) => videoId(v.url))
        .filter(Boolean);
  const key = process.env.YOUTUBE_API_KEY;
  const base = "https://www.googleapis.com/youtube/v3/";
  const cached = { next: { revalidate: 21600 } };
  let next = "",
    failed = false;
  if (key && p.autoVideos) {
    const params = new URLSearchParams({
      part: "snippet",
      type: "video",
      videoEmbeddable: "true",
      videoSyndicated: "true",
      maxResults: "8",
      q:
        p.youtubeSearchKeywords ||
        [p.name, p.location?.state, p.location?.country, "travel guide"].filter(Boolean).join(" "),
      key,
    });
    if (page) params.set("pageToken", page);
    const results = await request(base + "search?" + params, cached).catch(() => null);
    failed = !results;
    next = results?.nextPageToken || "";
    for (const result of results?.items || [])
      if (!blocked.has(result.id.videoId)) ids.push(result.id.videoId);
  }
  const items: Clip[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const results = key
      ? await request(
          base +
            "videos?" +
            new URLSearchParams({
              part: "snippet,contentDetails,statistics,status",
              id: batch.join(","),
              key,
            }),
          cached,
        ).catch(() => null)
      : null;
    for (const id of batch) {
      const v = results?.items.find((x: { id: string }) => x.id === id);
      const m = manual.find((x) => videoId(x.url) === id);
      if (results && (!v || v.status.privacyStatus === "private" || !v.status.embeddable)) continue;
      items.push({
        id,
        title: v?.snippet.title || m?.title || "Watch on YouTube",
        channel: v?.snippet.channelTitle,
        date: v?.snippet.publishedAt.slice(0, 10),
        duration: v?.contentDetails.duration.replace("PT", "").toLowerCase(),
        views: v?.statistics.viewCount,
        featured: m?.featured === "Yes",
      });
    }
  }
  return { items, next, unavailable: p.autoVideos && (!key || failed) };
}
const google = "https://places.googleapis.com/v1/places";
export async function photoSearch(q: string) {
  const key = secret("GOOGLE_PLACES_API_KEY");
  const result = await request(google + ":searchText", {
    method: "POST",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "places.id,places.displayName,places.photos",
    },
    body: JSON.stringify({ textQuery: q, maxResultCount: 3 }),
  });
  return (result.places || []).flatMap(
    (p: { id: string; displayName: { text: string }; photos?: unknown[] }) =>
      (p.photos || []).slice(0, 4).map((_, i) => ({
        placeRef: p.id,
        photoIndex: String(i),
        title: p.displayName.text,
        kind: "External",
      })),
  );
}
export async function googlePhoto(row: Row) {
  if (!row.placeRef) return row;
  const key = secret("GOOGLE_PLACES_API_KEY");
  const place = await request(google + "/" + encodeURIComponent(row.placeRef), {
    cache: "no-store",
    headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "photos" },
  });
  const photo = place.photos?.[Number(row.photoIndex) || 0];
  if (!photo) return null;
  const result = await request(
    "https://places.googleapis.com/v1/" + photo.name + "/media?maxWidthPx=1440&skipHttpRedirect=true",
    { cache: "no-store", headers: { "X-Goog-Api-Key": key } },
  );
  return {
    ...row,
    url: result.photoUri,
    source: "Google Maps",
    attribution: (photo.authorAttributions || [])
      .map((a: { displayName: string }) => a.displayName)
      .join(", "),
    authorUrl: photo.authorAttributions?.[0]?.uri || "",
  };
}

const Asset =
  models.PlaceAsset ||
  model(
    "PlaceAsset",
    new Schema({ url: { type: String, unique: true }, publicId: String }, { timestamps: true }),
  );
export async function cloud(action: string, publicId: string, file?: Blob) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHash("sha256")
    .update("public_id=" + publicId + "&timestamp=" + timestamp + secret("CLOUDINARY_API_SECRET"))
    .digest("hex");
  const body = new FormData();
  for (const [k, v] of Object.entries({
    timestamp,
    signature,
    public_id: publicId,
    api_key: secret("CLOUDINARY_API_KEY"),
  }))
    body.set(k, v);
  if (file) body.set("file", file, "place.webp");
  return request(
    "https://api.cloudinary.com/v1_1/" + secret("CLOUDINARY_CLOUD_NAME") + "/image/" + action,
    { method: "POST", body },
  );
}
export async function upload(file: FormDataEntryValue | null) {
  if (
    !(file instanceof File) ||
    file.size > 5 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw new Problem("Choose a JPEG, PNG or WebP up to 5 MB");
  const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40000000 });
  const meta = await image.metadata().catch(() => null);
  if (!meta || "image/" + meta.format !== file.type) throw new Problem("Invalid image");
  const buffer = await image
    .rotate()
    .resize({ width: 2200, withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer();
  const id = "wandertrek/" + randomUUID();
  const result = await cloud("upload", id, new Blob([new Uint8Array(buffer)]));
  await Asset.create({ url: result.secure_url, publicId: id });
  return { url: result.secure_url, kind: "Admin uploaded" };
}
export async function cleanup(place: Destination) {
  const urls = [
    place.coverImage?.url,
    ...(place.gallery || []).map((x) => x.url),
    ...["activities", "accommodations", "nearbyAttractions", "restaurants"].flatMap((key) =>
      rows(place, key).map((r) => r.image),
    ),
  ].filter(Boolean);
  for (const asset of await Asset.find({ url: { $in: urls } })) {
    const paths = [
      "coverImage.url",
      "gallery.url",
      "activities.image",
      "nearbyAttractions.image",
      "accommodations.image",
      "restaurants.image",
    ];
    if (await Place.exists({ $or: paths.map((k) => ({ [k]: asset.url })) })) continue;
    await cloud("destroy", asset.publicId);
    await asset.deleteOne();
  }
}
