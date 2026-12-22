"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  choices,
  flat,
  groups,
  steps,
  rows,
  videoId,
  type Destination,
  type Group,
  type Row,
} from "@/features/places/fields";
import { clean, validateField } from "@/features/places/validate";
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
  function render(g: Group) {
    const root = flat.includes(g.key),
      existing = rows(data, g.key);
    const items: Row[] = root
      ? [data as Row]
      : g.fixed
        ? g.fixed.map((name) => existing.find((x) => x.name === name) || { name })
        : g.repeat
          ? existing
          : [existing[0] || {}];
    const replace = (list: Row[]) => update({ [g.key]: list });
    return (
      <section key={g.key} className="panel grid gap-4">
        <h2>{g.label}</h2>
        {g.key === "story" && (
          <p className="muted">Start lines with # for headings or - for lists. Wrap bold text in **.</p>
        )}
        {items.map((row, i) => {
          function patch(change: Form) {
            if (root) return update(change);
            const next = { ...row, ...change } as Row;
            if (g.repeat) replace(items.map((x, j) => (i === j ? next : x)));
            else update({ [g.key]: next });
          }
          function move(n: number) {
            const list = [...items];
            list.splice(i, 1);
            list.splice(i + n, 0, row);
            replace(list);
          }
          const media = ["coverImage", "gallery"].includes(g.key);
          const id = g.key === "youtubeVideos" && videoId(row.url);
          return (
            <div key={i} className={g.repeat ? "border-t rule pt-4" : ""}>
              {g.fixed && <h3 className="mb-2">{row.name}</h3>}
              {media && <ImageField name={String(data.name || "")} row={row} update={patch} />}
              <div className="grid gap-4 sm:grid-cols-2">
                {g.fields.map((f) => {
                  if (
                    (g.fixed && f.key === "name") ||
                    (media && ["url", "placeRef", "photoIndex"].includes(f.key))
                  )
                    return null;
                  const value = row[f.key] ?? "";
                  const error = validateField(f, String(value));
                  const props = {
                    value,
                    onChange: (
                      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
                    ) => patch({ [f.key]: e.target.value }),
                  };
                  return (
                    <label key={f.key} className={f.type === "long" ? "sm:col-span-2" : ""}>
                      {f.type === "flag" ? (
                        <input
                          type="checkbox"
                          className="mr-2"
                          checked={!!value}
                          onChange={(e) => patch({ [f.key]: e.target.checked })}
                        />
                      ) : null}
                      {f.label}
                      {root && f.key === "name" ? " *" : ""}
                      {f.type === "list" ? " (comma separated)" : ""}
                      {f.type === "flag" ? null : choices[f.type] ? (
                        <select {...props}>
                          <option value="">Not specified</option>
                          {choices[f.type].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      ) : f.type === "long" ? (
                        <textarea rows={4} {...props} />
                      ) : (
                        <input
                          {...props}
                          type={f.type === "date" ? "date" : f.type === "number" ? "number" : "text"}
                        />
                      )}
                      {error && <span className="error block">{error}</span>}
                    </label>
                  );
                })}
              </div>
              {id && (
                <iframe
                  className="mt-3 aspect-video w-full max-w-sm"
                  title="Video preview"
                  src={"https://www.youtube-nocookie.com/embed/" + id}
                  loading="lazy"
                />
              )}
              {g.repeat && !g.fixed && (
                <div className="mt-3 flex gap-3">
                  <button className="pill" disabled={!i} onClick={() => move(-1)}>
                    Up
                  </button>
                  <button className="pill" disabled={i === items.length - 1} onClick={() => move(1)}>
                    Down
                  </button>
                  <button className="pill" onClick={() => replace(items.filter((_, j) => j !== i))}>
                    Remove
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {g.repeat && !g.fixed && (
          <button className="pill justify-self-start" onClick={() => replace([...items, {}])}>
            + Add entry
          </button>
        )}
      </section>
    );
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
    <main className="wrap pb-20">
      <div className="my-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{initial ? "Edit " + initial.name : "New destination"}</h1>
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
      <div className="sticky bottom-0 z-40 mt-5 border-t rule bg-[var(--paper)] p-3">
        {notice && (
          <p
            role="status"
            className={notice.startsWith("Saved") || notice === "Destination saved" ? "accent" : "error"}
          >
            {notice}
          </p>
        )}
        <fieldset disabled={saving} className="flex flex-wrap items-center gap-2">
          {step > 0 && (
            <>
              <button className="pill" disabled={step === 1} onClick={() => jump(step - 1)}>
                Previous
              </button>
              <button className="pill mr-auto" disabled={step === 20} onClick={() => jump(step + 1)}>
                Next
              </button>
            </>
          )}
          <button className="pill" onClick={() => jump(20)}>
            Preview
          </button>
          {initial && (
            <button className="pill" onClick={() => save(initial.status)}>
              Save changes
            </button>
          )}
          <button
            className="pill"
            onClick={() => {
              if (initial?.status !== "published" || confirm("Remove this guide from public view?"))
                save("draft");
            }}
          >
            Save as draft
          </button>
          <button className="pill primary" onClick={() => save("published")}>
            Publish
          </button>
        </fieldset>
      </div>
    </main>
  );
}
