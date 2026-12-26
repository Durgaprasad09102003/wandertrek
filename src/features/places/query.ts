import { sheetPlaces } from "./sheet-places";
import connectDB from "@/lib/mongodb";
import Place, { Category, RemovedSheetPlace } from "@/models/Place";
import { categories, type Destination } from "./fields";
import { Problem } from "./validate";
export const visible = { status: "published", deletedAt: null } as const;
export const summary =
  "name placeId slug shortDescription categories coverImage location bestTimeToVisit budget isFeatured isTrending isHiddenGem createdAt updatedAt viewCount status deletedAt";
const orders: Record<string, Record<string, 1 | -1>> = {
  recent: { createdAt: -1 },
  popular: { isTrending: -1, isFeatured: -1, viewCount: -1 },
  az: { name: 1 },
  za: { name: -1 },
  low: { amount: 1 },
  high: { amount: -1 },
  views: { viewCount: -1 },
};
function literal(s: string) {
  return s.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
export function pageNumber(v: string | null, def = 1, max = 100000) {
  return Math.min(max, Math.max(1, Math.floor(Number(v) || def)));
}
export async function categoryList() {
  await connectDB();
  const extra = await Category.distinct("name");
  const sheet = await sheetPlaces();
  return [...new Set([...sheet.flatMap((p) => p.categories), ...categories, ...extra.map(String)])];
}
// MongoDB edits take precedence over the original Excel row, even after a rename or deletion.
export async function unmanagedRows() {
  await connectDB();
  const sheet = await sheetPlaces();
  if (!sheet.length) return [];
  const [managed, removed] = await Promise.all([
    Place.find({}, "name slug").lean(),
    RemovedSheetPlace.distinct("_id"),
  ]);
  const names = new Set(managed.map((p) => p.name.toLowerCase()));
  const slugs = new Set([...removed, ...managed.map((p) => p.slug)]);
  return sheet.filter((row) => !slugs.has(row.slug) && !names.has(row.name.toLowerCase()));
}

export async function search(q: URLSearchParams, admin = false) {
  await connectDB();
  const filter: Record<string, unknown> = admin
    ? { deletedAt: q.get("status") === "trash" ? { $ne: null } : null }
    : { ...visible };
  if (admin && ["published", "draft", "unpublished"].includes(q.get("status") || ""))
    filter.status = q.get("status");
  const term = q.get("q")?.trim();
  if (term)
    filter.$or = [
      "name",
      "placeId",
      "alternativeNames",
      "location.city",
      "location.country",
      "location.state",
      "location.district",
      "location.address",
      "categories",
      "tags",
      "shortDescription",
      "description",
      "nearbyAttractions.name",
    ].map((k) => ({ [k]: new RegExp(literal(term), "i") }));
  for (const [key, path] of Object.entries({
    continent: "location.continent",
    country: "location.country",
    state: "location.state",
    district: "location.district",
    category: "categories",
    season: "bestTimeToVisit.season",
    difficulty: "bestTimeToVisit.difficulty",
    transport: "transportation.publicTransport",
    entry: "entryFees.entry",
    currency: "budget.currency",
  })) {
    const value = q.get(key)?.trim();
    if (value) filter[path] = new RegExp("^" + literal(value) + "$", "i");
  }
  const match = ["Solo", "Families"]
    .filter((k) => q.get(k))
    .map((name) => ({ travellerSuitability: { $elemMatch: { name, status: q.get(name) } } }));
  if (match.length) filter.$and = match;
  if (q.get("kind") === "Hidden") filter.isHiddenGem = true;
  if (q.get("kind") === "Popular")
    filter.$nor = [{ isTrending: { $ne: true }, isFeatured: { $ne: true } }];
  if (q.get("featured")) filter.isFeatured = true;
  if (q.get("budget")) filter.amount = { $gte: 0, $lte: Number(q.get("budget")) || 0 };
  if (q.get("duration"))
    filter.$expr = {
      $and: [
        { $gt: ["$bestTimeToVisit.duration", ""] },
        {
          $lte: [
            {
              $convert: {
                input: "$bestTimeToVisit.duration",
                to: "double",
                onError: 1e12,
                onNull: 1e12,
              },
            },
            Number(q.get("duration")) || 0,
          ],
        },
      ],
    };
  const page = pageNumber(q.get("page")),
    limit = pageNumber(q.get("limit"), 12, 48),
    sort = q.get("sort") || "recent";
  const order = Object.hasOwn(orders, sort) ? orders[sort] : orders.recent;
  const sheet = await unmanagedRows();
  if (sheet.length) {
    const docs = sheet.map((p, i) => ({ ...p, sheetOrder: i }));
    const sortBy =
      !admin && sort === "recent"
        ? { fromSheet: -1, sheetOrder: 1, ...order, _id: -1 }
        : { ...order, _id: -1 };
    const [result] = await Place.collection
      .aggregate(
        [
          { $match: filter },
          { $project: Object.fromEntries(summary.split(" ").map((k) => [k, 1])) },
          {
            $unionWith: {
              pipeline: [
                { $documents: { $literal: docs } },
                { $match: filter },
                { $set: { fromSheet: 1 } },
              ],
            },
          },
          {
            $facet: {
              items: [
                { $sort: sortBy },
                { $skip: (page - 1) * limit },
                { $limit: limit },
                { $unset: ["fromSheet", "sheetOrder"] },
              ],
              counts: [{ $count: "total" }],
            },
          },
        ],
        { collation: { locale: "en", strength: 2 } },
      )
      .toArray();
    return {
      items: JSON.parse(JSON.stringify(result.items)) as Destination[],
      total: Number(result.counts[0]?.total || 0),
      page,
      limit,
    };
  }
  const [items, total] = await Promise.all([
    Place.find(filter)
      .select(summary)
      .sort({ ...order, _id: -1 })
      .collation({ locale: "en", strength: 2 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Place.countDocuments(filter),
  ]);
  return { items: JSON.parse(JSON.stringify(items)) as Destination[], total, page, limit };
}
export async function published(slug: string): Promise<Destination | null> {
  await connectDB();
  if (!/^[a-z0-9-]{1,220}$/.test(slug)) return null;
  const place = await Place.findOne({ ...visible, slug })
    .select("-createdBy -updatedBy -informationSources.notes -__v")
    .lean();
  if (!place && slug.startsWith("sheet-")) return sheetEntry(slug);
  return JSON.parse(JSON.stringify(place));
}
async function sheetEntry(slug: string) {
  const row = (await sheetPlaces()).find((p) => p.slug === slug);
  if (!row || (await RemovedSheetPlace.exists({ _id: slug }))) return null;
  if (
    await Place.exists({ $or: [{ slug }, { name: row.name }] }).collation({
      locale: "en",
      strength: 2,
    })
  )
    return null;
  return structuredClone(row);
}
export async function byId(id: string) {
  await connectDB();
  if (/^sheet-[a-z0-9-]{1,200}$/.test(id)) {
    const saved = await Place.findOne({ slug: id }).lean();
    if (saved) return JSON.parse(JSON.stringify(saved)) as Destination;
    const row = await sheetEntry(id);
    if (!row) throw new Problem("Destination not found", 404);
    return row;
  }
  if (!/^[a-f\d]{24}$/i.test(id)) throw new Problem("Invalid ID");
  const p = await Place.findById(id).lean();
  if (!p) throw new Problem("Destination not found", 404);
  return JSON.parse(JSON.stringify(p)) as Destination;
}
export async function nearby(place: Destination, km: number) {
  if (!place.location?.latitude) return [];
  return Place.aggregate([
    {
      $geoNear: {
        near: { type: "Point", coordinates: [+place.location.longitude, +place.location.latitude] },
        query: { ...visible, slug: { $ne: place.slug } },
        spherical: true,
        distanceField: "metres",
        maxDistance: 1000 * km,
      },
    },
    { $limit: 24 },
    {
      $project: { name: 1, slug: 1, coverImage: 1, categories: 1, shortDescription: 1, metres: 1 },
    },
  ]);
}
export async function related(p: Destination) {
  const { state, district } = p.location || {};
  const tests: object[] = [];
  if (state) tests.push({ $eq: ["$location.state", { $literal: state }] });
  if (district) tests.push({ $eq: ["$location.district", { $literal: district }] });
  if (p.categories.length)
    tests.push({
      $gt: [
        {
          $size: {
            $setIntersection: [{ $ifNull: ["$categories", []] }, { $literal: p.categories }],
          },
        },
        0,
      ],
    });
  if (p.activities?.length)
    tests.push({
      $gt: [
        {
          $size: {
            $setIntersection: [
              { $ifNull: ["$activities.name", []] },
              { $literal: p.activities.map((a) => a.name).filter(Boolean) },
            ],
          },
        },
        0,
      ],
    });
  if (p.budget?.minimum)
    tests.push({
      $and: [
        { $eq: ["$budget.currency", p.budget.currency] },
        { $gte: ["$amount", +p.budget.minimum * 0.75] },
        { $lte: ["$amount", +p.budget.minimum * 1.25] },
      ],
    });
  const close = await nearby(p, 100);
  if (close.length) tests.push({ $in: ["$slug", close.map((x) => x.slug)] });
  if (!tests.length) return [];
  return Place.aggregate<Destination>([
    { $match: { ...visible, slug: { $ne: p.slug } } },
    { $addFields: { score: { $add: tests.map((t) => ({ $cond: [t, 1, 0] })) } } },
    { $match: { score: { $gt: 0 } } },
    { $sort: { score: -1, viewCount: -1 } },
    { $limit: 3 },
    { $project: Object.fromEntries(summary.split(" ").map((k) => [k, 1])) },
  ]);
}
