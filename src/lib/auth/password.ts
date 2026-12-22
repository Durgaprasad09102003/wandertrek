import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { password } from "@/features/settings/schema";
import { activity } from "./session";
import { Session, Challenge } from "@/models/Account";
import User from "@/models/User";
import { ensure, notify } from "./mail";
export async function updatePassword(
  id: string,
  value: unknown,
  confirm: unknown,
  guards: Record<string, unknown>,
) {
  const plain = password.parse(value);
  ensure(plain === confirm, "Passwords must match.");
  const hash = await bcrypt.hash(plain, 12);
  const user = await User.findOneAndUpdate(
    { _id: id, ...guards },
    {
      $set: { password: hash, passwordChangedAt: new Date() },
      $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
    },
    { returnDocument: "after" },
  );
  ensure(user, "Request expired. Start again.", 403);
  await Promise.all([
    Session.deleteMany({ userId: id }),
    Challenge.deleteMany({ userId: id }),
    activity(id, "Password changed"),
    notify(
      user.email,
      user.name,
      "Password changed",
      "Your password changed. Sign in again on all devices.",
    ),
  ]);
}
export function randomToken() {
  return randomBytes(32).toString("hex");
}
