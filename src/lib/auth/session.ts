import { finishGoogleLink } from "./google/accounts";
import "server-only";
import { cookies, headers } from "next/headers";
import { randomBytes } from "node:crypto";
import { cache } from "react";
import User from "@/models/User";
import { Activity, Challenge, Session } from "@/models/Account";
import connectDB from "@/lib/mongodb";
import { createToken, verifyToken } from "@/lib/auth/jwt";
import { digest, factor, future, scope, sendCode, put, take } from "./verification";
import { ensure, notify } from "./mail";
export const cookieOptions = {
  path: "/",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
};
export async function device() {
  const ua = (await headers()).get("user-agent") || "";
  const browser = /Edg/.test(ua)
    ? "Edge"
    : /Firefox/.test(ua)
      ? "Firefox"
      : /Chrome/.test(ua)
        ? "Chrome"
        : /Safari/.test(ua)
          ? "Safari"
          : "Browser";
  const os = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad/.test(ua)
      ? "iOS"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "Unknown device";
  return browser + " · " + os;
}
export async function activity(userId: string, event: string) {
  await Activity.create({ userId, event, device: await device() });
}
export const account = cache(async () => {
  const token = (await cookies()).get("authToken")?.value;
  const claims = token ? verifyToken(token) : null;
  if (!claims?.jti) return null;
  await connectDB();
  const sid = claims.jti,
    id = claims.userId;
  const session = await Session.findOne({ _id: sid, userId: id, expiresAt: { $gt: new Date() } });
  if (!session) return null;
  const user = await User.findOne({
    _id: id,
    isVerified: true,
    accountStatus: { $nin: ["suspended", "pendingDeletion"] },
  });
  if (!user || user.passwordChangedAt > session.createdAt) return null;
  if (Date.now() - session.lastActive.getTime() > 60000)
    await Session.updateOne({ _id: sid }, { $set: { lastActive: new Date() } });
  return { user, session, id, sid, admin: claims.role === "admin" && user.role === "admin" };
});
export async function signOut() {
  const current = await account();
  if (current) await Session.deleteOne({ _id: current.sid });
  const jar = await cookies();
  jar.delete("authToken");
  jar.delete("loginChallenge");
}
export async function startLogin(id: string, method: string, confirmed = false) {
  const user = await User.findById(id).select("+password");
  ensure(user?.isVerified && (user.accountStatus ?? "active") === "active", "Account unavailable", 403);
  const jar = await cookies();
  if (user.twoFactor && !confirmed) {
    await Session.deleteOne({ _id: (await account())?.sid || null });
    jar.delete("authToken");
    const nonce = randomBytes(32).toString("hex"),
      sid = digest(nonce);
    await put(scope(id, sid, "login"), method);
    if (user.twoFactor === "email")
      await sendCode(scope(id, sid, "login-code"), user.email, user.name, "Sign-in confirmation");
    jar.set("loginChallenge", nonce, { ...cookieOptions, maxAge: 300 });
    return "challenge";
  }
  if (method.startsWith("link:")) {
    await finishGoogleLink(id, method.slice(5));
    method = "password";
  }
  const admin = user.role === "admin";
  ensure(!admin || method === "password", "Use your admin password.", 403);
  jar.delete("googleSetup");
  if (method === "google" && !user.password) {
    const nonce = randomBytes(32).toString("hex");
    await put(scope(id, digest(nonce), "google-setup"), user.googleId);
    jar.delete("authToken");
    jar.delete("loginChallenge");
    jar.set("googleSetup", nonce, { ...cookieOptions, maxAge: 300 });
    return "setup";
  }
  const seconds = admin ? 14400 : 604800;
  const label = await device();
  const known = await Session.exists({ userId: id, device: label });
  const session = await Session.create({
    userId: id,
    device: label,
    method,
    lastActive: new Date(),
    expiresAt: future(seconds),
    googleAt: method === "google" ? new Date() : undefined,
  });
  await User.updateOne({ _id: id }, { $set: { lastLoginAt: new Date() } });
  await activity(id, known ? "Successful login" : "New device login");
  if (!known && user.lastLoginAt)
    await notify(
      user.email,
      user.name,
      "New device login",
      "Your account was accessed using " + label + ".",
    );
  const role = admin ? "admin" : "user";
  jar.set("authToken", createToken(id, role, String(session._id)), {
    ...cookieOptions,
    maxAge: seconds,
  });
  jar.delete("loginChallenge");
  return role;
}
export async function finishLogin(code: string) {
  await connectDB();
  const nonce = (await cookies()).get("loginChallenge")?.value;
  ensure(nonce, "Sign in again.", 401);
  const sid = digest(nonce),
    row = await Challenge.findOne({ sid, purpose: "login", expiresAt: { $gt: new Date() } });
  ensure(row, "Sign in again.", 401);
  await factor(row.userId, sid, "login-code", code);
  const method = await take(scope(row.userId, sid, "login"));
  return startLogin(row.userId, method, true);
}
