
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OTPForm() {
  const router = useRouter();

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const email =
    typeof window !== "undefined"
      ? sessionStorage.getItem("pendingEmail")
      : null;

  async function verifyOTP(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      sessionStorage.removeItem("pendingEmail");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Verification failed"
      );
    } finally {
      setLoading(false);
    }
  }

  async function resendOTP() {
    setError("");
    setMessage("");

    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      setMessage("A new OTP has been sent to your email.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to resend OTP"
      );
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-xl">
      <h1 className="text-3xl font-bold text-gray-900">
        Verify your email
      </h1>

      <p className="mt-3 text-gray-500">
        Enter the six-digit verification code sent to:
      </p>

      <p className="mt-2 break-all font-semibold text-indigo-600">
        {email || "No pending email found"}
      </p>

      <form onSubmit={verifyOTP} className="mt-8 space-y-4">
        <input
          value={otp}
          onChange={(e) =>
            setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
          }
          placeholder="Enter 6-digit OTP"
          inputMode="numeric"
          maxLength={6}
          className="w-full rounded-xl border px-4 py-4 text-center text-2xl tracking-[0.5em] text-gray-900 outline-none focus:border-indigo-500"
          required
        />

        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}

        {message && (
          <p className="text-sm text-green-600">{message}</p>
        )}

        <button
          disabled={loading || otp.length !== 6 || !email}
          className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Verifying..." : "Verify OTP"}
        </button>
      </form>

      <button
        onClick={resendOTP}
        disabled={!email}
        className="mt-5 w-full text-sm font-semibold text-indigo-600"
      >
        Resend OTP
      </button>
    </div>
  );
}
