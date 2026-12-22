
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import OTP from "@/models/OTP";
import { hashOTP } from "@/lib/otp";
import { createToken } from "@/lib/jwt";

export async function POST(req: NextRequest) {
  try {
    const { email, otp } = await req.json();

    if (
      typeof email !== "string" ||
      typeof otp !== "string" ||
      !/^\d{6}$/.test(otp)
    ) {
      return NextResponse.json(
        { message: "Invalid OTP details" },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    await connectDB();

    const otpRecord = await OTP.findOne({
      email: normalizedEmail,
      purpose: "register",
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otpRecord || otpRecord.otpHash !== hashOTP(otp)) {
      return NextResponse.json(
        { message: "Invalid or expired OTP" },
        { status: 400 }
      );
    }

    const user = await User.findOneAndUpdate(
      { email: normalizedEmail },
      { isVerified: true },
      { new: true }
    );

    if (!user) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    await OTP.deleteMany({
      email: normalizedEmail,
      purpose: "register",
    });

    const token = createToken(user._id.toString());

    const cookieStore = await cookies();

    cookieStore.set("authToken", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return NextResponse.json({
      message: "Email verified successfully",
      success: true,
    });
  } catch (error) {
    console.error("OTP verification error:", error);

    return NextResponse.json(
      { message: "OTP verification failed" },
      { status: 500 }
    );
  }
}
