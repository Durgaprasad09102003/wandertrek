import { forms, type AccountData, type Values } from "@/features/settings/config";
import User from "@/models/User";
import { account } from "@/lib/auth/session";
import { ensure } from "@/lib/auth/mail";
export type Current = NonNullable<Awaited<ReturnType<typeof account>>>;
export async function snapshot(a: Current): Promise<AccountData> {
  const { id, user: u, session } = a;
  const profile: Values = Object.fromEntries(forms.profile.map((f) => [f.key, u[f.key] || ""]));
  return {
    id,
    name: u.name,
    username: u.username || "",
    email: u.email,
    avatar: u.avatar || "",
    phoneNumber: u.phoneNumber || "",
    phoneVerifiedAt: u.phoneVerifiedAt?.toISOString(),
    role: u.role,
    createdAt: u.createdAt?.toISOString() || "",
    lastLoginAt: u.lastLoginAt?.toISOString() || "",
    isVerified: u.isVerified,
    accountStatus: u.accountStatus,
    hasPassword: Boolean(await User.exists({ _id: id, password: { $type: "string", $ne: "" } })),
    google: Boolean(u.googleId),
    googleEmail: u.googleEmail || "",
    googleAvatar: u.googleAvatar || "",
    googleConnectedAt: u.googleConnectedAt?.toISOString() || "",
    twoFactor: u.twoFactor || "",
    profile,
    travelPreferences: u.travelPreferences || {},
    notificationPreferences: u.notificationPreferences || {},
    privacyPreferences: u.privacyPreferences || {},
    appearancePreferences: u.appearancePreferences || {},
    recentGoogle: Boolean(session.googleAt && Date.now() - session.googleAt.getTime() < 300000),
    searchHistory: u.searchHistory || [],
    recentPlaces: u.recentPlaces || [],
  };
}
export async function requireCurrent() {
  const a = await account();
  ensure(a, "Sign in again.", 401);
  return a;
}
