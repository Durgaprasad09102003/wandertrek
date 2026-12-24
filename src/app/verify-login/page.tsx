"use client";
import { useState } from "react";
export default function Verify() {
  const [busy, wait] = useState(false),
    [error, set] = useState("");
  return (
    <main className="grid min-h-screen place-items-center p-4 text-white">
      <form
        className="grid max-w-sm gap-5 rounded-3xl bg-emerald-950 p-8"
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          const code = new FormData(e.currentTarget).get("code");
          try {
            const r = await fetch("/api/auth/factor", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code }),
            });
            const d = await r.json();
            if (!r.ok) throw Error(d.error);
            location.replace(
              d.role === "setup" ? "/set-password" : d.role === "admin" ? "/admin/places" : "/dashboard",
            );
          } catch (e) {
            set((e as Error).message);
            wait(false);
          }
        }}
      >
        <h1 className="text-2xl font-bold">Verify your sign-in</h1>
        <label>
          Enter your authenticator, email or recovery code
          <input
            required
            className="mt-3 w-full rounded-xl border p-3"
            autoComplete="one-time-code"
            name="code"
          />
        </label>
        <button className="rounded-xl bg-emerald-500 p-3 text-black" disabled={busy}>
          Verify
        </button>
        <p role="alert">{error}</p>
        <a href="/login">Sign in again</a>
      </form>
    </main>
  );
}
