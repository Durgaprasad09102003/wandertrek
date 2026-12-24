import { startLogin } from "@/lib/auth/session";
import { ZodError } from "zod";
import { isDatabaseUnavailable, unavailableResponse } from "@/lib/database-errors";
import { cookies } from "next/headers";
import { Challenge } from "@/models/Account";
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
      const jar = await cookies();
      const nonce = jar.get("googleSetup")?.value;
      const expired = "Password setup expired. Sign in with Google again.";
      ensure(nonce, expired, 403);
      const setup = await Challenge.findOne({
        sid: digest(nonce),
        purpose: "google-setup",
        expiresAt: { $gt: new Date() },
      });
      ensure(setup, expired, 403);
      await limit("google-setup:" + setup.userId);
      await updatePassword(String(setup.userId), password, confirmPassword, {
        password: { $in: [null, ""] },
        googleId: setup.value,
        isVerified: true,
        role: "user",
        accountStatus: { $nin: ["suspended", "pendingDeletion"] },
      });
      jar.delete("googleSetup");
      // Google setup is issued only after any required second factor succeeds.
      const role = await startLogin(String(setup.userId), "google", true);
      ensure(role === "user", "Password saved. Sign in with Google to continue.", 403);
      return Response.json({ message: "Password created." });
    }
    return Response.json({ message: "Password updated. Sign in again." });
  } catch (e) {
    if (isDatabaseUnavailable(e)) return unavailableResponse();
    if (e instanceof ZodError)
      return Response.json({ message: e.issues.map((issue) => issue.message).join(" ") }, { status: 400 });
    return Response.json(
      { message: e instanceof Issue ? e.message : "Unable to finish password setup. Please try again." },
      { status: 400 },
    );
  }
}
