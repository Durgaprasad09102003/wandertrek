"use client";
import { useState } from "react";
import { localDate } from "@/features/settings/config";
import { Identity, Code, values, request, type Props } from "./shared";
import Link from "next/link";
import Image from "next/image";
export function Account(props: Props) {
  const { user: u, run } = props;
  const [step, go] = useState(0);
  const info = {
    "User ID": u.id,
    Username: u.username,
    Email: u.email,
    "Email status": u.isVerified ? "Verified" : "Unverified",
    Phone: u.phoneNumber,
    "Phone status": u.phoneVerifiedAt ? "Verified" : "Unverified",
    Created: localDate(u.createdAt, u.appearancePreferences),
    "Last login": localDate(u.lastLoginAt, u.appearancePreferences),
    Status: u.accountStatus,
    Role: u.role,
    "Sign-in methods": [u.hasPassword && "Password", u.google && "Google"].filter(Boolean).join(", "),
  };
  const prefixes = [
    "+91",
    "+1",
    "+44",
    "+61",
    "+81",
    "+971",
    "+49",
    "+33",
    "+65",
    "+34",
    "+39",
    "+55",
    "+27",
    "+86",
    "+977",
    "+94",
    "+880",
  ];
  const prefix = prefixes.find((p) => u.phoneNumber.startsWith(p)) || (u.phoneNumber ? "" : "+91");
  return (
    <>
      <div className="panel">
        <dl className="gridform">
          {Object.entries(info).map(([k, v]) => (
            <div key={k}>
              <dt className="muted">{k}</dt>
              <dd className="font-medium">{v || "Not supplied"}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="panel">
        <h3>Change email</h3>
        <p className="muted mb-4">{u.email} stays active until both addresses are verified.</p>
        <form
          key={step}
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const b = values(e.currentTarget);
            void run(
              async () => {
                await request("email/" + ["request-change", "verify-current", "verify-new"][step], b);
                go((step + 1) % 3);
              },
              ["Check your current email", "Check your new email", "Email updated"][step],
              step === 2,
            );
          }}
        >
          {step === 0 ? (
            <>
              <label>
                New email address
                <input required type="email" name="email" />
              </label>
              <Identity {...props} />
            </>
          ) : (
            <Code label={"Code from your " + (step === 1 ? "current" : "new") + " email"} />
          )}
          <div className="flex gap-3">
            <button className="pill primary">{step ? "Verify code" : "Change email"}</button>
            {step > 0 && (
              <button type="button" className="pill" onClick={() => go(0)}>
                Start over
              </button>
            )}
          </div>
        </form>
        <Link href="/settings/support" className="accent mt-4 block">
          Lost access to your old email? Contact support
        </Link>
      </div>
      <div className="panel">
        <h3>Phone number</h3>
        <form
          key={u.phoneNumber}
          onSubmit={(e) => {
            e.preventDefault();
            const b = values(e.currentTarget);
            void run(
              () => request("phone", { phoneNumber: b.code + b.phone }, "PATCH"),
              "Phone updated · unverified",
              true,
            );
          }}
        >
          <div className="flex gap-2">
            <div>
              <select aria-label="Country calling code" name="code" defaultValue={prefix}>
                <option value="">Other</option>
                {prefixes.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </div>
            <input
              aria-label="Phone number"
              type="tel"
              required
              name="phone"
              defaultValue={u.phoneNumber.slice(prefix.length)}
              placeholder="Include +code for Other"
            />
          </div>
          <p className="muted mt-2">SMS verification is unavailable. New numbers are unverified.</p>
          <div className="bar">
            <button className="pill primary">Save phone</button>
            {u.phoneNumber && (
              <button
                type="button"
                className="pill"
                onClick={() =>
                  run(() => request("phone", { phoneNumber: "" }, "PATCH"), "Phone removed", true)
                }
              >
                Remove
              </button>
            )}
          </div>
        </form>
      </div>
    </>
  );
}
export function Connected(props: Props) {
  const { user: u, run } = props;
  return (
    <div className="panel">
      <h3>Email and password</h3>
      <p>
        {u.email} · {u.hasPassword ? "Connected" : "No password set"}
      </p>
      <Link href="/settings/security" className="accent">
        Manage password
      </Link>
      <h3 className="mt-8">Google</h3>
      {u.google && u.googleAvatar && (
        <Image
          src={u.googleAvatar}
          unoptimized
          alt="Google profile"
          width={56}
          height={56}
          className="rounded-full"
        />
      )}
      <p className="mb-5">
        {u.google
          ? "Connected · " +
            (u.googleEmail || u.email) +
            " · " +
            localDate(u.googleConnectedAt, u.appearancePreferences, false)
          : "Not connected"}
      </p>
      {u.role === "admin" ? (
        <p>Admin access requires a password.</p>
      ) : u.google && !u.hasPassword ? (
        <Link className="accent" href="/settings/security">
          Set a password before disconnecting
        </Link>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const b = values(e.currentTarget);
            if (u.google && !confirm("Disconnect Google? You will need your password to sign in."))
              return;
            void run(
              async () => {
                const r = await request(
                  "connected-accounts/google/" + (u.google ? "disconnect" : "connect"),
                  b,
                );
                if (r.url) location.assign(r.url);
              },
              u.google ? "Google disconnected" : "Opening Google…",
              u.google,
            );
          }}
        >
          <Identity {...props} />
          <button className="pill primary mt-4">{u.google ? "Disconnect" : "Connect"} Google</button>
        </form>
      )}
    </div>
  );
}
