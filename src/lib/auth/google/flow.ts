import "server-only";
import { cookies } from "next/headers";
import { account, startLogin } from "../session";
import { scope, take } from "../verification";
import connectDB from "@/lib/mongodb";
import { Session } from "@/models/Account";
import { googleIdentity, stateCookie } from "./provider";
import { attachGoogle, findOrCreateGoogleUser } from "./accounts";
import { GoogleError, type GoogleReason } from "./errors";

export async function finishGoogle(params: URLSearchParams) {
  const jar = await cookies();
  const expected = jar.get(stateCookie)?.value,
    state = params.get("state"),
    code = params.get("code");
  let stage: GoogleReason = "google_state";
  const settings = expected?.startsWith("settings-");
  try {
    if (!expected || state !== expected) throw new GoogleError("google_state");
    jar.delete(stateCookie);
    if (params.get("error") === "access_denied") throw new GoogleError("google_cancelled");
    if (!code) throw new GoogleError("google_exchange");
    stage = "google_exchange";
    const identity = await googleIdentity(code);
    stage = "google_database";
    await connectDB();
    if (settings) {
      const a = await account();
      if (!a) throw new GoogleError("google_state");
      const intent = await take(scope(a.id, a.sid, "oauth"), state);
      if (intent === "connect") await attachGoogle(a.id, identity);
      else if (a.user.googleId !== identity.sub) throw new GoogleError("google_identity");
      await Session.updateOne({ _id: a.sid, userId: a.id }, { $set: { googleAt: new Date() } });
      return "/settings/" + (intent === "connect" ? "connected-accounts" : intent) + "?verified=1";
    }
    const id = await findOrCreateGoogleUser(identity);
    if (!id) return "/login?error=link_google";
    stage = "google_session";
    const role = await startLogin(id, "google");
    if (role === "setup") return "/set-password";
    return role === "challenge" ? "/verify-login" : "/dashboard";
  } catch (error) {
    const reason =
      error instanceof GoogleError
        ? error.reason
        : (error as { code?: number })?.code === 11000
          ? "google_linked"
          : stage;
    console.warn("[Google sign-in]", reason);
    return (settings ? "/settings/connected-accounts" : "/login") + "?error=" + reason;
  }
}
