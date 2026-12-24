import type { Library } from "./registry";
/** Serialize saves in one tab. The server also checks the revision across devices. */
export class AccountSync {
  private queue = Promise.resolve();
  private revision = 0;
  private owner = "";
  open(owner: string, revision: number) {
    this.owner = owner;
    this.revision = revision;
  }
  save(
    data: { favorites: number[]; library: Library },
    status: (message: string) => void,
  ) {
    const owner = this.owner;
    this.queue = this.queue.then(async () => {
      if (!owner || owner !== this.owner) return;
      try {
        const body = JSON.stringify(data);
        const r = await fetch("/api/trekkit", {
          method: "PUT",
          body,
          headers: {
            "Content-Type": "application/json",
            "X-Trek-Owner": owner,
            "If-Match": String(this.revision),
          },
          keepalive: new Blob([body]).size < 60000,
        });
        if (r.ok) {
          this.revision++;
          status("Saved to account");
        } else
          status(
            r.status === 409
              ? "Newer account data exists. Export your changes before reloading."
              : r.status === 413
                ? "Storage limit reached. Export your work and remove older plans."
                : "Could not save. Check sign-in and try again.",
          );
      } catch {
        status("Offline · changes have not synced");
      }
    });
  }
}
