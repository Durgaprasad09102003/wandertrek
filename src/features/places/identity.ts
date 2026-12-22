import Place, { Counter } from "@/models/Place";
export function slugBase(name: string) {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 120)
    .replace(/^-|-$/g, "");
  return !slug || ["search", "categories"].includes(slug) ? "destination" : slug;
}
export async function identity(name: string) {
  const counter = await Counter.findOneAndUpdate(
    { _id: "place" },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: "after" },
  );
  const placeId = "PLC" + String(counter.value).padStart(6, "0");
  const base = slugBase(name);
  const slug = (await Place.exists({ slug: base })) ? base + "-" + placeId.toLowerCase() : base;
  return { slug, placeId };
}
