import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";


import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import { getCurrentUser } from "@/lib/auth";


export async function POST(request: Request) {
  try {
    const {
      password,
      confirmPassword,
      token,
    } = await request.json();

    if (!password || !confirmPassword) {
      return NextResponse.json(
        { message: "Both password fields are required." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { message: "Password must contain at least 8 characters." },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { message: "Passwords do not match." },
        { status: 400 }
      );
    }

    await connectDB();

    let user;

    if (token) {
      const hashedToken = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

      user = await User.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: new Date() },
      }).select("+resetPasswordToken +resetPasswordExpires");

      console.log("RESET VALIDATION DEBUG:", {
        tokenReceived: !!token,
        tokenLength: token?.length,
        hashedTokenLength: hashedToken.length,
        userFound: !!user,
      });

      if (!user) {
        return NextResponse.json(
          { message: "Invalid or expired reset link." },
          { status: 400 }
        );
      }

      user.password = await bcrypt.hash(password, 12);

      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;

      await user.save();

      return NextResponse.json({
        message: "Password reset successfully.",
      });
    }

    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    user = await User.findById(currentUser._id).select("+password");

    if (!user) {
      return NextResponse.json(
        { message: "User not found." },
        { status: 404 }
      );
    }

    if (user.password) {
      return NextResponse.json(
        { message: "Your password is already set." },
        { status: 409 }
      );
    }

    user.password = await bcrypt.hash(password, 12);

    await user.save();

    return NextResponse.json({
      message: "Password created successfully.",
    });

  } catch (error) {
    console.error("SET PASSWORD ERROR:", error);

    return NextResponse.json(
      { message: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
