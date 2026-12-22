
import mongoose, { Schema, models, model } from "mongoose";

const OTPSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      index: true,
    },

    otpHash: {
      type: String,
      required: true,
    },

    purpose: {
      type: String,
      enum: ["register", "reset-password"],
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

const OTP =
  models.OTP || model("OTP", OTPSchema);

export default OTP;
