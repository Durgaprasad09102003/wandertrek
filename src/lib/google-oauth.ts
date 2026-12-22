import { OAuth2Client } from "google-auth-library";

const {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  APP_URL,
} = process.env;

if (
  !GOOGLE_CLIENT_ID ||
  !GOOGLE_CLIENT_SECRET ||
  !APP_URL
) {
  throw new Error("Google OAuth environment variables are missing");
}

const GOOGLE_REDIRECT_URI = new URL(
  "/api/auth/google/callback",
  APP_URL
).toString();

export const googleOAuthClient = new OAuth2Client(
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI
);