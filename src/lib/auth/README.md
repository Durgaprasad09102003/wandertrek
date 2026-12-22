# Authentication

Routes in src/app/api/auth handle HTTP requests. Shared server logic lives here.

- access.ts checks the current member and admin roles.
- session.ts starts and revokes sessions and completes two-factor login.
- jwt.ts signs and verifies the browser session token.
- password-login.ts checks credentials. password.ts handles password updates.
- verification.ts manages short-lived verification challenges. otp.ts handles registration codes.
- google/provider.ts configures Google, builds authorization URLs and validates identity tokens.
- google/flow.ts handles callbacks for sign-in, connection and reauthentication.
- google/accounts.ts resolves Google subjects and connects identities only after account verification.
- google/errors.ts defines safe messages shared by login and settings.

## Local Google sign-in

Use http://localhost:3000/login. APP_URL must describe the app origin. If GOOGLE_REDIRECT_URI is set, use the same origin and /api/auth/google/callback. Register that exact callback on the Google web client. Keep GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET server-side.

The Google subject identifies a linked account. A matching email alone cannot authorize linking. To connect an existing password account during sign-in, the user confirms the original password and any enabled second factor. The pending request expires after five minutes. Admin access stays password-only.

If a sign-in fails, use the short error name from the login page and the matching server log. Never share callback URLs, authorization codes, cookies or tokens.

Run npm run build followed by npm run test:google. The test uses temporary MongoDB records and a local provider fixture. Run npm run test:settings and npm run test:places for account and admin regression checks.
