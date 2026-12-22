"use client";
import { useState, useRef, useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { reasons } from "@/features/settings/config";
import { Identity, Export, Code, request, values, type Props } from "./shared";
export default function Delete(props: Props) {
  const { user, run } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, go] = useState(0),
    [text, set] = useState(""),
    [yes, check] = useState(false),
    [seconds, tick] = useState(0),
    [status, say] = useState("");
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => tick(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  async function send() {
    await request("delete-account/send-otp", {});
    go(3);
    tick(300);
  }
  function cancel() {
    dialog.current?.close();
    go(0);
    check(false);
    set("");
    say("");
    if (step) void run(() => request("delete-account/cancel", {}), "Deletion cancelled");
  }
  return (
    <div className="panel !border-rose-500">
      <TriangleAlert className="mb-4 text-rose-500" />
      <h3>Permanent account deletion</h3>
      <p>
        After final confirmation, your profile, uploaded avatar, preferences, private history, support
        requests, connected sign-ins and sessions will be removed immediately. Shared Travista guides
        stay available. There is no recovery period.
      </p>
      <div className="mt-5">
        <Export {...props} />
      </div>
      {!user.hasPassword && !user.recentGoogle ? (
        <div className="mt-5">
          <Identity {...props} />
        </div>
      ) : (
        <button className="pill danger mt-6" onClick={() => dialog.current?.showModal()}>
          Delete account
        </button>
      )}
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          cancel();
        }}
        aria-label="Confirm account deletion"
      >
        <h2>Delete account</h2>
        <p className="my-4">
          {user.name} · {user.email}
        </p>
        {step === 0 && (
          <>
            <p className="mb-4">
              Your account and personal data will be permanently deleted. Download your data before
              continuing.
            </p>
            <Export {...props} />
          </>
        )}
        <form
          key={step}
          className="mt-4 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const b = values(e.currentTarget);
            void run(async () => {
              say("");
              try {
                if (!step) {
                  await request("delete-account/request", {});
                  go(1);
                } else if (step === 1) {
                  await request("delete-account/verify-identity", b);
                  go(2);
                } else if (step === 2) await send();
                else if (step === 3) {
                  await request("delete-account/verify-otp", b);
                  go(4);
                  tick(180);
                } else {
                  await request("delete-account/confirm", { confirmation: text, confirm: yes });
                  location.replace("/account-deleted");
                }
              } catch (e) {
                say((e as Error).message);
              }
            });
          }}
        >
          {step === 1 && (
            <>
              <label>
                Reason (optional)
                <select name="reason">
                  <option value="">Skip</option>
                  {reasons.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
              <label>
                Feedback (optional)
                <textarea name="feedback" maxLength={500} />
                <span className="muted">
                  Please leave out personal details. Optional feedback is kept without your account ID
                  for 30 days after deletion.
                </span>
              </label>
              <Identity {...props} />
            </>
          )}
          {step === 2 && <p>Send a confirmation code to your registered email.</p>}
          {step === 3 && (
            <>
              <Code />
              <p>
                Code expires in {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
              </p>
              <button
                type="button"
                className="pill"
                disabled={seconds > 240}
                onClick={() =>
                  run(async () => {
                    try {
                      await send();
                      say("Sent");
                    } catch (e) {
                      say((e as Error).message);
                    }
                  })
                }
              >
                Resend code {seconds > 240 ? seconds - 240 : ""}
              </button>
            </>
          )}
          {step === 4 && (
            <>
              <label>
                Type DELETE MY ACCOUNT
                <input value={text} onChange={(e) => set(e.target.value)} />
              </label>
              <label className="!flex items-center">
                <input type="checkbox" checked={yes} onChange={(e) => check(e.target.checked)} />I
                understand this cannot be undone.
              </label>
              <p>Confirm within {seconds} seconds.</p>
            </>
          )}
          {status && (
            <p role="alert" className="error">
              {status}
            </p>
          )}
          <div className="bar">
            <button type="button" className="pill" onClick={cancel}>
              Cancel
            </button>
            <button
              className="pill danger"
              disabled={step === 4 && (!seconds || !yes || text !== "DELETE MY ACCOUNT")}
            >
              {
                [
                  "Continue",
                  "Verify identity",
                  "Send code",
                  "Verify code",
                  "Delete account permanently",
                ][step]
              }
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
