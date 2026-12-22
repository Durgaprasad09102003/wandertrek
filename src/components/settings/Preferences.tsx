"use client";
import { useState, useEffect } from "react";
import { forms, sections, type Values } from "@/features/settings/config";
import { parseForm } from "@/features/settings/schema";
import { request, type Props } from "./shared";
import { z } from "zod";
function Username({ name, old }: { name: string; old: string }) {
  const [message, set] = useState("");
  useEffect(() => {
    let live = true;
    const id = setTimeout(() => {
      if (name && name !== old)
        request("username/check?username=" + encodeURIComponent(name))
          .then((r) => {
            if (live) set(r.available ? "Available" : "Already taken");
          })
          .catch((e) => {
            if (live) set(e.message);
          });
    }, 350);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [name, old]);
  return name && name !== old ? (
    <span className="muted" role="status">
      {message}
    </span>
  ) : null;
}
export default function Preferences({ user, page, run }: Props) {
  const key = sections[page],
    initial = user[key as keyof typeof user] as Values;
  const [draft, set] = useState(initial),
    [dirty, mark] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest("a") && !confirm("Discard unsaved changes?")) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
  useEffect(() => {
    if (page !== "appearance") return;
    const root = document.querySelector<HTMLElement>(".settings");
    if (root) root.dataset.theme = String(draft.theme || "System");
    return () => {
      if (root) root.dataset.theme = String(initial.theme || "System");
    };
  }, [page, draft.theme, initial.theme]);
  function change(values: Values) {
    set({ ...draft, ...values });
    mark(true);
  }
  return (
    <form
      className="panel"
      data-dirty={dirty}
      onSubmit={(e) => {
        e.preventDefault();
        void run(
          async () => {
            try {
              const unchanged = key === "profile" && draft.username === user.username;
              const clean = { ...draft };
              if (unchanged) delete clean.username;
              const body = parseForm(key, clean);
              if (unchanged) body.username = user.username;
              await request(page, body, "PATCH");
              mark(false);
              set(body);
            } catch (e) {
              if (e instanceof z.ZodError)
                throw Error(e.issues[0].path.join(" ") + ": " + e.issues[0].message);
              throw e;
            }
          },
          "Changes saved",
          true,
        );
      }}
    >
      {page === "notifications" && (
        <p className="muted mb-5">
          Security alerts and verification emails always stay on. These choices apply to optional updates
          when available.
        </p>
      )}
      {page === "privacy" && (
        <p className="muted mb-5">
          Your profile and contact details are private. Turning off history clears saved searches and
          views.
        </p>
      )}
      {page === "profile" && <h3>Personal information</h3>}
      <div className="gridform">
        {forms[key].map((f, i) => {
          const value = draft[f.key],
            text = typeof value === "string" ? value : "",
            selected = Array.isArray(value) ? value : [];
          const update = (v: string | boolean | string[]) => change({ [f.key]: v });
          const props = {
            value: text,
            onChange: (
              e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
            ) => update(e.target.value),
          };
          if (f.kind === "switch")
            return (
              <div className="wide" key={f.key}>
                {f.section !== forms[key][i - 1]?.section && <h3 className="mb-3">{f.section}</h3>}
                <div className="flex items-center justify-between gap-3 border-b rule pb-3">
                  <span>{f.label}</span>
                  <button
                    type="button"
                    className="switch"
                    role="switch"
                    aria-label={f.label}
                    aria-checked={!!value}
                    onClick={() => update(!value)}
                  />
                </div>
              </div>
            );
          if (f.kind === "multi")
            return (
              <fieldset className="wide" key={f.key}>
                <legend className="mb-3 font-semibold">{f.label}</legend>
                <div className="flex flex-wrap gap-2">
                  {f.options.map((option) => (
                    <button
                      key={option}
                      type="button"
                      className="pill"
                      aria-pressed={selected.includes(option)}
                      onClick={() =>
                        update(
                          selected.includes(option)
                            ? selected.filter((x) => x !== option)
                            : [...selected, option],
                        )
                      }
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </fieldset>
            );
          return (
            <label key={f.key} className={f.kind === "textarea" ? "wide" : ""}>
              {f.label}
              {f.kind === "select" ? (
                <select {...props}>
                  <option value="">
                    {f.key === "language"
                      ? "English (default)"
                      : f.key === "theme"
                        ? "System default"
                        : "Choose…"}
                  </option>
                  {f.options.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              ) : f.kind === "textarea" ? (
                <textarea rows={4} {...props} />
              ) : (
                <input
                  type={f.kind}
                  {...props}
                  step={f.kind === "number" ? "any" : undefined}
                  required={f.key === "name"}
                  placeholder={f.key === "timezone" ? "Asia/Kolkata" : undefined}
                />
              )}
              {f.key === "username" && <Username name={text} old={user.username} />}
            </label>
          );
        })}
      </div>
      <div className="bar">
        <button className="pill primary" disabled={!dirty}>
          {page === "travel-preferences" ? "Save preferences" : "Save changes"}
        </button>
        <button
          type="button"
          className="pill"
          onClick={() => {
            set(initial);
            mark(false);
          }}
        >
          Cancel
        </button>
        {page === "travel-preferences" && (
          <button
            className="pill"
            type="button"
            onClick={() => {
              set({});
              mark(true);
            }}
          >
            Reset preferences
          </button>
        )}
        {page === "notifications" && (
          <button
            className="pill"
            type="button"
            onClick={() =>
              run(
                async () => {
                  const off = {
                    ...draft,
                    ...Object.fromEntries(
                      forms[key].filter((f) => f.section === "Email").map((f) => [f.key, false]),
                    ),
                  };
                  await request(page, off, "PATCH");
                  set(off);
                  mark(false);
                },
                "Unsubscribed from optional email",
                true,
              )
            }
          >
            Unsubscribe from optional email
          </button>
        )}
      </div>
    </form>
  );
}
