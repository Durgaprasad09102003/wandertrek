
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes, timingSafeEqual } from "crypto";

import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import { googleOAuthClient } from "@/lib/google-oauth";
import { createToken } from "@/lib/jwt";

function redirectWithError() {
  const response = NextResponse.redirect(
    new URL("/login?error=google_auth_failed", process.env.APP_URL!)
  );

  response.cookies.delete("google_oauth_state");

  return response;
}

export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code");
    const returnedState = request.nextUrl.searchParams.get("state");

    const savedState = request.cookies.get(
      "google_oauth_state"
    )?.value;

    if (
      !code ||
      !returnedState ||
      !savedState ||
      returnedState.length !== savedState.length ||
      !timingSafeEqual(
        Buffer.from(returnedState),
        Buffer.from(savedState)
      )
    ) {
      return redirectWithError();
    }

    // Exchange authorization code for Google tokens
    const { tokens } = await googleOAuthClient.getToken(code);

    if (!tokens.id_token) {
      return redirectWithError();
    }

    // Verify Google's ID token
    const ticket = await googleOAuthClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.email ||
      !payload.sub ||
      payload.email_verified !== true
    ) {
      return redirectWithError();
    }

    const email = payload.email.toLowerCase().trim();

    await connectDB();

    // Check whether the Google account already exists
    let user = await User.findOne({
      googleId: payload.sub,
    });

    // Check whether an email/password account already exists
   
let isNewUser = false;

if (!user) {
  user = await User.findOne({ email });
}

if (user) {
  // Existing user: prevent linking a different Google account
  if (
    user.googleId &&
    user.googleId !== payload.sub
  ) {
    return redirectWithError();
  }

  user.googleId = payload.sub;
  user.isVerified = true;

  if (!user.name) {
    user.name = payload.name || email.split("@")[0];
  }

  user.avatar = payload.picture || "";

  await user.save();

  // Existing user logs in directly
  isNewUser = false;

} else {
  // First-time Google registration
  user = await User.create({
    name: payload.name || email.split("@")[0],
    email,
    googleId: payload.sub,
    avatar: payload.picture || "",
    isVerified: true,
  });

  isNewUser = true;
}


    // Create the same JWT used by normal login
    const token = createToken(user._id.toString());

    const destination = isNewUser ? "/set-password" : "/dashboard";

    const response = NextResponse.redirect(
    new URL(destination, request.url)
    );

    response.cookies.set("authToken", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    response.cookies.delete("google_oauth_state");

    return response;

  } catch (error) {
  console.error("GOOGLE OAUTH ERROR:", error);

  return NextResponse.redirect(
    new URL("/login?error=google_auth_failed", request.url)
  );
}
}
