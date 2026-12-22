"use client";
import { useEffect, useState } from "react";
import type { Destination } from "./fields";
export type Results = { items: Destination[]; total: number; page: number; limit: number };
export function useResults(initial: Results, base: string) {
  const [data, setData] = useState(initial),
    [params, setParams] = useState<Record<string, string>>({}),
    [status, setStatus] = useState("");
  const query = new URLSearchParams(params).toString();
  useEffect(() => {
    if (!query) return;
    const c = new AbortController();
    const id = setTimeout(async () => {
      setStatus("Loading…");
      try {
        const r = await fetch(base + "?" + query, { signal: c.signal });
        if (!r.ok) throw Error();
        const json = await r.json();
        if (!c.signal.aborted) {
          setData(json);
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
  }, [query, base]);
  function change(key: string, value: string) {
    setParams((old) => ({ ...old, page: "1", [key]: value }));
  }
  return { data, params, change, setParams, status };
}
