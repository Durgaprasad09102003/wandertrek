import PhotoChoices from "./PhotoChoices";
import { useState } from "react";
import type { suggestions, PhotoChoice } from "@/features/places/photo-search";
import type { Row } from "@/features/places/fields";

import { api } from "./client";
type Results = Awaited<ReturnType<typeof suggestions>>;
export default function Suggestions({
  name,
  description,
  cover,
  gallery,
  lock,
  apply,
}: {
  name: string;
  description: string;
  cover?: Row;
  gallery: Row[];
  lock: (busy: boolean) => void;
  apply: (fields: Record<string, unknown>, sources: Row[]) => void;
}) {
  const [results, setResults] = useState<Results>();
  const [busy, setBusy] = useState(false);
  const [message, say] = useState("");

  async function select(option: PhotoChoice, add: boolean) {
    const { photo, source, license, licenseUrl, download } = option;
    if (!add && (cover?.url || cover?.placeRef) && !confirm("Replace the current cover?")) return;
    if (add && gallery.length >= 150) {
      say("Gallery is full.");
      return;
    }
    try {
      if (photo.source === "Unsplash") {
        lock(true);
        say("Confirming Unsplash selection...");
        await api("/unsplash-selection", "POST", { download });
      }
      const sources = [source];
      if (license && licenseUrl)
        sources.push({ name: license, url: licenseUrl, category: "Photo license" });
      apply(add ? { gallery: [...gallery, photo] } : { coverImage: photo }, sources);
      say(add ? "Added to gallery." : "Cover applied.");
    } catch (error) {
      say((error as Error).message);
    } finally {
      lock(false);
    }
  }
  async function find() {
    setBusy(true);
    say("");
    setResults(undefined);
    try {
      const found: Results = await api("/suggestions?q=" + encodeURIComponent(name.trim()));
      setResults(found);
      if (!found.articles.length && !found.photos?.length)
        say("No matches. Try a more specific name or add details manually.");
    } catch (e) {
      say((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-3 min-w-0">
      <button
        className="pill justify-self-start"
        disabled={busy || name.trim().length < 2}
        onClick={find}
      >
        {busy ? "Finding suggestions…" : "Find description & photos"}
      </button>
      <p className="muted text-sm" role="status">
        {message ||
          "Review the suggested text and photos before applying. Credits are added to Sources."}
      </p>
      {results?.articles.map(({ source, text }) => (
        <div key={source.url} className="grid gap-2 border-t rule pt-3">
          <a href={source.url} target="_blank" rel="noreferrer" className="underline">
            {source.name}
          </a>
          <p>{text}</p>
          <button
            className="pill justify-self-start"
            disabled={description === text}
            onClick={() => {
              if (description.trim() && !confirm("Replace the current short description?")) return;
              apply({ shortDescription: text }, [
                source,
                {
                  name: "CC BY-SA 4.0",
                  url: "https://creativecommons.org/licenses/by-sa/4.0/",
                  category: "Wikipedia text license",
                },
              ]);
              say("Description applied. Review the text before publishing.");
            }}
          >
            {description === text ? "Applied" : "Use description"}
          </button>
        </div>
      ))}
      {results?.notices?.map((text) => (
        <p key={text} className="muted text-sm">
          {text}
        </p>
      ))}
      {results && (
        <PhotoChoices
          photos={results.photos}
          cover={cover}
          gallery={gallery}
          select={select}
          busy={busy}
        />
      )}
      {gallery.length > 0 && (
        <p className="muted text-sm">Gallery ({gallery.length}) · Manage photos in Advanced, step 17.</p>
      )}
    </div>
  );
}
