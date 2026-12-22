"use client";
import Link from "next/link";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { api } from "@/app/admin/places/client";

export default function PlaceActions({
  id,
  name,
  onDeleted,
}: {
  id: string;
  name: string;
  onDeleted?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    if (
      !window.confirm(
        'Move "' +
          name +
          '" to Trash? It will disappear from Travista. You can restore it from Manage destinations.',
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await api("/" + id, "DELETE");
      if (onDeleted) onDeleted();
      else window.location.replace("/places");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete this destination.");
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link className="pill flex-1" href={"/admin/places/" + id + "/edit"} aria-label={"Edit " + name}>
        <Pencil size={15} />
        Edit
      </Link>
      <button
        type="button"
        className="pill flex-1 !border-rose-300 !bg-rose-50 !text-rose-800 hover:!bg-rose-100"
        disabled={busy}
        onClick={remove}
        aria-label={"Delete " + name}
      >
        <Trash2 size={15} />
        {busy ? "Deleting…" : "Delete"}
      </button>
      {error && (
        <p role="alert" className="error w-full">
          {error}
        </p>
      )}
    </div>
  );
}
