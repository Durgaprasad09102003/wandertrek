import { Schema, model, models } from "mongoose";
const owner = { type: String, required: true, index: true };
const expiry = { type: Date, required: true, expires: 0 };
const session = new Schema(
  {
    userId: owner,
    device: String,
    method: String,
    lastActive: Date,
    expiresAt: expiry,
    googleAt: Date,
    verifiedAt: Date,
  },
  { timestamps: true },
);
export const Session = models.AccountSession || model("AccountSession", session);
const event = new Schema({
  userId: owner,
  event: String,
  device: String,
  createdAt: { type: Date, default: Date.now, expires: 7776000 },
});
export const Activity = models.LoginActivity || model("LoginActivity", event);
const challenge = new Schema(
  {
    userId: owner,
    sid: String,
    purpose: String,
    digest: String,
    attempts: { type: Number, default: 0 },
    value: String,
    expiresAt: expiry,
  },
  { timestamps: true },
);
challenge.index({ userId: 1, sid: 1, purpose: 1 }, { unique: true });
export const Challenge = models.VerificationRequest || model("VerificationRequest", challenge);
export const Throttle =
  models.AccountThrottle ||
  model("AccountThrottle", new Schema({ _id: String, count: Number, expiresAt: expiry }));
export const Support =
  models.SupportRequest ||
  model(
    "SupportRequest",
    new Schema(
      {
        userId: owner,
        subject: String,
        category: String,
        description: String,
        attachment: Buffer,
        mime: String,
        status: { type: String, default: "Open" },
      },
      { timestamps: true },
    ),
  );
export const Cleanup =
  models.MediaCleanup ||
  model("MediaCleanup", new Schema({ publicId: { type: String, unique: true } }, { timestamps: true }));
