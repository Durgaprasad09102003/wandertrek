import { choices, flat, rows, videoId, type Group, type Row } from "@/features/places/fields";
import { validateField } from "@/features/places/validate";
import ImageField from "./ImageField";
type Form = Record<string, unknown>;
export default function DestinationFields({
  group: g,
  data,
  update,
}: {
  group: Group;
  data: Form;
  update: (patch: Form) => void;
}) {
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
    <section className="panel grid gap-4">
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
