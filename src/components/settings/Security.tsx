"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { localDate } from "@/features/settings/config";
import { request, Identity, Password, values, Code, useList, type Props } from "./shared";

function Factors(props: Props) {
  const { user, run } = props;
  const [qr, set] = useState(""),
    [codes, show] = useState<string[]>([]);
  return (
    <div className="panel">
      <h3>Two-factor authentication</h3>
      <p className="muted mb-4">
        {user.twoFactor
          ? "Enabled · " + (user.twoFactor === "email" ? "Email" : "Authenticator app")
          : "Off · Add a second step at sign-in."}
      </p>
      {codes.length > 0 && (
        <div className="mb-5 rounded-xl border border-emerald-500 p-4">
          <strong>Save these one-time recovery codes now.</strong>
          <div className="gridform my-4 font-mono">
            {codes.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
          <button className="pill" onClick={() => show([])}>
            I saved them
          </button>
        </div>
      )}
      <form
        key={qr || user.twoFactor}
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const b = values(e.currentTarget),
            action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") || "setup";
          if (action === "disable" && !confirm("Disable two-factor authentication?")) return;
          const form = e.currentTarget;
          void run(
            async () => {
              const result = await request("2fa/" + action, b);
              if (action === "setup") set(result.qr || "email");
              else set("");
              show(result.codes || []);
              form.reset();
            },
            action === "setup" ? "Enter your verification code" : "Security settings updated",
            action !== "setup",
          );
        }}
      >
        {qr ? (
          <>
            {qr !== "email" && (
              <>
                <p>Scan this code with your authenticator app.</p>
                <Image
                  unoptimized
                  width={240}
                  height={240}
                  src={qr}
                  alt="Authenticator enrollment QR code"
                />
              </>
            )}
            <Code />
            <div className="bar">
              <button value="verify" className="pill primary">
                Verify and enable
              </button>
              <button type="button" className="pill" onClick={() => set("")}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <Identity {...props} />
            {user.twoFactor ? (
              <div className="bar">
                <button className="pill" value="regenerate">
                  Regenerate recovery codes
                </button>
                <button className="pill danger" value="disable">
                  Disable 2FA
                </button>
              </div>
            ) : (
              <>
                <label>
                  Method
                  <select name="method">
                    <option value="totp">Authenticator app</option>
                    <option value="email">Email code</option>
                  </select>
                </label>
                <button className="pill primary" value="setup">
                  Enable 2FA
                </button>
              </>
            )}
          </>
        )}
      </form>
    </div>
  );
}
export default function Security(props: Props) {
  const { user: u, run } = props;
  const sessions = useList("sessions"),
    log = useList("login-activity");
  const title = u.hasPassword ? "Change password" : "Set password";
  function revoke(path: string, others = false) {
    if (!confirm("Sign out the selected devices?")) return;
    void run(async () => {
      const result = await request(
        "sessions/" + path,
        path === "revoke-all" ? { others } : undefined,
        path === "revoke-all" ? "POST" : "DELETE",
      );
      if (result.logout) location.replace("/login");
      else sessions.reload();
    }, "Sessions updated");
  }
  return (
    <>
      <div className="panel">
        <h3>{title}</h3>
        <p className="muted mb-4">Changing your password signs out all devices, including this one.</p>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const b = values(e.currentTarget);
            void run(async () => {
              await request("password/" + (u.hasPassword ? "change" : "set"), b);
              location.replace("/login?reset=success");
            });
          }}
        >
          <Identity {...props} />
          <Password name="newPassword" label="New password" />
          <Password name="confirmPassword" label="Confirm new password" />
          <div className="bar">
            <button className="pill primary">{title}</button>
            <Link href="/forgot-password" className="accent">
              Forgot password?
            </Link>
          </div>
        </form>
      </div>
      <Factors {...props} />
      <div className="panel">
        <h3>Active devices</h3>
        {sessions.error}
        {sessions.items.map((s) => (
          <div
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-3 border-t rule py-4"
          >
            <div>
              <strong>{s.device}</strong>
              {s.current && <span className="accent"> · This device</span>}
              <p className="muted">
                Signed in {localDate(s.createdAt, u.appearancePreferences)} · {s.method}
              </p>
              <p className="muted">Last active {localDate(s.lastActive, u.appearancePreferences)}</p>
            </div>
            <button className="pill" onClick={() => revoke(s.id)}>
              Sign out
            </button>
          </div>
        ))}
        <div className="bar">
          <button className="pill" onClick={() => revoke("revoke-all", true)}>
            Sign out other devices
          </button>
          <button className="pill danger" onClick={() => revoke("revoke-all")}>
            Sign out everywhere
          </button>
        </div>
      </div>
      <div className="panel">
        <h3>Recent activity</h3>
        {log.error}
        {log.items.map((event) => (
          <div className="border-t rule py-3" key={event._id}>
            <strong>{event.event}</strong>
            <p className="muted">
              {event.device} · {localDate(event.createdAt, u.appearancePreferences)}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}
