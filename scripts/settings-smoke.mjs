import tokens from "jsonwebtoken";
import { checkNavigation } from "./navigation-browser.mjs";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { SMTPServer } from "smtp-server";
import { chromium } from "playwright-core";
import mongoose from "mongoose";
import { randomUUID, randomBytes } from "node:crypto";
import { createServer } from "node:net";
import { spawn } from "node:child_process";
import { setTimeout as pause } from "node:timers/promises";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { TOTP, Secret } from "otpauth";

const mongo = await MongoMemoryServer.create();
const uri = mongo.getUri("settings");
const emails = [];
const smtp = new SMTPServer({
  disabledCommands: ["AUTH", "STARTTLS"],
  authOptional: true,
  onData(stream, session, done) {
    let text = "";
    stream.on("data", (chunk) => (text += chunk.toString()));
    stream.on("end", () => {
      emails.push(text.replace(/=\r?\n/g, ""));
      done();
    });
  },
});
await new Promise((resolve) => smtp.listen(0, "127.0.0.1", resolve));
const ports = createServer();
await new Promise((resolve) => ports.listen(0, "127.0.0.1", resolve));
const port = ports.address().port;
await new Promise((resolve) => ports.close(resolve));
const base = "http://127.0.0.1:" + port;
const jwtSecret = randomUUID();
const encryption = randomBytes(32).toString("base64");
const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)],
  {
    stdio: "inherit",
    windowsHide: true,
    env: {
      ...process.env,
      APP_URL: base,
      JWT_SECRET: jwtSecret,
      MONGODB_URI: uri,
      SETTINGS_SMTP_PORT: String(smtp.server.address().port),
      EMAIL_USER: "test@example.test",
      SETTINGS_ENCRYPTION_KEY: encryption,
      GOOGLE_CLIENT_ID: "test",
      GOOGLE_CLIENT_SECRET: "test",
      CLOUDINARY_API_SECRET: "",
      NODE_ENV: "production",
    },
  },
);
const pass = randomUUID(),
  newPass = randomUUID();
let email = "first@example.test",
  cookie = "";
async function call(
  path,
  b,
  method = b === undefined ? "GET" : "POST",
  expected = 200,
  session = cookie,
) {
  const response = await fetch(base + (path.startsWith("/") ? path : "/api/settings/" + path), {
    method,
    headers: { "Content-Type": "application/json", cookie: session, origin: base },
    body: JSON.stringify(b),
    redirect: "manual",
  });
  const result = await response.json().catch(() => null);
  assert.equal(
    response.status,
    expected,
    path + " " + response.status + " " + (result?.error || result?.message || ""),
  );
  return {
    result,
    token: response.headers
      .getSetCookie()
      .find((c) => /^(authToken|loginChallenge)=[^;]+;/.test(c))
      ?.split(";")[0],
  };
}
async function login(password = pass) {
  const r = await call("/api/auth/login", { email, password });
  cookie = r.token;
  return r.result.role;
}
function code() {
  const lines = emails.filter((s) => s.match(/code is (\d{6})/));
  return lines.at(-1).match(/code is (\d{6})/)[1];
}
try {
  for (let n = 0; n < 80; n++) {
    try {
      await fetch(base + "/");
      break;
    } catch {
      await pause(150);
    }
  }
  await call("profile", undefined, "GET", 401);

  const sid = new mongoose.Types.ObjectId();
  const id = new mongoose.Types.ObjectId();
  const userId = String(id);

  const token = tokens.sign({ userId, role: "user", jti: String(sid) }, jwtSecret, { expiresIn: "10m" });
  const dashboard = () =>
    fetch(base + "/dashboard", { headers: { cookie: "authToken=" + token }, redirect: "manual" });
  if (process.env.TEST_DB_OUTAGE === "1") {
    await mongo.stop({ doCleanup: false });
    const [offline] = await Promise.all([
      dashboard(),
      call("/api/auth/login", { email, password: pass }, "POST", 503),
    ]);
    assert.match(await offline.text(), /Dashboard temporarily unavailable/);
    assert.equal(offline.headers.has("set-cookie"), false);
    await mongo.start(true);
  }
  await mongoose.connect(uri);
  const users = mongoose.connection.collection("users");
  const hash = await bcrypt.hash(pass, 10);
  const stamp = new Date();
  await users.insertMany([
    { _id: id, name: "Anna Doe", email, password: hash, isVerified: true, createdAt: stamp },
    {
      name: "Other",
      username: "taken",
      email: "other@example.test",
      password: hash,
      isVerified: true,
      createdAt: stamp,
    },
    {
      name: "Google",
      email: "google@example.test",
      isVerified: true,
      googleId: "provider-test",
      createdAt: stamp,
    },
  ]);
  if (process.env.TEST_DB_OUTAGE === "1") {
    await mongoose.connection.collection("accountsessions").insertOne({
      _id: sid,
      userId,
      createdAt: stamp,
      lastActive: stamp,
      expiresAt: new Date(Date.now() + 600000),
    });

    const recovered = await dashboard();
    assert.equal(recovered.status, 200);
    assert.match(await recovered.text(), /Anna Doe/);
    console.log("Dashboard recovered with original cookie after database outage");
  }
  await login();
  await call("profile", { name: "Ann", role: "admin" }, "PATCH", 400);
  await call("profile", { userId: "other", name: "Ann" }, "PATCH", 400);
  await call("profile", { name: "Ann", username: "taken" }, "PATCH", 409);
  await call("profile", { name: "Ann", username: "ann.travel" }, "PATCH");
  assert.equal((await call("profile")).result.name, "Ann");
  await call("travel-preferences", { categories: ["Mountains"], currency: "INR" }, "PATCH");
  assert.equal((await call("travel-preferences")).result.currency, "INR");
  await call("appearance", { theme: "Dark" }, "PATCH");
  await call("privacy", { Storehistory: true }, "PATCH");
  await call("history", { type: "search", value: "Forest" });
  assert.equal((await call("profile")).result.searchHistory[0], "Forest");
  const first = cookie;
  await login();
  await call("sessions/revoke-all", { others: true });
  await call("profile", undefined, "GET", 401, first);
  await call(
    "password/change",
    { password: "incorrect", newPassword: newPass, confirmPassword: newPass },
    "POST",
    403,
  );
  await call("email/request-change", { email: "broken", password: pass }, "POST", 400);
  const next = "next@example.test";
  await call("email/request-change", { email: next, password: pass });
  const old = code();
  await call("email/verify-current", { code: "000000" }, "POST", 403);
  await call("email/verify-current", { code: old });
  await call("email/verify-current", { code: old }, "POST", 403);
  assert.equal((await call("account")).result.email, email);
  await call("email/verify-new", { code: code() });
  await call("email/verify-new", { code: code() }, "POST", 403);
  email = next;
  assert.equal((await call("account")).result.email, email);
  await call("data/export", undefined, "GET", 403);
  await call("data/export", { password: pass });
  const exported = (await call("data/export")).result;
  assert(!JSON.stringify(exported).includes(hash));
  await call("data/export", undefined, "GET", 403);
  const supportBody = new FormData();
  supportBody.set("category", "Feedback");
  supportBody.set("subject", "Settings test");
  supportBody.set("description", "Sample request");
  const support = await fetch(base + "/api/support", {
    method: "POST",
    headers: { cookie, origin: base },
    body: supportBody,
  });
  assert.equal(support.status, 200);
  assert.equal((await call("/api/support/my-requests")).result.length, 1);
  await call("connected-accounts/google/disconnect", { password: pass }, "POST", 400);
  console.log("Profile, permissions, session revocation, email change and export passed");
  await call("2fa/setup", { password: pass, method: "email" });
  const enrolled = await call("2fa/verify", { code: code() });
  assert.equal(enrolled.result.codes.length, 8);
  assert.equal(await login(), "challenge");
  await call("profile", undefined, "GET", 401);
  cookie = (await call("/api/auth/factor", { code: code() })).token;
  await call("2fa/disable", { factor: enrolled.result.codes[0], password: pass });
  await call("2fa/setup", { password: pass, method: "totp" });
  const challenges = mongoose.connection.collection("verificationrequests");
  const setup = await challenges.findOne({ purpose: "setup" });
  assert(setup.value);
  const { createDecipheriv } = await import("node:crypto");
  const raw = Buffer.from(setup.value, "base64");
  const dec = createDecipheriv("aes-256-gcm", Buffer.from(encryption, "base64"), raw.subarray(0, 12));
  dec.setAuthTag(raw.subarray(12, 28));
  const secret = Buffer.concat([dec.update(raw.subarray(28)), dec.final()]).toString();
  const otp = new TOTP({ secret: Secret.fromBase32(secret) });
  const totp = await call("2fa/verify", { code: otp.generate() });
  assert.equal(await login(), "challenge");
  cookie = (await call("/api/auth/factor", { code: totp.result.codes[0] })).token;
  await call("2fa/disable", { factor: totp.result.codes[0], password: pass }, "POST", 403);
  await call("2fa/disable", { factor: totp.result.codes[1], password: pass });
  await mongoose.connection.collection("accountthrottles").deleteMany({});
  await call("password/change", { password: pass, newPassword: newPass, confirmPassword: newPass });
  await call("profile", undefined, "GET", 401);
  await login(newPass);
  console.log("Email factor, TOTP, recovery code reuse and password change passed");
  const saved = cookie;
  const testUser = await users.findOne({ googleId: "provider-test" });
  const googleSession = await mongoose.connection.collection("accountsessions").insertOne({
    userId: String(testUser._id),
    method: "google",
    createdAt: new Date(),
    lastActive: new Date(),
    expiresAt: new Date(Date.now() + 60000),
  });

  cookie =
    "authToken=" +
    tokens.sign(
      { userId: String(testUser._id), jti: String(googleSession.insertedId), role: "user" },
      jwtSecret,
      { expiresIn: 60 },
    );
  await call("connected-accounts/google/disconnect", {}, "POST", 403);
  await call("password/set", { newPassword: newPass, confirmPassword: newPass }, "POST", 403);
  await mongoose.connection
    .collection("accountsessions")
    .updateOne({ _id: googleSession.insertedId }, { $set: { googleAt: new Date() } });
  await call("connected-accounts/google/disconnect", {}, "POST", 400);
  await call("password/set", { newPassword: newPass, confirmPassword: newPass });
  assert((await users.findOne({ _id: testUser._id })).googleId === "provider-test");
  cookie = saved;
  console.log("Google-only session guards and password setup passed");
  if (process.env.PLACES_BROWSER) {
    const browser = await chromium.launch({ channel: process.env.PLACES_BROWSER, headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: "dark" });
      page.setDefaultTimeout(9000);
      await page.route("**/*", (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
      await checkNavigation(page, base);
      await page.goto(base + "/settings");
      await page.waitForURL(base + "/login");
      await page.context().addCookies([{ name: "authToken", value: cookie.split("=")[1], url: base }]);
      await page.goto(base + "/dashboard");
      await page.getByRole("button", { name: "Open navigation" }).click();
      const drawer = page.getByRole("dialog", { name: "Navigation" });
      await drawer.getByRole("link", { name: "Planning Guide" }).waitFor();
      await drawer.getByRole("button", { name: "Log out" }).waitFor();
      await drawer.getByRole("link", { name: "Settings" }).click();
      await page.waitForURL(base + "/settings/profile");
      await page.getByLabel("Display name").fill("Anna");
      await page.getByRole("button", { name: "Save changes" }).click();
      await page.getByText("Changes saved").waitFor();
      for (const section of [
        "account",
        "security",
        "notifications",
        "travel-preferences",
        "appearance",
        "privacy",
        "connected-accounts",
        "support",
        "delete-account",
      ]) {
        await page.getByLabel("Settings section").selectOption("/settings/" + section);
        await page.waitForURL(base + "/settings/" + section);
        await page.locator("main fieldset").first().waitFor();
        if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
          throw Error(section + " overflow");
      }
      await page.getByRole("button", { name: "Delete account", exact: true }).click();
      await page.getByRole("button", { name: "Cancel", exact: true }).click();
      console.log("Protected routing, mobile settings navigation, profile save and dialog passed");
    } finally {
      await browser.close();
    }
  }
  const final = { confirmation: "DELETE MY ACCOUNT", confirm: true };
  await call("delete-account/confirm", final, "POST", 403);
  await call("delete-account/request", {});
  await call("delete-account/verify-identity", { password: newPass });
  await call("delete-account/send-otp", {});
  await call("delete-account/send-otp", {}, "POST", 429);
  await challenges.updateOne({ purpose: "delete-code" }, { $set: { expiresAt: new Date(0) } });
  await call("delete-account/verify-otp", { code: code() }, "POST", 403);
  await call("delete-account/cancel", {});
  await mongoose.connection.collection("accountthrottles").deleteMany({});
  await call("delete-account/request", {});
  await call("delete-account/verify-identity", { password: newPass });
  await call("delete-account/send-otp", {});
  await call("delete-account/verify-otp", { code: code() });
  await call("delete-account/confirm", final);
  await call("profile", undefined, "GET", 401);
  await call("/api/auth/login", { email, password: newPass }, "POST", 401);
  assert.equal(await users.countDocuments(), 2);
  assert.equal(await mongoose.connection.collection("supportrequests").countDocuments(), 0);
  console.log("Deletion gates, expiry, cancellation, cleanup and login rejection passed");
} finally {
  child.kill();
  smtp.close();
  await mongoose.disconnect();
  await mongo.stop();
}
