"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import GoogleButton from "@/components/auth/GoogleButton";
export default function LoginForm({
  message = "",
  linkEmail = "",
}: {
  message?: string;
  linkEmail?: string;
}) {
  const router = useRouter();

  const [email, setEmail] = useState(linkEmail);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, linkGoogle: Boolean(linkEmail) }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      router.replace(
        data.role === "challenge"
          ? "/verify-login"
          : data.role === "admin"
            ? "/admin/places"
            : "/dashboard",
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-900 outline-none focus:border-indigo-500";

  return (
    <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-xl">
      <h1 className="text-3xl font-bold text-gray-900">Welcome back</h1>

      <p className="mt-2 text-gray-500">
        {linkEmail ? "Confirm your existing account." : "Sign in to your account."}
      </p>

      {message && (
        <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
          {message}
        </p>
      )}
      {!linkEmail && (
        <div className="mt-8 space-y-4">
          <GoogleButton />

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="text-sm text-gray-400">OR</span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <input
          type="text"
          autoComplete="username"
          placeholder="Email or admin username"
          value={email}
          readOnly={!!linkEmail}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
          required
        />

        <div className="text-right">
          <Link href="/forgot-password" className="text-sm text-indigo-600">
            Forgot password?
          </Link>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          disabled={loading}
          className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Logging in..." : linkEmail ? "Connect Google and sign in" : "Login"}
        </button>
      </form>

      {linkEmail && (
        <a href="/login" className="mt-4 block text-center text-sm text-indigo-600">
          Cancel and use another account
        </a>
      )}
      <p className="mt-6 text-center text-sm text-gray-600">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="font-semibold text-indigo-600">
          Register
        </Link>
      </p>
    </div>
  );
}
