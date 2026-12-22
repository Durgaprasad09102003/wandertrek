"use client";
import { useState } from "react";
import type { Row } from "@/features/places/fields";
import Photo from "@/features/places/Photo";
import { api } from "./client";
export default function ImageField({
  row,
  update,
  name = "",
}: {
  name?: string;
  row: Row;
  update: (patch: Row) => void;
}) {
  const [query, setQuery] = useState(name),
    [photos, set] = useState<Row[]>([]),
    [message, notify] = useState("");
  async function upload(file: File) {
    const data = new FormData();
    data.set("file", file);
    notify("Uploading…");
    try {
      update({
        ...(await api("/upload", "POST", data)),
        placeRef: "",
        photoIndex: "",
        source: "",
        attribution: "",
        creditUrl: "",
      });
      notify("Uploaded");
    } catch (e) {
      notify((e as Error).message);
    }
  }
  async function find() {
    if (!query.trim()) return;
    notify("Searching…");
    try {
      const results = await api("/photos?q=" + encodeURIComponent(query));
      set(results);
      notify(results.length ? "Google Maps · Pick a photo position" : "No photos found");
    } catch (e) {
      notify((e as Error).message);
    }
  }
  return (
    <div className="mb-5 grid gap-3">
      <label>
        Licensed image URL
        <input
          type="url"
          value={row.url || ""}
          onChange={(e) =>
            update({
              url: e.target.value,
              placeRef: "",
              photoIndex: "",
              source: "",
              attribution: "",
              creditUrl: "",
              title: "",
            })
          }
        />
      </label>
      <label>
        Upload to Cloudinary · up to 5 MB
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
          }}
        />
      </label>
      {row.url && (
        <div className="relative aspect-video max-w-72">
          <Photo photo={row} alt="Preview" />
        </div>
      )}
      {row.placeRef && (
        <p>
          Google Maps · {row.title} · position {Number(row.photoIndex) + 1}. Photos can change.
        </p>
      )}
      <p className="muted text-sm">
        Optional Google Places search requires a configured key. Usage charges may apply.
      </p>
      <div className="flex gap-3">
        <input
          aria-label="Google Places search"
          placeholder="Find Google Places photos"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="pill" disabled={!query.trim()} onClick={find}>
          Search
        </button>
      </div>
      <p role="status">{message}</p>
      <div className="tiles">
        {photos.map((photo, i) => (
          <button
            key={i}
            className="relative aspect-video"
            onClick={() => {
              update({
                url: "",
                placeRef: photo.placeRef,
                photoIndex: photo.photoIndex,
                title: photo.title,
                kind: "External",
                source: "",
                attribution: "",
                creditUrl: "",
              });
              set([]);
              notify("");
            }}
          >
            <Photo photo={photo} alt={photo.title} />
          </button>
        ))}
      </div>
    </div>
  );
}
