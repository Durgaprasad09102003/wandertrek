import { useEffect, useState } from "react";
import type { Kit, Fields } from "./registry";
import { format } from "date-fns";
export const today = () => format(new Date(), "yyyy-MM-dd");
export const fmt = (x: number) =>
  Number.isFinite(x)
    ? x.toLocaleString("en-IN", { maximumFractionDigits: 5 })
    : "—";
export function number(v: Fields, key: string, fallback = 0) {
  const x = Number(v[key] || fallback);
  return Number.isFinite(x) ? Math.max(0, x) : 0;
}
export function useClock() {
  const [now, tick] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);
  return now;
}
export function field({ v, set }: Pick<Kit, "v" | "set">) {
  return function renderField(
    key: string,
    label: string,
    type: string | string[] = "text",
    initial = "",
    list?: string[],
  ) {
    const value = v[key] ?? initial,
      props = {
        value,
        onChange: (e: { target: { value: string } }) =>
          set({ [key]: e.target.value }),
      };
    return (
      <label key={key}>
        {label}
        {Array.isArray(type) ? (
          <select
            value={v[key] ?? (initial || type[0])}
            onChange={props.onChange}
          >
            {type.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : type === "textarea" ? (
          <textarea {...props} />
        ) : (
          <>
            <input
              {...props}
              type={type}
              step={type === "number" ? "any" : undefined}
              list={list ? "tk-" + key : undefined}
            />
            {list && (
              <datalist id={"tk-" + key}>
                {list.map((o) => (
                  <option key={o} value={o} />
                ))}
              </datalist>
            )}
          </>
        )}
      </label>
    );
  };
}
export function Result({ children }: { children: React.ReactNode }) {
  return (
    <div className="tk-result" aria-live="polite">
      {children}
    </div>
  );
}
export function Metrics({ items }: { items: Record<string, string | number> }) {
  return (
    <Result>
      <div className="tk-grid">
        {Object.entries(items).map(([k, x]) => (
          <div key={k}>
            <small>{k}</small>
            <strong>{typeof x === "number" ? fmt(x) : x}</strong>
          </div>
        ))}
      </div>
    </Result>
  );
}
export function download(name: string, data: BlobPart, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function calendar(title: string, start: string, end: string) {
  const stamp = (date: Date) =>
    date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  download(
    "trekkit.ics",
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//WanderTrek//TrekKit//EN",
      "BEGIN:VEVENT",
      "UID:" + crypto.randomUUID() + "@trekkit",
      "DTSTAMP:" + stamp(new Date()),
      "SUMMARY:" + title.replace(/[\r\n,;\\]/g, " "),
      "DTSTART" + start,
      "DTEND" + end,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n"),
    "text/calendar",
  );
}
export function Export({
  title,
  text,
  rows,
}: {
  title: string;
  text?: string;
  rows?: Fields[];
}) {
  const [message, show] = useState("");
  function summary() {
    if (text !== undefined) return text;
    const source = document.getElementById("tk-body");
    if (!source) return "";
    const copy = source.cloneNode(true) as HTMLElement;
    copy
      .querySelectorAll("button,datalist,svg,.leaflet-container,.no-print")
      .forEach((node) => node.remove());
    const originals = source.querySelectorAll("input,select,textarea");
    copy.querySelectorAll("input,select,textarea").forEach((node, i) => {
      const input = originals[i] as HTMLInputElement;
      node.replaceWith(
        " " +
          (input.type === "checkbox"
            ? input.checked
              ? "[x] "
              : "[ ] "
            : input.value),
      );
    });
    copy
      .querySelectorAll("div,label,h3,p,strong,small")
      .forEach((node) => node.append("\n"));
    return (copy.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
  }
  async function act(mode: string) {
    try {
      const content = summary();
      if (mode === "Copy") await navigator.clipboard.writeText(content);
      if (mode === "Share") await navigator.share({ title, text: content });
      if (mode === "Print") window.print();
      if (mode === "PDF") {
        const { jsPDF } = await import("jspdf"),
          doc = new jsPDF();
        doc.setFontSize(12);
        const lines: string[] = doc.splitTextToSize(
          title + "\n\n" + content,
          175,
        );
        lines.forEach((line, i) => {
          if (i && i % 36 === 0) doc.addPage();
          doc.text(line, 16, 18 + (i % 36) * 7);
        });
        doc.save("TrekKit.pdf");
      }
      if (mode === "CSV" && rows) {
        const keys = Array.from(new Set(rows.flatMap(Object.keys)));
        download(
          "TrekKit.csv",
          [keys, ...rows.map((r) => keys.map((k) => r[k] || ""))]
            .map((line) =>
              line
                .map(
                  (x) =>
                    '"' +
                    x.replace(/^([\s]*[=+@-])/, "'$1").replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n"),
          "text/csv",
        );
      }
      show(mode === "Copy" ? "Copied" : "");
    } catch {
      show(mode + " unavailable or cancelled. Try printing or copying.");
    }
  }
  return (
    <div className="tk-row no-print">
      {[
        "Copy",
        "PDF",
        "Print",
        ...(typeof navigator !== "undefined" && !!navigator.share
          ? ["Share"]
          : []),
        ...(rows?.length ? ["CSV"] : []),
      ].map((x) => (
        <button key={x} onClick={() => act(x)}>
          {x}
        </button>
      ))}
      <small role="status">{message}</small>
    </div>
  );
}
export function Rows({ kit, edit = true }: { kit: Kit; edit?: boolean }) {
  const { rows, update, set } = kit;
  function move(a: number, b: number) {
    const next = rows.slice();
    next.splice(b, 0, ...next.splice(a, 1));
    update(next);
  }
  return (
    <>
      {rows.map((r, i) => (
        <div
          className="tk-row tk-item"
          key={i}
          draggable
          onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const a = Number(e.dataTransfer.getData("text/plain"));
            if (Number.isInteger(a) && a >= 0 && a < rows.length) move(a, i);
          }}
        >
          <span>{Object.values(r).filter(Boolean).join(" · ")}</span>
          <button
            disabled={!i}
            aria-label="Move up"
            onClick={() => move(i, i - 1)}
          >
            ↑
          </button>
          {edit && (
            <button onClick={() => set({ ...r, editing: String(i) })}>
              Edit
            </button>
          )}
          <button onClick={() => update(rows.filter((_, j) => i !== j))}>
            Delete
          </button>
        </div>
      ))}
    </>
  );
}
export function saveRow(
  { rows, v, replace }: Kit,
  row: Fields,
  clear: Fields = {},
) {
  const next = rows.slice(),
    i = Number(v.editing ?? -1);
  if (i >= 0 && i < next.length) next[i] = row;
  else next.push(row);
  replace({ values: { ...v, ...clear, editing: "-1" }, rows: next });
}
