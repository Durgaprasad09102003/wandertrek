"use client";
import { useEffect, useState, useRef } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { AccountData, Page } from "@/features/settings/config";
export type Result = {
  ok?: boolean;
  logout?: boolean;
  deleted?: boolean;
  qr?: string;
  codes?: string[];
  url?: string;
  sent?: boolean;
  available?: boolean;
};
export async function request<T = Result>(
  path: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
): Promise<T> {
  const r = await fetch(path.startsWith("support") ? "/api/" + path : "/api/settings/" + path, {
    method,
    headers: body instanceof FormData ? {} : { "Content-Type": "application/json" },
    body: body instanceof FormData ? body : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) throw Error(data?.error || "Please try again.");
  return data;
}
export type Run = (job: () => Promise<unknown>, message?: string, refresh?: boolean) => Promise<void>;
export interface Props {
  user: AccountData;
  page: Page;
  run: Run;
}
export function values(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form)) as Record<string, string>;
}
export function Password({
  name = "password",
  label = "Current password",
}: {
  name?: string;
  label?: string;
}) {
  const [show, set] = useState(false),
    [n, length] = useState(0);
  return (
    <label>
      {label}
      <span className="relative">
        <input
          type={show ? "text" : "password"}
          name={name}
          required
          className="!pr-14"
          autoComplete={name === "password" ? "current-password" : "new-password"}
          onChange={(e) => length(e.target.value.length)}
        />
        <button
          type="button"
          className="absolute top-3 right-4"
          aria-label={(show ? "Hide " : "Show ") + label}
          onClick={() => set(!show)}
        >
          {show ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </span>
      {name === "newPassword" && (
        <span className="muted">
          <meter max={16} value={n} />{" "}
          {n < 8 ? "At least 8 characters" : n < 12 ? "Try a longer passphrase" : "Good length"}
        </span>
      )}
    </label>
  );
}
export function Code({
  name = "code",
  label = "Six-digit verification code",
  recovery = false,
}: {
  name?: string;
  label?: string;
  recovery?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        required
        name={name}
        autoComplete="one-time-code"
        inputMode={recovery ? "text" : "numeric"}
        maxLength={recovery ? 32 : 6}
        pattern={recovery ? undefined : "[0-9]{6}"}
        className="font-mono tracking-widest"
      />
    </label>
  );
}
export function Identity({ user, page, run }: Props) {
  const [sent, set] = useState(false);
  return (
    <div className="grid gap-3">
      {user.hasPassword ? (
        <Password />
      ) : user.recentGoogle ? (
        <p className="accent">Google identity verified</p>
      ) : (
        <button
          type="button"
          className="pill"
          onClick={() =>
            run(async () => {
              const r = await request("google/reauth", { section: page });
              location.assign(r.url!);
            })
          }
        >
          Verify with Google
        </button>
      )}
      {user.twoFactor && (
        <>
          <Code name="factor" label="Second factor or recovery code" recovery />
          {user.twoFactor === "email" && (
            <button
              className="pill"
              type="button"
              onClick={() =>
                run(async () => {
                  await request("factor/send", {});
                  set(true);
                }, "Code sent")
              }
            >
              {sent ? "Resend email factor" : "Send email factor"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
export function useList(path: string) {
  const [items, set] = useState<Record<string, string>[]>([]),
    [error, fail] = useState(""),
    [n, change] = useState(0);
  useEffect(() => {
    let active = true;
    request<Record<string, string>[]>(path)
      .then((x) => {
        if (active) set(x);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [path, n]);
  return { items, error, reload: () => change((x) => x + 1) };
}
export function Export({ user, page, run }: Props) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <details>
      <summary className="accent">Download my data</summary>
      <form
        ref={ref}
        className="mt-4 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const data = values(e.currentTarget);
          void run(async () => {
            await request("data/export", data);
            const json = await request("data/export");
            const url = URL.createObjectURL(
              new Blob([JSON.stringify(json, null, 2)], { type: "application/json" }),
            );
            const a = document.createElement("a");
            a.href = url;
            a.download = "wandertrek-data.json";
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 3000);
            ref.current?.reset();
          }, "Export prepared");
        }}
      >
        <Identity user={user} page={page} run={run} />
        <button className="pill primary">Verify and download JSON</button>
      </form>
    </details>
  );
}
