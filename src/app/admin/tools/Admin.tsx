"use client";
import { useState } from "react";
import { defaults, type Reference } from "@/features/trekkit/reference";
import Link from "next/link";
import { tools, type Config } from "@/features/trekkit/registry";
export default function Admin({
  counts,
  initial,
  reference,
}: {
  reference: Reference;
  counts: Record<string, number>;
  initial: Record<string, Config>;
}) {
  const [config, change] = useState(initial),
    [status, show] = useState("");
  const [dataset, edit] = useState(
    JSON.stringify(reference.plugs ? reference : defaults, null, 2),
  );
  async function publish() {
    try {
      const data = JSON.parse(dataset);
      if (!confirm("Publish verified data for all travellers?")) return;
      const r = await fetch("/api/trekkit/reference", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      show(
        r.ok ? "Reference data saved" : "Check data format and permissions.",
      );
    } catch {
      show("Invalid JSON or network unavailable.");
    }
  }
  async function save() {
    show("Saving…");
    try {
      const r = await fetch("/api/trekkit?admin=1", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      show(r.ok ? "Saved" : "Check permissions and fields.");
    } catch {
      show("Connection failed");
    }
  }
  return (
    <div className="tk">
      <main>
        <Link href="/admin/places">← Admin</Link>
        <h1>TrekKit</h1>
        <details className="tk-panel">
          <summary>Reference datasets</summary>
          <p>
            Verify emergency numbers with official HTTPS sources and check
            electrical information before publishing. Phrase columns are
            category, English, Hindi, Telugu and Spanish. Keep India and United
            States as default plug records.
          </p>
          <label>
            Reference JSON
            <textarea
              rows={18}
              value={dataset}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <button onClick={publish}>Publish reference data</button>
        </details>
        <p>
          Provider calls and failures ·{" "}
          {Object.entries(counts)
            .filter(([key]) => !key.startsWith("tool-"))
            .map(([k, v]) => k + " " + v)
            .join(" · ") || "No data"}
        </p>
        {tools.map((t) => {
          const c = config[t.id] || t;
          function patch(p: Partial<Config>) {
            change({ ...config, [t.id]: { ...c, ...p } });
            show("Unsaved changes");
          }
          return (
            <section key={t.id} className="tk-panel">
              <h3>
                {t.name} · {counts["tool-" + t.id] || 0} opens
              </h3>
              <div className="tk-grid">
                {(["enabled", "featured"] as const).map((k) => (
                  <label key={k}>
                    <input
                      type="checkbox"
                      checked={c[k]}
                      onChange={(e) => patch({ [k]: e.target.checked })}
                    />
                    {k}
                  </label>
                ))}
                <label>
                  Order
                  <input
                    type="number"
                    value={c.order}
                    onChange={(e) => patch({ order: Number(e.target.value) })}
                  />
                </label>
              </div>
              {(["description", "maintenance"] as const).map((k) => (
                <label key={k}>
                  {k}
                  <input
                    value={c[k]}
                    onChange={(e) => patch({ [k]: e.target.value })}
                  />
                </label>
              ))}
            </section>
          );
        })}
        <div className="tk-panel sticky bottom-0">
          <button onClick={save}>Save settings</button> {status}
        </div>
      </main>
    </div>
  );
}
