import { randomInt, randomBytes, createHmac, createCipheriv, createDecipheriv } from "node:crypto";
import { TOTP, Secret } from "otpauth";
import { Challenge, Throttle } from "@/models/Account";
import User from "@/models/User";
import { ensure, mail } from "./mail";

export const future = (seconds = 300) => new Date(Date.now() + seconds * 1000);
export function digest(value: string) {
  return createHmac("sha256", process.env.JWT_SECRET!)
    .update("settings:" + value)
    .digest("hex");
}
export async function limit(key: string, max = 5, seconds = 300) {
  const bucket = Math.floor(Date.now() / (seconds * 1000));
  const row = await Throttle.findOneAndUpdate(
    { _id: digest(key + ":" + bucket) },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: future(seconds * 2) } },
    { upsert: true, returnDocument: "after" },
  );
  ensure(row.count <= max, "Too many attempts. Try again later.", 429);
}
export function scope(userId: string, sid: string, purpose: string) {
  return { userId, sid, purpose };
}
export type Scope = ReturnType<typeof scope>;
export async function put(key: Scope, value = "", code = "", seconds = 300) {
  return Challenge.findOneAndUpdate(
    key,
    { $set: { value, digest: digest(code), attempts: 0, expiresAt: future(seconds) } },
    { upsert: true, returnDocument: "after" },
  );
}
export async function take(key: Scope, code = "") {
  const row = await Challenge.findOneAndDelete({
    ...key,
    digest: digest(code),
    expiresAt: { $gt: new Date() },
    attempts: { $lt: 5 },
  });
  if (!row) await Challenge.updateOne(key, { $inc: { attempts: 1 } });
  ensure(row, "Invalid or expired verification. Try again.", 403);
  return String(row.value || "");
}
export async function sendCode(key: Scope, to: string, name: string, title: string, value = "") {
  await limit(key.userId + key.purpose + ":mail", 5, 1800);
  const cooldown = digest("cooldown:" + key.userId + ":" + key.purpose);
  try {
    await Throttle.findOneAndUpdate(
      { _id: cooldown, expiresAt: { $lte: new Date() } },
      { $set: { expiresAt: future(60), count: 1 } },
      { upsert: true },
    );
  } catch (e) {
    if ((e as { code?: number }).code === 11000)
      ensure(false, "Wait 60 seconds before requesting another code.", 429);
    throw e;
  }
  const code = String(randomInt(100000, 1000000));
  const row = await put(key, value, code);
  try {
    await mail(
      to,
      name,
      title,
      "Your verification code is " +
        code +
        ". It expires in 5 minutes. This code authorizes only this request.",
    );
  } catch (error) {
    await Throttle.deleteOne({ _id: cooldown });
    await Challenge.deleteOne({ _id: row._id, digest: digest(code) });
    throw error;
  }
}
function encryptionKey() {
  const key = Buffer.from(process.env.SETTINGS_ENCRYPTION_KEY || "", "base64");
  ensure(key.length === 32, "Authenticator setup needs a server encryption key.", 503);
  return key;
}
export function seal(value: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64");
}
export function totp(email: string, encrypted: string) {
  const data = Buffer.from(encrypted, "base64"),
    decipher = createDecipheriv("aes-256-gcm", encryptionKey(), data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(12, 28));
  const secret = Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString();
  return new TOTP({ issuer: "WanderTrek", label: email, secret: Secret.fromBase32(secret) });
}
export async function verifyTotp(id: string, email: string, secret: string, code: string) {
  const t = totp(email, secret);
  const delta = t.validate({ token: code, window: 1 });
  ensure(delta !== null, "Invalid authenticator code.", 403);
  const step = t.counter() + delta;
  const result = await User.updateOne(
    { _id: id, $or: [{ lastTotpStep: { $lt: step } }, { lastTotpStep: { $exists: false } }] },
    { $set: { lastTotpStep: step } },
  );
  ensure(result.matchedCount, "Wait for the next authenticator code.", 403);
}
export async function factor(id: string, sid: string, purpose: string, code: string) {
  await limit(id + ":factor", 10);
  const user = await User.findById(id).select("+totpSecret");
  ensure(user, "Session expired", 401);
  if (!user.twoFactor) return;
  ensure(code, "Enter your second factor.", 403);
  if (code.length > 6) {
    const hash = digest(code.trim());
    const result = await User.updateOne(
      { _id: id, recoveryHashes: hash },
      { $pull: { recoveryHashes: hash } },
    );
    ensure(result.modifiedCount, "Invalid recovery code.", 403);
    return;
  }
  if (user.twoFactor === "email") await take(scope(id, sid, purpose), code);
  else await verifyTotp(id, user.email, user.totpSecret, code);
}
