"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  groups,
  steps,
  rows,
  videoId,
  type Destination,
  type Group,
  type Row,
} from "@/features/places/fields";
import DestinationFields from "./DestinationFields";
import { clean } from "@/features/places/validate";
import Photo from "@/features/places/Photo";
import Guide from "@/features/places/Guide";
import Suggestions from "./Suggestions";
import LocationPicker from "./LocationPicker";
import ImageField from "./ImageField";
import { api } from "./client";

type Form = Record<string, unknown>;
export default function Editor({
  initial,
  categories,
  preview,
}: {
  initial?: Destination;
  categories: string[];
  preview?: boolean;
}) {
  const router = useRouter();
  const savedNotice = useSearchParams().get("saved");
  const [data, set] = useState<Form>({
    autoVideos: !initial,
    ...initial,
    tags: initial?.tags?.join(", ") || "",
    categories: initial?.categories || [],
  });
  const [step, go] = useState(preview ? 20 : 0),
    [dirty, mark] = useState(false),
    [notice, notify] = useState(savedNotice ? "Destination saved" : ""),
    [saving, wait] = useState(false);
  const selected = data.categories as string[];
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    function leave(e: MouseEvent) {
      if ((e.target as HTMLElement).closest("a") && !confirm("Discard unsaved changes?"))
        e.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", leave, true);
    };
  }, [dirty]);
  function update(patch: Form) {
    set((prev) => ({ ...prev, ...patch }));
    mark(true);
    notify("");
  }
  function jump(n: number) {
    go(n);
    notify("");
    window.scrollTo({ top: 0 });
  }
  function payload() {
    return clean({
      ...data,
      tags: String(data.tags)
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    });
  }
  async function save(status: string) {
    wait(true);
    try {
      const body = payload();
      if (!body.name) {
        jump(step === 0 ? 0 : 1);
        throw Error("Name is required");
      }
      if (status === "published" && !body.shortDescription && !body.description) {
        jump(step === 0 ? 0 : 1);
        throw Error("A description is required to publish");
      }
      const saved = await api(initial ? "/" + initial._id : "", initial ? "PATCH" : "POST", {
        ...body,
        status,
      });
      mark(false);
      notify("Saved · " + saved.status);
      if (!initial) router.replace("/admin/places/" + saved._id + "/edit?saved=1");
      router.refresh();
    } catch (e) {
      notify((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function render(group: Group) {
    return <DestinationFields key={group.key} group={group} data={data} update={update} />;
  }
  function simple(key: string, keys: string[]) {
    const group = groups.find((g) => g.key === key)!;
    return render({ ...group, fields: group.fields.filter((f) => keys.includes(f.key)) });
  }
  const location = rows(data, "location")[0] || {};

  const cover = rows(data, "coverImage")[0];
  const gallery = rows(data, "gallery");
  function applySuggestion(fields: Form, sources: Row[]) {
    const existing = rows(data, "informationSources");
    update({
      ...fields,
      informationSources: [
        ...existing,
        ...sources.filter((s) => !existing.some((x) => x.url === s.url)),
      ],
    });
  }
  function review() {
    try {
      const p = {
        ...payload(),
        name: data.name || "Untitled destination",
        categories: selected,
      } as Destination;
      const clips = (p.youtubeVideos || [])
        .filter((x) => x.exclude !== "Yes" && x.url)
        .map((v) => ({ id: videoId(v.url), title: v.title || "YouTube" }));
      return (
        <Guide
          p={p}
          preview
          near={p.nearbyAttractions}
          clips={{ items: clips, next: "", unavailable: false }}
        />
      );
    } catch (e) {
      return <p className="error">{(e as Error).message}</p>;
    }
  }
  return (
    <main className="wrap destination-editor pb-8">
      <div className="my-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {initial ? "Edit " + initial.name : "New destination"}
        </h1>
        <button
          className="pill"
          onClick={() => {
            if (!dirty || confirm("Discard changes?")) router.push("/admin/places");
          }}
        >
          Cancel
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <button className="pill" aria-pressed={step === 0} onClick={() => jump(0)}>
          Quick entry
        </button>
        <button className="pill" aria-pressed={step > 0 && step < 20} onClick={() => jump(1)}>
          Advanced
        </button>
      </div>
      {step > 0 && (
        <>
          <div className="mb-5 flex items-center gap-3">
            <strong className="shrink-0">{step} / 20</strong>
            <select aria-label="Form step" value={step} onChange={(e) => jump(Number(e.target.value))}>
              {steps.map((s, i) => (
                <option key={s} value={i + 1}>
                  {i + 1}. {s}
                </option>
              ))}
            </select>
          </div>
          <progress className="mb-5 w-full accent-emerald-600" max="20" value={step} />
        </>
      )}
      <fieldset className="grid min-w-0 gap-5" disabled={saving}>
        {step === 0 && (
          <>
            <p className="muted">
              Save a draft with just a name. Add a short description to publish. All other details are
              optional.
            </p>

            {simple("basic", ["name", "shortDescription"])}
            <section className="panel grid gap-3">
              <h2>Content suggestions</h2>
              <Suggestions
                key={String(data.name || "")}
                name={String(data.name || "")}
                description={String(data.shortDescription || "")}
                cover={cover}
                gallery={gallery}
                lock={wait}
                apply={applySuggestion}
              />

              {cover?.url ? (
                <figure>
                  <figcaption className="mb-2 font-semibold">Cover image</figcaption>
                  <div className="relative aspect-video w-full max-w-xl overflow-hidden rounded-xl">
                    <Photo photo={cover} alt={String(data.name || "Destination cover")} eager />
                  </div>
                </figure>
              ) : (
                !cover?.placeRef && (
                  <p className="muted">
                    No cover selected. Find photos above and choose Set as cover, or upload an image
                    below.
                  </p>
                )
              )}
              {gallery.some((p) => p.url) && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {gallery.map(
                    (photo, i) =>
                      photo.url && (
                        <div key={i} className="relative aspect-video overflow-hidden rounded-xl">
                          <Photo photo={photo} alt={"Gallery photo " + (i + 1)} />
                        </div>
                      ),
                  )}
                </div>
              )}
              <details>
                <summary className="cursor-pointer font-semibold">
                  Google photos, upload or image URL
                </summary>
                <ImageField
                  key={String(data.name || "")}
                  name={String(data.name || "")}
                  row={cover || {}}
                  update={(patch) => update({ coverImage: { ...cover, ...patch } })}
                />
              </details>
            </section>
            <section className="panel grid gap-3">
              <LocationPicker
                key={String(data.name ?? "")}
                name={String(data.name ?? "")}
                select={(match) => update({ location: { ...location, ...match } })}
              />
              {location.latitude && location.longitude && (
                <p>
                  Weather coordinates: {location.latitude}, {location.longitude}{" "}
                  <button className="pill" onClick={() => jump(2)}>
                    Adjust coordinates
                  </button>
                </p>
              )}
              {simple("location", ["city", "state", "country"])}
              <label>
                <input
                  type="checkbox"
                  checked={!!data.autoVideos}
                  onChange={(e) => update({ autoVideos: e.target.checked })}
                />{" "}
                Find YouTube travel videos automatically
              </label>
              <p className="muted">
                Uses the destination name and region when a YouTube API key is configured. Customize the
                search in Advanced, step 18.
              </p>
            </section>
          </>
        )}
        {(step === 0 || step === 2) && (
          <section className="panel">
            <h2>Categories</h2>
            <p className="muted mb-3">The first selection is the primary category.</p>
            <div className="flex flex-wrap gap-2">
              {[...new Set([...categories, ...selected])].map((c) => (
                <button
                  key={c}
                  className="pill"
                  aria-pressed={selected.includes(c)}
                  onClick={() =>
                    update({
                      categories: selected.includes(c)
                        ? selected.filter((v) => v !== c)
                        : [...selected, c],
                    })
                  }
                >
                  {c}
                </button>
              ))}
            </div>
          </section>
        )}
        {groups.filter((g) => g.step === step).map(render)}
        {step === 20 && review()}
      </fieldset>
      <div className="editor-toolbar">
        {notice && (
          <p
            role="status"
            className={notice.startsWith("Saved") || notice === "Destination saved" ? "accent" : "error"}
          >
            {notice}
          </p>
        )}
        <fieldset disabled={saving} className="editor-buttons">
          {step > 0 && (
            <>
              <button className="pill" disabled={step === 1} onClick={() => jump(step - 1)}>
                Previous
              </button>
              <button
                className="pill mr-auto"
                hidden={step === 20}
                disabled={step === 20}
                onClick={() => jump(step + 1)}
              >
                Next
              </button>
            </>
          )}
          <button className="pill" onClick={() => jump(step === 20 ? 0 : 20)}>
            {step === 20 ? "Back to form" : "Preview"}
          </button>
          {initial && (
            <button
              className={initial.status === "published" ? "pill primary" : "pill"}
              onClick={() => save(initial.status)}
            >
              Save changes
            </button>
          )}
          {initial?.status !== "draft" && (
            <button
              className="pill"
              onClick={() => {
                if (initial?.status !== "published" || confirm("Remove this guide from public view?"))
                  save("draft");
              }}
            >
              {initial?.status === "published" ? "Move to draft" : "Save as draft"}
            </button>
          )}
          {initial?.status !== "published" && (
            <button className="pill primary" onClick={() => save("published")}>
              Publish
            </button>
          )}
        </fieldset>
      </div>
    </main>
  );
}
