import { useState } from "react";
import { api } from "./client";
import type { findLocations } from "@/features/places/open-meteo";
type Match = Awaited<ReturnType<typeof findLocations>>[number];
export default function LocationPicker({
  name,
  select,
}: {
  name: string;
  select: (location: Match) => void;
}) {
  const [city, setCity] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const query = city.trim() || name.trim();
  async function search() {
    setBusy(true);
    setMatches([]);
    setMessage("");
    try {
      const results = await api("/locations?q=" + encodeURIComponent(query));
      setMatches(results);
      setMessage(
        results.length
          ? "Choose the correct location to update the map and weather."
          : "No matches. Try the nearest town or enter coordinates in Advanced.",
      );
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-2">
      <label>
        Find a city for live weather
        <input
          value={city}
          disabled={busy}
          placeholder={name || "Place name or nearby city"}
          onChange={(e) => {
            setCity(e.target.value);
            setMatches([]);
            setMessage("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && query.length >= 2) {
              e.preventDefault();
              void search();
            }
          }}
        />
      </label>
      <button className="pill justify-self-start" disabled={busy || query.length < 2} onClick={search}>
        {busy ? "Searching…" : "Find location"}
      </button>
      <p role="status" className="muted">
        {message}
      </p>
      {matches.map((m, i) => (
        <button
          key={i}
          className="panel text-left"
          onClick={() => {
            select(m);
            setMatches([]);
            setMessage("Location applied. Check the details below.");
          }}
        >
          <strong>{[m.city, m.state, m.country].filter(Boolean).join(", ")}</strong>
          <br />
          {m.latitude}, {m.longitude}
        </button>
      ))}
      <small className="muted">
        Location data from GeoNames via{" "}
        <a className="underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo
        </a>
      </small>
    </div>
  );
}
