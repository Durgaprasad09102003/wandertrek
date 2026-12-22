"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useResults, Pagination, type Results } from "@/features/places/Browse";
import { categories as builtins, sorts } from "@/features/places/fields";
import Photo from "@/features/places/Photo";
import { api } from "./client";
export default function Management({ initial, categories }: { initial: Results; categories: string[] }) {
  const router = useRouter();
  const { data, change, status, params, setParams } = useResults(initial, "/api/admin/places");
  const [notice, set] = useState(""),
    [busy, wait] = useState(false),
    [category, input] = useState("");
  async function perform(path: string, method: string, body?: unknown) {
    wait(true);
    try {
      await api(path, method, body);
      set("Changes saved");
      input("");
      setParams((old) => ({ ...old, page: "1", refresh: String(Date.now()) }));
      router.refresh();
    } catch (e) {
      set((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <details className="mb-6">
        <summary className="accent">Manage custom categories</summary>
        <div className="my-3 flex max-w-lg gap-3">
          <input aria-label="New category" value={category} onChange={(e) => input(e.target.value)} />
          <button
            className="pill"
            disabled={busy || !category.trim()}
            onClick={() => perform("/categories", "POST", { name: category })}
          >
            Add
          </button>
        </div>
        {categories
          .filter((c) => !builtins.includes(c))
          .map((name) => (
            <button
              key={name}
              className="pill"
              onClick={() =>
                confirm("Remove " + name + " from choices? Existing tags are retained.") &&
                perform("/categories", "DELETE", { name })
              }
            >
              {name} ×
            </button>
          ))}
      </details>
      <div className="tiles">
        <input
          aria-label="Search"
          placeholder="Search by name or ID"
          value={params.q || ""}
          onChange={(e) => change("q", e.target.value)}
        />
        <select
          aria-label="Status"
          value={params.status || ""}
          onChange={(e) => change("status", e.target.value)}
        >
          <option value="">Active records</option>
          {["published", "unpublished", "draft", "trash"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select aria-label="Category" onChange={(e) => change("category", e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select aria-label="Sort" onChange={(e) => change("sort", e.target.value)}>
          {Object.entries(sorts).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
        <Link className="pill primary" href="/admin/places/create">
          + Add destination
        </Link>
      </div>
      <p role="status" className="my-4">
        {status || notice || (!data.total ? "No destinations here." : "")}
      </p>
      <div className="panel overflow-auto !p-0">
        <table className="w-full text-sm">
          <thead>
            <tr>
              {[
                "Destination",
                "State / country",
                "Categories",
                "Status",
                "Created / updated",
                "Actions",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((p) => {
              if (!p.placeId)
                return (
                  <tr key={p._id}>
                    <td>{p.name}</td>
                    <td colSpan={5}>
                      Legacy entry ? Run the migration described in PLACES.md before editing.
                    </td>
                  </tr>
                );
              const path = "/" + p._id,
                edit = "/admin/places" + path + "/edit";
              return (
                <tr key={p._id}>
                  <td className="min-w-44">
                    <div className="relative mb-2 h-16 w-24 overflow-hidden rounded-xl">
                      <Photo photo={p.coverImage} alt={p.name} />
                    </div>
                    <strong>{p.name}</strong>
                    <br />
                    {p.placeId}
                  </td>
                  <td>{[p.location?.state, p.location?.country].filter(Boolean).join(", ")}</td>
                  <td>{p.categories?.join(", ")}</td>
                  <td>
                    {p.deletedAt ? "Trash" : p.status}
                    {p.isFeatured ? " ★" : ""}
                  </td>
                  <td className="whitespace-nowrap">
                    {p.createdAt?.slice(0, 10)}
                    <br />
                    {p.updatedAt?.slice(0, 10)}
                  </td>
                  <td>
                    <fieldset disabled={busy} className="flex min-w-56 flex-wrap gap-3 font-semibold">
                      {p.deletedAt ? (
                        <button onClick={() => perform(path + "/restore", "PATCH")}>
                          Restore draft
                        </button>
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
                                : confirm("Unpublish " + p.name + "?") &&
                                  perform(path + "/unpublish", "PATCH")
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination data={data} onPage={(p) => change("page", String(p))} />
    </>
  );
}
