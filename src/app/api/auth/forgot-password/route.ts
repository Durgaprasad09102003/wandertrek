
import { NextResponse } from "next/server";
import crypto from "crypto";
import nodemailer from "nodemailer";

import connectDB from "@/lib/mongodb";
import User from "@/models/User";

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    // Do not reveal whether an account exists.
    const message =
      "If an account exists with this email, password reset instructions will be sent.";

    if (!user) {
      return NextResponse.json({ message });
    }

    // Generate secure reset token
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Hash token before storing in MongoDB
    const hashedToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    // Token expires after 15 minutes
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(
      Date.now() + 15 * 60 * 1000
    );

    await user.save();

    const savedUser = await User.findById(user._id)
  .select("+resetPasswordToken +resetPasswordExpires");

    console.log("RESET TOKEN DEBUG:", {
    userFound: !!savedUser,
    tokenSaved: !!savedUser?.resetPasswordToken,
    tokenLength: savedUser?.resetPasswordToken?.length,
    expiresAt: savedUser?.resetPasswordExpires,
    isExpired:
        !savedUser?.resetPasswordExpires ||
        savedUser.resetPasswordExpires <= new Date(),
    });

    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;
    const baseUrl = process.env.NEXTAUTH_URL;

    if (!emailUser || !emailPass || !baseUrl) {
      throw new Error("Email configuration is missing.");
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });

    const resetLink =
      `${baseUrl.replace(/\/$/, "")}/set-password?token=${resetToken}`;

    await transporter.sendMail({
      from: `"DJStudios" <${emailUser}>`,
      to: user.email,
      subject: "Reset Your DJStudios Password",

      html: `
        <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:25px;color:#333;">

          <h2 style="color:#4f46e5;">
            DJStudios Password Reset
          </h2>

          <p>Hello ${user.name},</p>

          <p>
            We received a request to reset your DJStudios account password.
          </p>

          <p>
            Click the button below to create a new password.
          </p>

          <a
            href="${resetLink}"
            style="
              display:inline-block;
              padding:12px 24px;
              background:#4f46e5;
              color:#ffffff;
              text-decoration:none;
              border-radius:8px;
              font-weight:bold;
            "
          >
            Reset Password
          </a>

          <p style="margin-top:25px;">
            This link expires in 15 minutes.
          </p>

          <p>
            If you didn't request a password reset,
            please ignore this email.
          </p>

          <hr />

          <p style="font-size:12px;color:#888;">
            © DJStudios. All rights reserved.
          </p>

        </div>
      `,
    });

    return NextResponse.json({ message });

  } catch (error) {
    console.error("FORGOT PASSWORD ERROR:", error);

    return NextResponse.json(
      {
        message: "Unable to process your request. Please try again.",
      },
      { status: 500 }
    );
  }
}
