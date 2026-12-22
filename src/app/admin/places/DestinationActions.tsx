import Link from "next/link";
import type { Destination } from "@/features/places/fields";
export default function DestinationActions({
  place: p,
  busy,
  perform,
}: {
  place: Destination;
  busy: boolean;
  perform: (path: string, method: string, body?: unknown) => Promise<void>;
}) {
  const path = "/" + p._id,
    edit = "/admin/places" + path + "/edit";
  return (
    <fieldset disabled={busy} className="destination-actions min-w-0 font-semibold">
      {p.deletedAt ? (
        <button onClick={() => perform(path + "/restore", "PATCH")}>Restore draft</button>
      ) : (
        <>
          {p.status === "published" && <Link href={"/places/" + p.slug}>View</Link>}
          <Link href={edit}>Edit</Link>
          <Link href={edit + "?preview=1"}>Preview</Link>
          <button onClick={() => perform(path + "/duplicate", "POST")}>Duplicate</button>
          <button
            className="accent"
            onClick={() =>
              p.status !== "published"
                ? perform(path + "/publish", "PATCH")
                : confirm("Unpublish " + p.name + "?") && perform(path + "/unpublish", "PATCH")
            }
          >
            {p.status === "published" ? "Unpublish" : "Publish"}
          </button>
          <button onClick={() => perform(path, "PATCH", { isFeatured: !p.isFeatured })}>
            {p.isFeatured ? "Unfeature" : "Feature"}
          </button>
        </>
      )}
      <button
        className="text-rose-500"
        onClick={() =>
          confirm(
            (p.deletedAt ? "Permanently delete " : "Move to trash: ") +
              p.name +
              "? It will no longer be publicly available." +
              (p.deletedAt ? " This cannot be undone." : ""),
          ) && perform(path + (p.deletedAt ? "?permanent=true" : ""), "DELETE")
        }
      >
        {p.deletedAt ? "Delete permanently" : "Delete"}
      </button>
    </fieldset>
  );
}
