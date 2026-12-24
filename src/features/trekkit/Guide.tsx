import { useEffect, useState } from "react";
import { Result } from "./shared";
import type { Fields } from "./registry";
type Guide = {
  name: string;
  bestTimeToVisit: Fields;
  openingHours: Fields;
  monthlyTravelGuide: Fields[];
};
export default function Guide({
  name,
  filters,
}: {
  name: string;
  filters?: Fields;
}) {
  const [guide, set] = useState<Guide[]>([]);
  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/trekkit/guide?q=" + encodeURIComponent(name), {
      signal: abort.signal,
    })
      .then((r) => (r.ok ? r.json() : []))
      .then(set)
      .catch(() => {});
    return () => abort.abort();
  }, [name]);
  return (
    <>
      {guide.map((g, index) => (
        <Result key={index}>
          <h3>{g.name} · WanderTrek</h3>
          {Object.entries(g.bestTimeToVisit || {}).map(
            ([k, v]) =>
              v && (
                <p key={k}>
                  {k.replace(/[A-Z]/g, (m) => " " + m.toLowerCase())} · {v}
                </p>
              ),
          )}
          <p>
            Opening details ·{" "}
            {Object.values(g.openingHours || {})
              .filter(Boolean)
              .join(" · ") || "Check with venue"}
          </p>
          {g.monthlyTravelGuide
            ?.filter(
              (m) =>
                (!filters?.crowds ||
                  m.crowds
                    ?.toLowerCase()
                    .includes(filters.crowds.toLowerCase())) &&
                (!filters?.activity ||
                  [m.highlights, m.recommendations]
                    .join(" ")
                    .toLowerCase()
                    .includes(filters.activity.toLowerCase())),
            )
            .map((m, i) => (
              <p key={i}>
                {[m.name, m.level, m.crowds, m.highlights, m.recommendations]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ))}
        </Result>
      ))}
    </>
  );
}
