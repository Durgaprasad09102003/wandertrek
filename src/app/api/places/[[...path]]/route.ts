import { liveCover, liveGuide } from "@/features/places/live-guide";
import { handle } from "@/features/places/http";
import { categoryList, nearby, published, related, search, visible } from "@/features/places/query";
import { weather, videos, googlePhoto } from "@/features/places/providers";
import { rows } from "@/features/places/fields";
import { Problem } from "@/features/places/validate";
import Place from "@/models/Place";
type Context = { params: Promise<{ path?: string[] }> };
export async function GET(req: Request, ctx: Context) {
  return handle(req, false, async () => {
    const path = (await ctx.params).path || [],
      [slug, action] = path,
      q = new URL(req.url).searchParams;
    if (!slug || (slug === "search" && !action)) return search(q);
    if (slug === "categories" && !action) return categoryList();
    const p = await published(slug);
    if (!p || path.length > 2) throw new Problem("Destination not found", 404);
    if (!action) return p;
    if (action === "cover") return liveCover(p);
    if (action === "summary") {
      const guide = p.shortDescription || p.description ? p : await liveGuide(p, false);
      return {
        text: (guide.shortDescription || guide.description || "").slice(0, 500),
        location: guide.location,
        source: guide !== p && guide.shortDescription ? rows(guide, "informationSources").at(-1)?.url : undefined,
      };
    }
    if (action === "related") return related(p);
    if (action === "nearby") return nearby(p, Math.max(1, Math.min(100, Number(q.get("km")) || 25)));
    if (action === "weather") return weather(p).catch(() => null);
    if (action === "videos") {
      const token = q.get("pageToken") || "";
      if (!/^[\w=-]{0,150}$/.test(token)) throw new Problem("Invalid page");
      return videos(p, token);
    }
    if (action === "photo") {
      const index = Number(q.get("index"));
      const row = index === -1 ? p.coverImage : p.gallery[index];
      if (!row) throw new Problem("Photo not found", 404);
      return googlePhoto(row);
    }
    throw new Problem("Unknown endpoint", 404);
  });
}
export async function POST(req: Request, ctx: Context) {
  return handle(req, false, async () => {
    const path = (await ctx.params).path || [];
    if (path.length !== 2 || path[1] !== "view") throw new Problem("Unknown endpoint", 404);
    const result = await Place.updateOne(
      { ...visible, slug: path[0] },
      { $inc: { viewCount: 1 } },
      { timestamps: false },
    );
    if (!result.matchedCount) throw new Problem("Destination not found", 404);
    return { ok: true };
  });
}
