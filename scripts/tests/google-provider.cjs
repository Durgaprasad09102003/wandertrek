// Loaded only in the isolated test server, before the Next.js entry point.
const nock = require("nock");
const jwt = require("jsonwebtoken");
const { generateKeyPairSync } = require("node:crypto");
if (
  process.env.GOOGLE_CLIENT_ID !== "test.apps.googleusercontent.com" ||
  !process.env.MONGODB_URI.startsWith("mongodb://127.0.0.1:")
)
  throw Error("Expected isolated test configuration");
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
nock("https://www.googleapis.com")
  .persist()
  .get("/oauth2/v1/certs")
  .reply(
    200,
    { test: publicKey.export({ format: "pem", type: "spki" }) },
    { "cache-control": "public, max-age=600" },
  );
nock("https://oauth2.googleapis.com")
  .persist()
  .post("/token")
  .reply(function (_, body) {
    const code = typeof body === "string" ? new URLSearchParams(body).get("code") : body.code;
    if (code === "expired") return [400, { error: "invalid_grant" }];
    const email = (code === "collision" ? "password" : code) + "@example.test";
    const id_token = jwt.sign(
      { sub: "subject-" + code, email, email_verified: code !== "unverified", name: "Test User" },
      privateKey,
      {
        algorithm: "RS256",
        keyid: "test",
        issuer: "https://accounts.google.com",
        audience: process.env.GOOGLE_CLIENT_ID,
        expiresIn: "10m",
      },
    );
    return [200, { access_token: "fixture", token_type: "Bearer", id_token, expires_in: 3600 }];
  });


