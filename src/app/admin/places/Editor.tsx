"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { groups, steps, videoId, type Destination, type Group } from "@/features/places/fields";
import DestinationFields from "./DestinationFields";
import { clean } from "@/features/places/validate";
import Guide from "@/features/places/Guide";
import { api } from "./client";

const excelWarning =
  "Destination saved, but Excel was not updated. Close Places.xlsx, check write access and save changes again.";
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
    [notice, notify] = useState(
      savedNotice === "excel-error" ? excelWarning : savedNotice ? "Destination saved" : "",
    ),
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
      const saved = await api(initial ? "/" + initial._id : "", initial ? "PATCH" : "POST", {
        ...body,
        status,
      });
      mark(false);
      notify(
        saved.excelSynced === null
          ? "Saved to WanderTrek"
          : saved.excelSynced
            ? "Saved to WanderTrek and Places.xlsx"
            : excelWarning,
      );
      if (!initial)
        router.replace(
          "/admin/places/" +
            saved._id +
            "/edit?saved=" +
            (saved.excelSynced === false ? "excel-error" : "1"),
        );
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

      {initial && (
        <button className="pill mb-4" onClick={() => jump(step === 0 ? 1 : 0)}>
          {step === 0 ? "Advanced" : "Back to basics"}
        </button>
      )}
      {step > 0 && (
        <>
          <div className="mb-5 flex items-center gap-3">
            <strong className="shrink-0">{step} / 20</strong>
            <select
              aria-label="Form step"
              value={step}
              onChange={(e) => jump(Number(e.target.value))}
            >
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
          <div className="panel grid items-start gap-4 sm:grid-cols-2">
            <label className="grid gap-2">
              Destination name
              <input
                type="text"
                required
                maxLength={150}
                placeholder="e.g. Patagonia, Argentina-Chile"
                value={String(data.name ?? "")}
                onChange={(event) => update({ name: event.target.value })}
              />
            </label>
            <div className="grid min-w-0 gap-2">
              <span>Categories</span>
              <details className="rounded-xl border rule">
                <summary className="cursor-pointer px-4 py-3 break-words">
                  {selected.length ? selected.join(", ") : "Select categories"}
                </summary>
                <fieldset className="max-h-64 overflow-y-auto border-t rule p-2">
                  <legend className="sr-only">Categories</legend>
                  {[...new Set([...categories, ...selected])].map((category) => (
                    <label
                      key={category}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-emerald-500/10"
                    >
                      <input
                        type="checkbox"
                        checked={selected.includes(category)}
                        onChange={(event) =>
                          update({
                            categories: event.target.checked
                              ? [...selected, category]
                              : selected.filter((item) => item !== category),
                          })
                        }
                      />
                      {category}
                    </label>
                  ))}
                </fieldset>
              </details>
              <p className="muted text-sm">Choose one or more. The first selection is primary.</p>
            </div>
          </div>
        )}
        {step === 2 && (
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
            className={
              notice.startsWith("Saved") || notice === "Destination saved" ? "accent" : "error"
            }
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
          {step > 0 && step < 20 && (
            <button className="pill" onClick={() => jump(20)}>
              Preview
            </button>
          )}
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
                if (
                  initial?.status !== "published" ||
                  confirm("Remove this guide from public view?")
                )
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
