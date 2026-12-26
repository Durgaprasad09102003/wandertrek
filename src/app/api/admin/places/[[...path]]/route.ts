import { exportPlaces } from "@/features/places/export-places";
import { suggestions, trackSelection } from "@/features/places/photo-search";
import { findLocations } from "@/features/places/open-meteo";
import { handle, body } from "@/features/places/http";
import { byId, search, categoryList } from "@/features/places/query";
import { change, create } from "@/features/places/manage";
import { upload, photoSearch, googlePhoto } from "@/features/places/providers";
import { object, Problem } from "@/features/places/validate";
import { Category } from "@/models/Place";
import { categories } from "@/features/places/fields";

type Context = { params: Promise<{ path?: string[] }> };
async function route(req: Request, ctx: Context) {
  const path = (await ctx.params).path || [],
    [id, action] = path;
  const method = req.method,
    q = new URL(req.url).searchParams;
  return handle(
    req,
    true,
    async () => {
      if (path.length > 2) throw new Problem("Unknown endpoint", 404);
      if (method === "GET") {
        if (!id) return search(q, true);
        if (id === "export" && !action) return exportPlaces();
        if (id === "suggestions" && !action) return suggestions(q.get("q") || "");
        if (id === "locations" && !action) return findLocations(q.get("q") || "");
        if (id === "categories") return categoryList();
        if (id === "photos") {
          const query = q.get("q")?.trim();
          if (!query || query.length > 120) throw new Problem("Enter a search term");
          const refs = await photoSearch(query);
          return (
            await Promise.all(
              refs.slice(0, 6).map((r: Record<string, string>) => googlePhoto(r).catch(() => null)),
            )
          ).filter(Boolean);
        }
        if (!action) return byId(id);
      }
      if (id === "categories" && ["POST", "DELETE"].includes(method)) {
        const { name } = object(await body(req));
        if (
          typeof name !== "string" ||
          !name.trim() ||
          name.length > 80 ||
          categories.includes(name.trim())
        )
          throw new Problem("Choose a custom category");
        if (method === "POST") await Category.create({ name: name.trim() });
        else await Category.deleteOne({ name: name.trim() });
        return categoryList();
      }
      if (method === "POST") {
        if (!id) return create(await body(req));
        if (id === "unsplash-selection" && !action)
          return trackSelection(object(await body(req)).download);
        if (action === "duplicate") return change(id, "duplicate");
        if (id === "upload" || action === "images") {
          const place = action ? await byId(id) : null;
          const photo = await upload((await req.formData()).get("file"));
          return place ? change(id, "edit", { gallery: [...place.gallery, photo] }) : photo;
        }
        if (action === "videos") {
          const p = await byId(id);
          return change(id, "edit", { youtubeVideos: [...p.youtubeVideos, object(await body(req))] });
        }
      }
      if (id && method === "PATCH") {
        if (!action) return change(id, "edit", await body(req));
        if (["publish", "unpublish", "restore"].includes(action)) return change(id, action);
      }
      if (id && !action && method === "DELETE")
        return change(id, q.get("permanent") === "true" ? "purge" : "delete");
      throw new Problem("Unknown endpoint", 404);
    },
    method === "POST" && !id ? 201 : 200,
  );
}
export { route as GET, route as POST, route as PATCH, route as DELETE };
