import { Problem } from "./validate";
import type { Row } from "./fields";
type Page = {
  title: string;
  coordinates?: { lat: number; lon: number }[];
  pageid: number;
  index: number;
  extract?: string;
  pageimage?: string;
  images?: { title: string }[];
  imageinfo?: {
    thumburl: string;
    descriptionurl: string;
    extmetadata: Record<string, { value: string }>;
  }[];
};
async function pages(
  host: "en.wikipedia.org" | "commons.wikimedia.org",
  options: Record<string, string>,
): Promise<Page[]> {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    ...options,
  });
  const res = await fetch("https://" + host + "/w/api.php?" + params, {
    headers: {
      "User-Agent":
        "WanderTrek/1.0 (destination editor; " + (process.env.APP_URL || "local development") + ")",
    },
    signal: AbortSignal.timeout(6500),
    next: { revalidate: 86400 },
  });
  if (!res.ok) throw new Error("Unavailable");
  const data = await res.json();
  if (data.error) throw new Error("Search unavailable");
  return data.query?.pages || [];
}
function plain(s: string) {
  return s
    .replace(/<[^>]*>/g, " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&#039;", "'")
    .replaceAll("&quot;", '"')
    .replace(/\s+/g, " ")
    .trim();
}
async function covers(articles: Page[]) {
  const titles = [
    ...new Set(
      [
        ...articles.map((a) => (a.pageimage ? "File:" + a.pageimage.replaceAll("_", " ") : "")),
        ...articles.flatMap((a) => a.images?.map((i) => i.title) || []),
      ].filter((t) => /\.jpe?g$/i.test(t) && !/(logo|icon|locator|flag of|map of)/i.test(t)),
    ),
  ].slice(0, 10);
  if (!titles.length) return [];
  const files = await pages("commons.wikimedia.org", {
    titles: titles.join("|"),
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "1280",
    iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|Attribution|Restrictions",
  });
  return files
    .flatMap((file) => {
      const info = file.imageinfo?.[0],
        meta = info?.extmetadata;
      const license = meta?.LicenseShortName?.value || "";
      const credit = plain(meta?.Attribution?.value || meta?.Artist?.value || "");
      const licenseUrl = meta?.LicenseUrl?.value?.replace(/^http:/, "https:");
      if (
        !info?.thumburl ||
        !/^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//.test(info.thumburl) ||
        !info.descriptionurl?.startsWith("https://commons.wikimedia.org/") ||
        !credit ||
        credit.length > 140 ||
        /no machine-readable|assumed|unknown author/i.test(credit) ||
        meta?.Restrictions?.value ||
        !/^CC (BY(-SA)? [1-4]\.0|0|Zero)$/i.test(license) ||
        !licenseUrl?.startsWith("https://creativecommons.org/")
      )
        return [];
      return [
        {
          photo: {
            url: info.thumburl,
            title: file.title.slice(5),
            source: "Wikimedia Commons",
            attribution: credit + " · " + license,
            kind: "External",
          } as Row,
          source: {
            name: file.title + " · " + credit,
            url: info.descriptionurl,
            category: "Photography · " + license,
          },
          licenseUrl,
          license,
        },
      ];
    })
    .slice(0, 6);
}
export async function suggestions(query: string, exact = false) {
  const name = query.trim();
  if (name.length < 2 || name.length > 150) throw new Problem("Enter a destination name");
  const articles = await pages("en.wikipedia.org", {
    generator: "search",
    gsrsearch: name,
    gsrlimit: "3",
    gsrnamespace: "0",
    prop: exact ? "extracts|coordinates" : "extracts|pageimages|images",
    exintro: "1",
    explaintext: "1",
    exchars: "480",
    exlimit: "3",
    piprop: "name",
    pilicense: "free",
    imlimit: "50",
  }).catch(() => {
    throw new Problem("Wikipedia is unavailable. Try again or enter details manually.", 503);
  });
  articles.sort((a, b) => a.index - b.index);
  const photos = exact ? [] : await covers(articles).catch(() => null);
  return {
    photos,
    articles: articles.flatMap((a) => {
      const excerpt = a.extract?.split("\n")[0].trim() || "";
      const end = excerpt.lastIndexOf(". ");
      const text = end > 70 ? excerpt.slice(0, end + 1) : excerpt;
      return text
        ? [
            {
              text,
              title: a.title,
              point: a.coordinates?.[0],
              source: {
                name: "Wikipedia contributors · " + a.title,
                url: "https://en.wikipedia.org/?curid=" + a.pageid,
                category: "Short description · excerpt or adaptation · CC BY-SA 4.0",
              },
            },
          ]
        : [];
    }),
  };
}
