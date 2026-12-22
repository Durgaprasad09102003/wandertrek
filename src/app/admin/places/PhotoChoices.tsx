import { useState } from "react";
import type { Row } from "@/features/places/fields";
import type { PhotoChoice } from "@/features/places/photo-search";
import Photo from "@/features/places/Photo";
export default function PhotoChoices({
  photos,
  cover,
  gallery,
  select,
  busy,
}: {
  photos: PhotoChoice[];
  cover?: Row;
  gallery: Row[];
  select: (option: PhotoChoice, add: boolean) => void;
  busy: boolean;
}) {
  const [filter, setFilter] = useState("All");
  const sources = ["All", ...new Set(photos.map((p) => p.photo.source))];
  if (!photos.length) return <p>No matching photos. Try a different name or upload a cover below.</p>;
  return (
    <>
      <div role="group" aria-label="Filter photos" className="flex flex-wrap gap-2">
        {sources.map((s) => (
          <button key={s} className="pill" aria-pressed={s === filter} onClick={() => setFilter(s)}>
            {s}
          </button>
        ))}
      </div>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {photos
          .filter(({ photo }) => filter === "All" || filter === photo.source)
          .map((option) => {
            const { photo, source, licenseUrl, license } = option;
            const used = gallery.some((g) => g.url === photo.url);
            const selected = cover?.url === photo.url;
            return (
              <div key={source.url} className="grid min-w-0 content-start gap-2">
                <div className="relative aspect-video overflow-hidden rounded-xl">
                  <Photo photo={photo} alt={photo.title} />
                </div>
                <div className="flex flex-wrap gap-2 text-sm">
                  <a className="underline" href={source.url} target="_blank" rel="noreferrer">
                    Photo details
                  </a>
                  {licenseUrl && (
                    <a className="underline" href={licenseUrl} target="_blank" rel="noreferrer">
                      {license}
                    </a>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    className="pill"
                    disabled={busy || selected}
                    aria-label={"Use cover " + photo.title}
                    onClick={() => select(option, false)}
                  >
                    {selected ? "Current cover" : "Set as cover"}
                  </button>
                  <button
                    className="pill"
                    disabled={busy || used}
                    aria-label={"Add to gallery " + photo.title}
                    onClick={() => select(option, true)}
                  >
                    {used ? "In gallery" : "Add to gallery"}
                  </button>
                </div>
              </div>
            );
          })}
      </div>
    </>
  );
}
