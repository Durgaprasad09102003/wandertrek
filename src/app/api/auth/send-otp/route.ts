import { isDatabaseUnavailable, unavailableResponse } from "@/lib/database-errors";
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import OTP from "@/models/OTP";
import { generateOTP, hashOTP } from "@/lib/auth/otp";
import { sendOTPEmail } from "@/lib/auth/registration-mail";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (typeof email !== "string") {
      return NextResponse.json({ message: "Invalid email" }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();

    await connectDB();

    const user = await User.findOne({
      email: normalizedEmail,
      isVerified: false,
    });

    if (!user) {
      return NextResponse.json({ message: "Unable to resend OTP" }, { status: 400 });
    }

    const otp = generateOTP();

    await OTP.deleteMany({
      email: normalizedEmail,
      purpose: "register",
    });

    await OTP.create({
      email: normalizedEmail,
      otpHash: hashOTP(otp),
      purpose: "register",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    await sendOTPEmail(normalizedEmail, otp);

    return NextResponse.json({
      message: "A new OTP has been sent",
    });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return unavailableResponse();
    console.error(error);

    return NextResponse.json({ message: "Could not resend OTP" }, { status: 500 });
  }
}
