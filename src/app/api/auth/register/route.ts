import { isDatabaseUnavailable, unavailableResponse } from "@/lib/database-errors";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import OTP from "@/models/OTP";
import { generateOTP, hashOTP } from "@/lib/auth/otp";
import { sendOTPEmail } from "@/lib/auth/registration-mail";

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.safeParse(await req.json());

    if (!body.success) {
      return NextResponse.json({ message: "Invalid registration details" }, { status: 400 });
    }

    const { name, email, password } = body.data;
    const normalizedEmail = email.toLowerCase().trim();

    await connectDB();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser?.isVerified || existingUser?.role === "admin") {
      return NextResponse.json({ message: "Email already registered" }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    if (existingUser) {
      existingUser.name = name;
      existingUser.password = hashedPassword;
      await existingUser.save();
    } else {
      await User.create({
        name,
        email: normalizedEmail,
        password: hashedPassword,
        role: "user",
      });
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
      message: "OTP sent successfully",
      email: normalizedEmail,
    });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return unavailableResponse();
    console.error("Register error:", error);

    return NextResponse.json({ message: "Registration failed. Please try again." }, { status: 500 });
  }
}
