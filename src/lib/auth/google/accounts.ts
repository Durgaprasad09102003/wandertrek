import "server-only";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import User from "@/models/User";
import { Activity, Challenge } from "@/models/Account";
import { digest, put, scope, take } from "../verification";
import { GoogleError } from "./errors";
import type { GoogleIdentity } from "./provider";

const pendingCookie = "wanderGoogleLink";
function fields(identity: GoogleIdentity) {
  return {
    googleId: identity.sub,
    googleEmail: identity.email,
    googleAvatar: identity.picture,
    googleConnectedAt: new Date(),
  };
}
export async function attachGoogle(id: string, identity: GoogleIdentity, matchingEmail = false) {
  if (
    await User.exists({ _id: { $ne: id }, $or: [{ googleId: identity.sub }, { email: identity.email }] })
  )
    throw new GoogleError("google_linked");
  const result = await User.updateOne(
    {
      _id: id,
      role: { $ne: "admin" },
      isVerified: true,
      accountStatus: { $nin: ["suspended", "pendingDeletion"] },
      googleId: null,
      ...(matchingEmail ? { email: identity.email } : {}),
    },
    { $set: fields(identity) },
  );
  if (!result.modifiedCount) throw new GoogleError("google_linked");
  await Activity.create({ userId: id, event: "Google account connected" });
}
export async function findOrCreateGoogleUser(identity: GoogleIdentity) {
  const linked = await User.findOne({ googleId: identity.sub });
  if (linked) {
    if (linked.role === "admin") throw new GoogleError("google_admin");
    if (!linked.isVerified) throw new GoogleError("google_unverified");
    if (linked.accountStatus && linked.accountStatus !== "active")
      throw new GoogleError("google_inactive");
    // Older Google registrations only stored googleId and avatar.
    if (!linked.googleEmail || linked.googleEmail !== identity.email)
      await User.updateOne(
        { _id: linked._id, googleId: identity.sub },
        { $set: { googleEmail: identity.email, googleAvatar: identity.picture } },
      );
    return String(linked._id);
  }
  const existing = await User.findOne({ email: identity.email });
  if (existing) {
    if (existing.role === "admin") throw new GoogleError("google_admin");
    if (existing.googleId) throw new GoogleError("google_linked");
    if (!existing.isVerified) throw new GoogleError("google_unverified");
    if (existing.accountStatus && existing.accountStatus !== "active")
      throw new GoogleError("google_inactive");
    const proof = randomBytes(32).toString("hex");
    await put(scope(String(existing._id), digest(proof), "google-link"), JSON.stringify(identity));
    (await cookies()).set(pendingCookie, proof, {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 300,
    });
    return null;
  }
  const user = await User.create({
    ...fields(identity),
    email: identity.email,
    name: identity.name || identity.email.split("@")[0],
    avatar: identity.picture,
    role: "user",
    isVerified: true,
    emailVerifiedAt: new Date(),
  });
  return String(user._id);
}
export async function pendingGoogleLink() {
  const proof = (await cookies()).get(pendingCookie)?.value;
  if (!proof) return null;
  const sid = digest(proof);
  const row = await Challenge.findOne({ purpose: "google-link", sid, expiresAt: { $gt: new Date() } });
  if (!row) return null;
  return { id: String(row.userId), sid, email: (JSON.parse(row.value) as GoogleIdentity).email };
}
export async function finishGoogleLink(id: string, proofId: string) {
  const value = await take(scope(id, proofId, "google-link"));
  await attachGoogle(id, JSON.parse(value), true);
  (await cookies()).delete(pendingCookie);
}
