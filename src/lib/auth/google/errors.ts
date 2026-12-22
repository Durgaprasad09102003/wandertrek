export const googleMessages = {
  google_cancelled: "Google sign-in was cancelled. Choose Continue with Google to try again.",
  google_state: "The sign-in session expired or changed. Start again in this tab and allow cookies.",
  google_config: "Google sign-in is not configured for this site. Use your password or contact support.",
  google_exchange: "Google could not complete the exchange. Start a new sign-in and try again.",
  google_identity: "Google could not verify that account. Choose a verified Google account.",
  google_linked: "This Google identity is already associated with another account.",
  google_admin: "Admin accounts require a password. Sign in with your admin username or email.",
  google_inactive: "This account is not active. Contact support for help.",
  google_unverified: "Verify the original email registration before connecting Google.",
  google_database: "Account storage is unavailable. Try again in a moment.",
  google_session: "Could not start a session. Check the verification method or try again later.",
  google_auth_failed: "Google sign-in didn’t finish. Try again in this tab.",
  link_google:
    "An account already uses this email. Enter its password to connect Google and sign in. You only need to do this once.",
};
export type GoogleReason = keyof typeof googleMessages;
export class GoogleError extends Error {
  constructor(public reason: GoogleReason) {
    super(reason);
  }
}
export function googleMessage(reason?: string) {
  return reason && Object.hasOwn(googleMessages, reason) ? googleMessages[reason as GoogleReason] : "";
}
