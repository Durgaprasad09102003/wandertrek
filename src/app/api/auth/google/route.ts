
import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { googleOAuthClient } from "@/lib/google-oauth";

export async function GET() {
  const state = randomBytes(32).toString("hex");

  const authorizationUrl = googleOAuthClient.generateAuthUrl({
    access_type: "online",
    scope: ["openid", "email", "profile"],
    state,
    prompt: "select_account",
  });

  const response = NextResponse.redirect(authorizationUrl);

  response.cookies.set("google_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  return response;
}
