import { requireAdmin } from "@/lib/auth/access";
import { categoryList, search } from "@/features/places/query";
import Place from "@/models/Place";
import Management from "./Management";
export default async function Dashboard() {
  await requireAdmin();
  const [initial, categories] = await Promise.all([search(new URLSearchParams(), true), categoryList()]);
  const [published, draft, unpublished, featured, trash, top] = await Promise.all([
    Place.countDocuments({ status: "published", deletedAt: null }),
    Place.countDocuments({ status: "draft", deletedAt: null }),
    Place.countDocuments({ status: "unpublished", deletedAt: null }),
    Place.countDocuments({ isFeatured: true, deletedAt: null }),
    Place.countDocuments({ deletedAt: { $ne: null } }),
    Place.find({ deletedAt: null }).sort({ viewCount: -1 }).limit(3).select("name viewCount").lean(),
  ]);
  return (
    <main className="wrap pb-20">
      <h1 className="my-5 text-4xl font-bold">Destinations</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {Object.entries({
          Total: initial.total,
          Published: published,
          Drafts: draft,
          Unpublished: unpublished,
          Featured: featured,
          Categories: categories.length,
          Trash: trash,
        }).map(([label, n]) => (
          <div className="panel !p-4" key={label}>
            <p className="muted">{label}</p>
            <strong className="text-2xl">{n}</strong>
          </div>
        ))}
      </div>
      <div className="my-6 grid gap-3 md:grid-cols-2">
        <p>
          <strong>Recent · </strong>
          {initial.items
            .slice(0, 3)
            .map((p) => p.name)
            .join(", ") || "—"}
        </p>
        <p>
          <strong>Most viewed · </strong>
          {top.map((p) => p.name + " (" + p.viewCount + ")").join(", ") || "—"}
        </p>
      </div>
      <Management initial={initial} categories={categories} />
    </main>
  );
}
