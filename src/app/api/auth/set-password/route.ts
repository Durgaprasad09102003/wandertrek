import { isDatabaseUnavailable, unavailableResponse } from "@/lib/database-errors";
import { account } from "@/lib/auth/session";
import { updatePassword } from "@/lib/auth/password";
import { digest, limit } from "@/lib/auth/verification";
import { ensure, Issue } from "@/lib/auth/mail";
import User from "@/models/User";
import connectDB from "@/lib/mongodb";
export async function POST(req: Request) {
  try {
    const { token, password, confirmPassword } = await req.json();
    await connectDB();
    if (token) {
      ensure(typeof token === "string" && token.length === 64, "Invalid reset link.");
      const guard = { resetPasswordToken: digest(token), resetPasswordExpires: { $gt: new Date() } };
      const user = await User.findOne(guard);
      ensure(user, "Invalid or expired reset link.", 403);
      await limit("reset-confirm:" + user.id);
      await updatePassword(user.id, password, confirmPassword, guard);
    } else {
      const a = await account();
      ensure(
        a &&
          a.session.googleAt &&
          Date.now() - a.session.googleAt.getTime() < 300000 &&
          !a.user.twoFactor,
        "Verify your identity in Settings first.",
        403,
      );
      await updatePassword(a.id, password, confirmPassword, { password: { $exists: false } });
    }
    return Response.json({ message: "Password updated. Sign in again." });
  } catch (e) {
    if (isDatabaseUnavailable(e)) return unavailableResponse();
    return Response.json(
      { message: e instanceof Issue ? e.message : "Check the password requirements." },
      { status: 400 },
    );
  }
}
