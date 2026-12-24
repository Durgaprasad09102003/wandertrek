"use client";

import { password as passwordSchema } from "@/features/settings/schema";
import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";

function SetPasswordForm() {
  const searchParams = useSearchParams();

  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const isResetFlow = Boolean(token);

  const result = passwordSchema.safeParse(password);
  const passwordError = password && !result.success
    ? result.error.issues.map((issue) => issue.message).join(" ")
    : "";
  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (!result.success || password !== confirmPassword) return;

    try {
      setLoading(true);

      const response = await fetch("/api/auth/set-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          password,
          confirmPassword,
          ...(isResetFlow ? { token } : {}),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to update password.");
        return;
      }

      window.location.replace(
        isResetFlow ? "/login?reset=success" : "/dashboard",
      );
    } catch (error) {
      console.error(error);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 px-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-800 bg-gray-900 p-8 shadow-xl">
        <h1 className="text-2xl font-bold text-white">
          {isResetFlow ? "Reset Your Password" : "Create Your Password"}
        </h1>

        <p className="mt-2 text-sm text-gray-400">
          {isResetFlow
            ? "Enter your new password below."
            : "Create a password to finish Google sign-up and open your dashboard."}
        </p>

        <form onChange={() => setMessage("")} onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="password" className="mb-2 block text-sm text-gray-300">New Password</label>

            <input
              type="password"
              id="password"
              autoComplete="new-password"
              aria-describedby="password-help"
              aria-invalid={Boolean(passwordError)}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password"
              minLength={8}
              required
              className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none focus:border-blue-500"
            />
            <div id="password-help" className="mt-2 space-y-1 text-sm text-gray-300">
              <p>Use at least 8 characters and at most 72 UTF-8 bytes. Some characters, like emoji, use multiple bytes.</p>
              <p>Avoid common passwords and repeating a single character.</p>
              <p aria-live="polite" className="text-red-400">{passwordError}</p>
              {result.success && <p className="text-emerald-400">Password meets all requirements.</p>}
            </div>
          </div>

          <div>
            <label htmlFor="confirmPassword" className="mb-2 block text-sm text-gray-300">Confirm Password</label>

            <input
              type="password"
              id="confirmPassword"
              autoComplete="new-password"
              aria-describedby="confirmPassword-help"
              aria-invalid={mismatch}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              minLength={8}
              required
              className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none focus:border-blue-500"
            />
            <p id="confirmPassword-help" aria-live="polite" className="mt-2 text-sm text-red-400">
              {mismatch && "Passwords do not match."}
            </p>
          </div>

          {message && <p className="text-sm text-red-400">{message}</p>}

          <button
            type="submit"
            disabled={loading || !result.success || password !== confirmPassword}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Saving..." : isResetFlow ? "Reset Password" : "Create Password"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function SetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-950" />}>
      <SetPasswordForm />
    </Suspense>
  );
}
