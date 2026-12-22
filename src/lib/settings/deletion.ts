import { z } from "zod";
import { reasons } from "@/features/settings/config";
import mongoose from "mongoose";
import { after } from "next/server";
import { cookies } from "next/headers";
import { Challenge, Session, Activity, Cleanup, Support } from "@/models/Account";
import OTP from "@/models/OTP";
import User from "@/models/User";
import { ensure, notify } from "@/lib/auth/mail";
import { scope, take, put, sendCode, limit } from "@/lib/auth/verification";
import { identify, tokenCode, type Input } from "./security";
import type { Current } from "./data";
import { flush } from "./media";
import { activity } from "@/lib/auth/session";
export async function deletion(a: Current, action: string, b: Input) {
  const { id, sid, user: u } = a;
  const key = (purpose: string) => scope(id, sid, "delete-" + purpose);
  const cancel = () => Challenge.deleteMany({ userId: id, sid, purpose: /^delete-/ });
  if (action === "request") {
    await limit("delete-start:" + id, 5, 1800);
    await cancel();
    await put(key("request"), u.email, "", 900);
    await activity(id, "Account deletion requested");
    await notify(
      u.email,
      u.name,
      "Account deletion request",
      "A permanent deletion was started. No data has been removed.",
    );
  } else if (action === "cancel") {
    await cancel();
    await notify(u.email, u.name, "Deletion cancelled", "Your account remains active.");
  } else if (action === "verify-identity") {
    await identify(a, b, !(await User.exists({ _id: id, password: { $type: "string" } })));
    ensure((await take(key("request"))) === u.email, "Start again.");
    const reason = z
      .enum(["", ...reasons])
      .optional()
      .parse(b.reason);
    const feedback = z.string().trim().max(500).optional().parse(b.feedback);
    if (reason || feedback) await put(key("feedback"), JSON.stringify({ reason, feedback }), "", 600);
    await put(key("identified"), u.email, "", 600);
  } else if (action === "send-otp") {
    ensure(
      await Challenge.exists({ ...key("identified"), value: u.email, expiresAt: { $gt: new Date() } }),
      "Verify your identity first.",
      403,
    );
    await sendCode(key("code"), u.email, u.name, "Permanent account deletion", u.email);
  } else if (action === "verify-otp") {
    ensure((await take(key("code"), tokenCode(b.code))) === u.email, "Account changed.", 403);
    ensure((await take(key("identified"))) === u.email, "Identity verification expired.", 403);
    await put(key("confirmed"), u.email, "", 180);
  } else if (action === "confirm") {
    ensure(
      b.confirmation === "DELETE MY ACCOUNT" && b.confirm === true,
      "Explicit confirmation required.",
    );
    ensure((await take(key("confirmed"))) === u.email, "Verification expired.", 403);
    const remove = async (session?: mongoose.ClientSession) => {
      const options = { session };
      if (u.avatarPublicId)
        await Cleanup.updateOne(
          { publicId: u.avatarPublicId },
          { $setOnInsert: { publicId: u.avatarPublicId } },
          { ...options, upsert: true },
        );
      const feedback = await Challenge.findOne(
        { ...key("feedback"), expiresAt: { $gt: new Date() } },
        null,
        options,
      );
      if (feedback)
        await mongoose.connection
          .collection("exitfeedback")
          .insertOne(
            { ...JSON.parse(feedback.value), expiresAt: new Date(Date.now() + 30 * 86400000) },
            options,
          );
      const removed = await User.deleteOne({ _id: id, email: u.email }, options);
      ensure(removed.deletedCount, "Account changed. Start again.", 409);
      for (const model of [Session, Activity, Support, Challenge])
        await model.deleteMany({ userId: id }, options);
      await OTP.deleteMany({ email: u.email }, options);
    };
    await mongoose.connection
      .collection("exitfeedback")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    const server = await mongoose.connection.db!.admin().command({ hello: 1 });
    if (server.setName || server.msg === "isdbgrid")
      await mongoose.connection.transaction((session) => remove(session));
    else await remove();
    const jar = await cookies();
    for (const name of ["authToken", "loginChallenge", "google_oauth_state", "wanderAdmin"])
      jar.delete(name);
    await notify(
      u.email,
      u.name,
      "Account deleted",
      "Your WanderTrek account has been permanently removed.",
    );
    after(flush);
    return { deleted: true };
  } else ensure(false, "Unknown action.", 404);
  return { ok: true };
}
