import "server-only";
import { OAuth2Client } from "google-auth-library";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { GoogleError } from "./errors";
export const stateCookie = "google_oauth_state";
export function configuration() {
  const app = process.env.APP_URL?.trim() || process.env.NEXTAUTH_URL?.trim();
  const id = process.env.GOOGLE_CLIENT_ID?.trim(),
    secret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!app || !id || !secret) throw new GoogleError("google_config");
  const origin = new URL(app).origin;
  const callback = new URL(
    process.env.GOOGLE_REDIRECT_URI?.trim() || "/api/auth/google/callback",
    origin,
  );
  if (
    callback.origin !== origin ||
    callback.pathname !== "/api/auth/google/callback" ||
    callback.search ||
    callback.hash
  )
    throw new GoogleError("google_config");
  return { origin, id, client: new OAuth2Client(id, secret, callback.href) };
}
export function newState(settings = false) {
  return (settings ? "settings-" : "") + randomBytes(32).toString("hex");
}
export async function beginGoogle(state: string, reauth = false) {
  const { origin, client } = configuration();
  const url = new URL(
    client.generateAuthUrl({
      access_type: "online",
      scope: ["openid", "email", "profile"],
      state,
      prompt: "select_account",
    }),
  );
  if (reauth) url.searchParams.set("max_age", "0");
  const jar = await cookies();
  jar.set(stateCookie, state, {
    httpOnly: true,
    secure: origin.startsWith("https:"),
    path: "/",
    sameSite: "lax",
    maxAge: state.startsWith("settings-") ? 300 : 600,
  });
  return url.href;
}
export async function googleIdentity(code: string) {
  const { client, id } = configuration();
  const { tokens } = await client.getToken(code).catch((err: unknown) => {
    const type = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
    throw new GoogleError(
      type === "invalid_client" || type === "redirect_uri_mismatch"
        ? "google_config"
        : "google_exchange",
    );
  });
  if (!tokens.id_token) throw new GoogleError("google_identity");
  const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: id }).catch(() => {
    throw new GoogleError("google_identity");
  });
  const payload = ticket.getPayload();
  if (!payload?.sub || payload.email_verified !== true || !payload.email)
    throw new GoogleError("google_identity");
  return {
    sub: payload.sub,
    email: payload.email.trim().toLowerCase(),
    name: payload.name?.trim(),
    picture: payload.picture,
  };
}
export type GoogleIdentity = Awaited<ReturnType<typeof googleIdentity>>;
