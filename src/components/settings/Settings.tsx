"use client";
import { useRouter } from "next/navigation";
import { useState, useRef } from "react";
import { pages, sections, type AccountData, type Page } from "@/features/settings/config";
import { Export, request, useList, type Run, type Props } from "./shared";
import { supportCategories } from "@/features/settings/config";
import Avatar from "./Avatar";
import Preferences from "./Preferences";
import { Account, Connected } from "./Account";
import Delete from "./Delete";
import Security from "./Security";

function Support({ run, version }: { run: Run; version: string }) {
  const list = useList("support/my-requests");
  return (
    <>
      <div className="panel">
        <h3>Help centre</h3>
        <details>
          <summary>How do I recover access?</summary>Use Forgot password on the login page. If you lost
          access to your inbox, contact support. We cannot bypass identity verification.
        </details>
        <details>
          <summary>How do I report inaccurate travel information?</summary>Choose Incorrect destination
          below and include the place URL and a reliable source.
        </details>
        <details>
          <summary>Privacy policy</summary>WanderTrek stores your account, preferences, security events
          and support requests to provide the service. Optional history is off by default. Security
          events expire after 90 days. Account deletion removes personal records and queues uploaded
          avatar cleanup. Optional exit feedback is kept separately for 30 days. Transactional emails
          already sent cannot be recalled.
        </details>
        <details>
          <summary>Terms and conditions</summary>Keep your credentials private. Use only photos you are
          entitled to upload. Trip costs are estimates. Verify local conditions and official guidance
          before travelling.
        </details>
        <p className="muted mt-4">WanderTrek v{version}</p>
      </div>
      <form
        className="panel grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget,
            body = new FormData(form);
          void run(async () => {
            await request("support", body);
            form.reset();
            list.reload();
          }, "Support request submitted");
        }}
      >
        <h3>Contact support</h3>
        <label>
          Subject
          <input name="subject" required maxLength={180} />
        </label>
        <label>
          Category
          <select name="category">
            {supportCategories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Description
          <textarea rows={5} name="description" required maxLength={5000} />
        </label>
        <label>
          Screenshot (optional, up to 5 MB)
          <input name="file" type="file" accept="image/png,image/webp,image/jpeg" />
        </label>
        <button className="pill primary">Send request</button>
      </form>
      <div className="panel">
        <h3>My requests</h3>
        {list.error || (!list.items.length && "No requests yet.")}
        {list.items.map((i) => (
          <p key={i._id}>
            {i.subject} · {i.status}
          </p>
        ))}
      </div>
    </>
  );
}
function Privacy(props: Props) {
  const { user, run } = props;
  return (
    <div className="panel">
      <h3>Personal data</h3>
      <Export {...props} />
      {["search", "views"].map((kind) => {
        const list = kind === "search" ? user.searchHistory : user.recentPlaces;
        return (
          <div key={kind} className="mt-5">
            <strong>{kind === "search" ? "Recent searches" : "Recently viewed"}</strong>
            <p className="muted">{list.join(" · ") || "Nothing stored"}</p>
            {list.length > 0 && (
              <button
                className="pill mt-2"
                onClick={() =>
                  run(
                    () => request("history?kind=" + kind, undefined, "DELETE"),
                    "History cleared",
                    true,
                  )
                }
              >
                Clear {kind}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
export default function Settings({
  user,
  page,
  version,
  notice,
}: {
  user: AccountData;
  page: Page;
  version: string;
  notice: string;
}) {
  const router = useRouter();
  const [message, set] = useState(notice),
    [busy, wait] = useState(false),
    [failed, fail] = useState(false);
  const pending = useRef(false);
  const run: Run = async (job, success = "", refresh = false) => {
    if (pending.current) return;
    pending.current = true;
    wait(true);
    fail(false);
    set("");
    try {
      await job();
      set(success);
      if (refresh) router.refresh();
    } catch (e) {
      fail(true);
      set((e as Error).message);
    } finally {
      pending.current = false;
      wait(false);
    }
  };
  const props = { user, page, run };
  return (
    <>
      <h2 className="mb-4">{pages[page]}</h2>
      {(busy || message) && (
        <div
          role="status"
          className={
            "sticky top-3 z-30 mb-4 rounded-xl p-4 shadow-lg " +
            (failed ? "error" : "bg-emerald-800 text-white")
          }
        >
          {busy ? "Working…" : message}
        </div>
      )}
      <fieldset disabled={busy} className="min-w-0">
        {page === "profile" && <Avatar {...props} />}
        {sections[page] && <Preferences {...props} />}
        {page === "account" && <Account {...props} />}
        {page === "security" && <Security {...props} />}
        {page === "connected-accounts" && <Connected {...props} />}
        {page === "support" && <Support run={run} version={version} />}
        {page === "privacy" && <Privacy {...props} />}
        {page === "delete-account" && <Delete {...props} />}
      </fieldset>
    </>
  );
}
