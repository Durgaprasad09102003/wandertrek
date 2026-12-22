import User from "@/models/User";
import connectDB from "@/lib/mongodb";
import { digest, future, limit } from "@/lib/auth/verification";
import { randomToken } from "@/lib/auth/password";
import { notify } from "@/lib/auth/mail";
import { after } from "next/server";
export async function POST(req: Request) {
  const { email } = await req.json().catch(() => ({}));
  if (typeof email === "string" && email.length <= 254)
    after(async () => {
      try {
        await connectDB();
        const normalized = email.trim().toLowerCase();
        await limit("reset:" + normalized, 3, 900);
        const token = randomToken();
        const user = await User.findOneAndUpdate(
          { email: normalized, isVerified: true },
          { $set: { resetPasswordToken: digest(token), resetPasswordExpires: future(900) } },
        );
        if (user)
          await notify(
            user.email,
            user.name,
            "Reset your password",
            "This one-time link expires in 15 minutes.\n" +
              new URL("/set-password?token=" + token, process.env.APP_URL).href,
          );
      } catch {
        console.warn("Reset request unavailable");
      }
    });
  return Response.json({
    message: "If an account exists with this email, password reset instructions will be sent.",
  });
}
