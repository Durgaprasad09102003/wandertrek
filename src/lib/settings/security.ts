import { randomBytes } from "node:crypto";
import { Secret } from "otpauth";
import QRCode from "qrcode";
import bcrypt from "bcryptjs";
import { z } from "zod";
import User from "@/models/User";
import { Challenge, Session } from "@/models/Account";
import {
  digest,
  factor,
  limit,
  scope,
  put,
  take,
  sendCode,
  seal,
  totp,
  verifyTotp,
} from "@/lib/auth/verification";
import { ensure, notify } from "@/lib/auth/mail";
import { activity } from "@/lib/auth/session";
import type { Current } from "./data";
import { updatePassword } from "@/lib/auth/password";

import { beginGoogle, newState } from "@/lib/auth/google/provider";

export type Input = Record<string, unknown>;
export const tokenCode = (value: unknown) => z.string().trim().min(1).max(64).parse(value);
export async function identify(a: Current, input: Input, googleRequired = false) {
  const { user, id, sid, session } = a;
  await limit("identity:" + id, 8);
  const credential = await User.findById(id).select("+password");
  if (credential?.password && !googleRequired) {
    ensure(
      typeof input.password === "string" &&
        input.password.length <= 128 &&
        (await bcrypt.compare(input.password, credential.password)),
      "Incorrect current password.",
      403,
    );
  } else
    ensure(
      user.googleId && session.googleAt && Date.now() - session.googleAt.getTime() < 300000,
      "Verify your Google account first.",
      403,
    );
  if (user.twoFactor) await factor(id, sid, "sensitive", tokenCode(input.factor));
  return credential?.password;
}
export async function security(a: Current, path: string, b: Input) {
  const { id, user: u, sid } = a;
  const key = (p: string) => scope(id, sid, p);
  const alert = async (title: string) =>
    Promise.all([
      activity(id, title),
      notify(u.email, u.name, title, title + ". Review your account security in Settings."),
    ]);
  if (path === "factor/send") {
    ensure(u.twoFactor === "email", "Email verification is not enabled.");
    await sendCode(key("sensitive"), u.email, u.name, "Confirm a security change");
    return { sent: true };
  }
  if (path === "password/change" || path === "password/set") {
    const old = await identify(a, b);
    ensure(Boolean(old) === (path === "password/change"), "Choose the correct password action.");
    await updatePassword(id, b.newPassword, b.confirmPassword, { password: old || { $exists: false } });
    return { logout: true };
  }
  if (path === "email/request-change") {
    const next = z.email().max(254).parse(b.email).toLowerCase();
    await identify(a, b);
    ensure(!(await User.exists({ email: next })), "This address cannot be used.");
    await Challenge.deleteMany({ userId: id, purpose: "email-new" });
    await sendCode(
      key("email-old"),
      u.email,
      u.name,
      "Confirm email change",
      JSON.stringify([u.email, next]),
    );
    return { sent: true };
  }
  if (path === "email/verify-current") {
    const pair = await take(key("email-old"), tokenCode(b.code));
    const [, next] = JSON.parse(pair);
    await sendCode(key("email-new"), next, u.name, "Verify your new email", pair);
    return { sent: true };
  }
  if (path === "email/verify-new") {
    const [old, next] = JSON.parse(await take(key("email-new"), tokenCode(b.code)));
    const result = await User.updateOne(
      { _id: id, email: old },
      {
        $set: { email: next, isVerified: true, emailVerifiedAt: new Date() },
        $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
      },
    );
    ensure(result.modifiedCount, "Email change expired.");
    await Promise.all([
      activity(id, "Email changed"),
      notify(old, u.name, "Email changed", "Your WanderTrek sign-in email was changed."),
      notify(next, u.name, "Email changed", "Your new address is verified."),
      Session.deleteMany({ userId: id, _id: { $ne: sid } }),
      Challenge.deleteMany({ userId: id }),
    ]);
    return { ok: true };
  }
  if (path === "2fa/setup") {
    await identify(a, b);
    ensure(!u.twoFactor, "Disable the current method first.");
    if (b.method === "email") {
      await sendCode(key("setup"), u.email, u.name, "Enable two-factor authentication", "email");
      return { sent: true };
    }
    ensure(b.method === "totp", "Choose an authentication method.");
    const secret = seal(new Secret({ size: 20 }).base32);
    await put(key("setup"), secret);
    return { qr: await QRCode.toDataURL(totp(u.email, secret).toString()) };
  }
  if (path === "2fa/verify" || path === "2fa/regenerate") {
    const codes = Array.from({ length: 8 }, () => randomBytes(9).toString("hex"));
    const values: Input = { recoveryHashes: codes.map(digest) };
    if (path === "2fa/verify") {
      ensure(!u.twoFactor, "Already enabled.");
      const setup = await Challenge.findOne(key("setup"));
      ensure(setup, "Start setup first.");
      const code = tokenCode(b.code);
      if (setup.value === "email") {
        await take(key("setup"), code);
        values.twoFactor = "email";
      } else {
        await limit("setup:" + id);
        await verifyTotp(id, u.email, setup.value, code);
        values.totpSecret = await take(key("setup"));
        values.twoFactor = "totp";
      }
    } else {
      ensure(u.twoFactor, "Enable two-factor authentication first.");
      await identify(a, b);
    }
    await User.updateOne({ _id: id }, { $set: values });
    await Session.deleteMany({ userId: id, _id: { $ne: sid } });
    await alert("Two-factor authentication updated");
    return { codes };
  }
  if (path === "2fa/disable") {
    ensure(u.twoFactor, "Already disabled.");
    await identify(a, b);
    await User.updateOne(
      { _id: id },
      { $set: { twoFactor: "" }, $unset: { totpSecret: 1, recoveryHashes: 1, lastTotpStep: 1 } },
    );
    await Challenge.deleteMany({ userId: id });
    await alert("Two-factor authentication disabled");
    return { ok: true };
  }
  if (path === "connected-accounts/google/connect" || path === "google/reauth") {
    const intent =
      path === "google/reauth"
        ? z
            .enum(["account", "security", "delete-account", "privacy", "connected-accounts"])
            .parse(b.section)
        : "connect";
    if (intent === "connect") {
      ensure(!u.googleId && !a.admin, "Google connection unavailable.");
      await identify(a, b);
    } else ensure(u.googleId, "Google is not connected.");
    const state = newState(true);
    await put(key("oauth"), intent, state);
    return { url: await beginGoogle(state, intent !== "connect") };
  }
  if (path === "connected-accounts/google/disconnect") {
    ensure(u.googleId && (await identify(a, b)), "Set a password before disconnecting Google.");
    await User.updateOne(
      { _id: id },
      {
        $unset: { googleId: 1, googleEmail: 1, googleAvatar: 1, googleConnectedAt: 1 },
        ...(!u.avatarPublicId ? { $set: { avatar: "" } } : {}),
      },
    );
    await Session.deleteMany({ userId: id, method: "google", _id: { $ne: sid } });
    await alert("Google account disconnected");
    return { ok: true };
  }
  return null;
}
