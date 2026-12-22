import { isDatabaseUnavailable, unavailableResponse } from "@/lib/database-errors";
import { NextRequest, NextResponse } from "next/server";

import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import OTP from "@/models/OTP";
import { hashOTP } from "@/lib/auth/otp";
import { startLogin } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  try {
    const { email, otp } = await req.json();

    if (typeof email !== "string" || typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
      return NextResponse.json({ message: "Invalid OTP details" }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();

    await connectDB();

    const otpRecord = await OTP.findOne({
      email: normalizedEmail,
      purpose: "register",
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otpRecord || otpRecord.otpHash !== hashOTP(otp)) {
      return NextResponse.json({ message: "Invalid or expired OTP" }, { status: 400 });
    }

    const user = await User.findOneAndUpdate(
      { email: normalizedEmail, role: { $ne: "admin" }, isVerified: false },
      { isVerified: true, emailVerifiedAt: new Date(), role: "user" },
      { new: true },
    );

    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    await OTP.deleteMany({
      email: normalizedEmail,
      purpose: "register",
    });

    await startLogin(String(user._id), "registration");
    return NextResponse.json({
      message: "Email verified successfully",
      success: true,
    });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return unavailableResponse();
    console.error("OTP verification error:", error);

    return NextResponse.json({ message: "OTP verification failed" }, { status: 500 });
  }
}
