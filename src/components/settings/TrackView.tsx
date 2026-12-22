"use client";
import { useEffect } from "react";
import { request } from "./shared";
export default function TrackView({ slug }: { slug: string }) {
  useEffect(() => {
    void request("history", { type: "view", value: slug }).catch(() => {});
  }, [slug]);
  return null;
}
