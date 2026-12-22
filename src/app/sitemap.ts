import type { MetadataRoute } from "next";
import connectDB from "@/lib/mongodb";
import Place from "@/models/Place";
import { visible } from "@/features/places/query";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connectDB();
  const base = process.env.APP_URL || "http://localhost:3000";
  const result: MetadataRoute.Sitemap = [{ url: new URL("/places", base).href }];
  for await (const p of Place.find(visible).select("slug updatedAt").lean().cursor()) {
    result.push({ url: new URL("/places/" + p.slug, base).href, lastModified: p.updatedAt });
  }
  return result;
}
