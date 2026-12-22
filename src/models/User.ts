import { Schema, models, model } from "mongoose";

const UserSchema = new Schema(
  {
    firstName: String,
    lastName: String,
    dateOfBirth: String,
    gender: String,
    phoneNumber: String,
    phoneVerifiedAt: Date,
    website: String,
    bio: String,
    country: String,
    state: String,
    city: String,
    avatarPublicId: String,
    googleEmail: String,
    googleAvatar: String,
    googleConnectedAt: Date,
    emailVerifiedAt: Date,
    lastLoginAt: Date,
    passwordChangedAt: Date,
    accountStatus: { type: String, enum: ["active", "suspended", "pendingDeletion"], default: "active" },
    travelPreferences: Schema.Types.Mixed,
    notificationPreferences: Schema.Types.Mixed,
    appearancePreferences: Schema.Types.Mixed,
    privacyPreferences: Schema.Types.Mixed,
    searchHistory: [String],
    recentPlaces: [String],
    twoFactor: { type: String, enum: ["email", "totp", ""], default: "" },
    totpSecret: { type: String, select: false },
    lastTotpStep: { type: Number, select: false },
    recoveryHashes: { type: [String], select: false },
    role: { type: String, enum: ["user", "admin"], default: "user", required: true },
    username: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: false,
      select: false,
      default: undefined,
    },

    resetPasswordToken: {
      type: String,
      default: undefined,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      default: undefined,
      select: false,
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },

    avatar: {
      type: String,
      default: "",
    },

    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

UserSchema.index({ role: 1 }, { unique: true, partialFilterExpression: { role: "admin" } });
const User = models.User || model("User", UserSchema);

export default User;
