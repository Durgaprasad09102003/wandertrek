"use client";
import { useEffect, useState } from "react";
import type { Destination } from "./fields";
export type Results = { items: Destination[]; total: number; page: number; limit: number };
export function useResults(initial: Results, base: string, batch?: number) {
  const [data, setData] = useState(initial),
    [params, setParams] = useState<Record<string, string>>({}),
    [status, setStatus] = useState("");
  const [loaded, setLoaded] = useState("");
  const query = new URLSearchParams(params).toString();
  useEffect(() => {
    if (!query) return;
    const c = new AbortController();
    const id = setTimeout(async () => {
      setStatus("Loading…");
      try {
        const r = await fetch(base + "?" + query + (batch ? "&limit=" + batch : ""), {
          signal: c.signal,
        });
        if (!r.ok) throw Error();
        const json: Results = await r.json();
        if (!c.signal.aborted) {
          setData((previous) => {
            if (!batch || json.page === 1) return json;
            const seen = new Set(previous.items.map((p) => p.slug));
            return {
              ...json,
              items: [...previous.items, ...json.items.filter((p) => !seen.has(p.slug))],
            };
          });
          setLoaded(query);
          setStatus("");
        }
      } catch {
        if (!c.signal.aborted) setStatus("Unable to load places. Try again.");
      }
    }, 300);
    return () => {
      clearTimeout(id);
      c.abort();
    };
  }, [query, base, batch]);
  function change(key: string, value: string) {
    setParams((old) => ({ ...old, page: "1", [key]: value }));
  }
  return { data, params, change, setParams, status, pending: loaded !== query };
}
