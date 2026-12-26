import { syncExcel } from "./excel-sync";
import { requireAdmin } from "@/lib/auth/access";
import { randomUUID } from "node:crypto";
import { identity } from "./identity";
import Place, { RemovedSheetPlace } from "@/models/Place";
import { sheetPlaces } from "./sheet-places";
import { byId } from "./query";
import { clean, Problem } from "./validate";
import { cleanup } from "./providers";
import type { Destination } from "./fields";

function check(data: Partial<Destination>) {
  if (!data.name) throw new Problem("Name required");
}
export async function create(raw: unknown) {
  const data = clean(raw);
  check(data);
  const actor = await requireAdmin();
  const fields = {
    ...data,
    ...(await identity(String(data.name))),
    createdBy: actor,
    updatedBy: actor,
  };
  let saved;
  try {
    saved = await Place.create(fields);
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    saved = await Place.create({ ...fields, slug: fields.slug + "-" + randomUUID().slice(0, 8) });
  }
  return { ...saved.toObject(), excelSynced: await syncExcel(saved) };
}
export async function change(id: string, action: string, raw: unknown = {}) {
  const current = await byId(id);
  if (current.deletedAt && !["restore", "purge"].includes(action))
    throw new Problem("Restore this destination first", 409);
  if (!current.deletedAt && ["restore", "purge"].includes(action))
    throw new Problem("Destination is not in trash", 409);
  if (action === "duplicate")
    return create({
      ...current,
      name: current.name.slice(0, 140) + " (copy)",
      status: "draft",
      isFeatured: false,
    });
  const filter = { _id: current._id, updatedAt: current.updatedAt };
  if (action === "purge") {
    const source = current.slug.startsWith("sheet-")
      ? current.slug
      : (await sheetPlaces()).find((row) => row.name.toLowerCase() === current.name.toLowerCase())
          ?.slug;
    if (source)
      await RemovedSheetPlace.updateOne(
        { _id: source },
        { $setOnInsert: { _id: source } },
        { upsert: true },
      );
    const result = await Place.deleteOne({ ...filter, deletedAt: { $ne: null } });
    if (!result.deletedCount) throw new Problem("Reload and try again", 409);
    await Place.updateMany(
      { "nearbyAttractions.slug": current.slug },
      { $unset: { "nearbyAttractions.$[row].slug": "" } },
      { arrayFilters: [{ "row.slug": current.slug }] },
    );
    await cleanup(current).catch(() => console.warn("Place media cleanup pending"));
    return { removed: true, excelSynced: await syncExcel(current, true) };
  }
  const fields =
    action === "delete"
      ? { deletedAt: new Date() }
      : action === "restore"
        ? { deletedAt: null, status: "draft" }
        : action === "publish"
          ? { status: "published" }
          : action === "unpublish"
            ? { status: "unpublished" }
            : clean(raw);
  check({ ...current, ...fields } as Destination);
  if (current._id.startsWith("sheet-")) {
    const actor = await requireAdmin();
    const entry = {
      ...clean(current),
      ...fields,
      slug: current.slug,
      placeId: current.placeId,
      createdBy: actor,
      updatedBy: actor,
    };
    const saved = await Place.create(entry);
    return { ...saved.toObject(), excelSynced: null };
  }
  const updated = await Place.findOneAndUpdate(
    filter,
    { $set: { ...fields, updatedBy: await requireAdmin() } },
    { returnDocument: "after", runValidators: true },
  );
  if (!updated) throw new Problem("Destination changed. Reload and retry.", 409);
  return { ...updated.toObject(), excelSynced: await syncExcel(updated) };
}
