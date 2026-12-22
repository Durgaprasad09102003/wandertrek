import { MongoMemoryServer } from "mongodb-memory-server-core";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { randomUUID } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
const server = createServer();
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
await new Promise((resolve) => server.close(resolve));
const base = "http://127.0.0.1:" + port;
const db = await MongoMemoryServer.create();
const uri = db.getUri("googleTest");
const cb = base + "/api/auth/google/callback";
const child = spawn(
  process.execPath,
  [
    "--import",
    "./scripts/tests/google-provider.mjs",
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ],
  {
    windowsHide: true,
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_ENV: "production",
      MONGODB_URI: uri,
      APP_URL: base,
      GOOGLE_REDIRECT_URI: cb,
      GOOGLE_CLIENT_ID: "test.apps.googleusercontent.com",
      GOOGLE_CLIENT_SECRET: "test",
      JWT_SECRET: randomUUID(),
      EMAIL_USER: "",
      EMAIL_PASS: "",
    },
  },
);
const pass = randomUUID();
const noFollow = {
  get signal() {
    return AbortSignal.timeout(15000);
  },
  redirect: "manual",
};
function cookie(r, name) {
  return r.headers
    .getSetCookie()
    .map((v) => v.split(";")[0])
    .find((v) => v.startsWith(name + "=") && v.length > name.length + 1);
}
async function login(code, invalid = false) {
  const r = await fetch(base + "/api/auth/google", noFollow);
  const url = new URL(r.headers.get("location"));
  assert.equal(url.searchParams.get("redirect_uri"), cb);
  const state = url.searchParams.get("state");
  assert(state);
  const response = await fetch(
    cb + "?" + new URLSearchParams({ code, state: invalid ? "wrong" : state }),
    { ...noFollow, headers: { cookie: cookie(r, "google_oauth_state") } },
  );
  const target = response.headers.get("location")?.replace(base, "");
  console.log(code, target);
  return { target, response };
}
try {
  await mongoose.connect(uri);
  const users = mongoose.connection.collection("users");
  await users.insertMany([
    { name: "Existing", email: "legacy@example.test", isVerified: true, googleId: "subject-legacy" },
    {
      name: "Existing password",
      email: "password@example.test",
      isVerified: true,
      password: await bcrypt.hash(pass, 10),
    },
    {
      name: "Admin",
      email: "admin@example.test",
      isVerified: true,
      role: "admin",
      googleId: "subject-admin",
    },
    {
      name: "Suspended",
      email: "blocked@example.test",
      isVerified: true,
      accountStatus: "suspended",
      googleId: "subject-blocked",
    },
  ]);
  for (let i = 0; i < 70; i++) {
    try {
      await fetch(base + "/");
      break;
    } catch {
      await pause(200);
    }
  }
  for (const code of ["legacy", "fresh"]) {
    const { target, response } = await login(code);
    assert.equal(target, "/dashboard");
    const auth = cookie(response, "authToken");
    assert(auth);
    const profile = await fetch(base + "/api/settings/profile", { headers: { cookie: auth } });
    assert.equal(profile.status, 200);
    assert.equal((await profile.json()).email, code + "@example.test");
  }
  for (const code of ["expired", "admin", "blocked", "unverified", "wrong-state"]) {
    const { target, response } = await login(code, code === "wrong-state");
    const expected = {
      expired: "google_exchange",
      admin: "google_admin",
      blocked: "google_inactive",
      unverified: "google_identity",
      "wrong-state": "google_state",
    };
    assert.equal(target, "/login?error=" + expected[code]);
    assert(!cookie(response, "authToken"));
  }
  const existing = await login("collision");
  assert.equal(existing.target, "/login?error=link_google");
  assert(!cookie(existing.response, "authToken"));
  assert.equal(await users.countDocuments({ email: "password@example.test" }), 1);

  const proof = cookie(existing.response, "wanderGoogleLink");
  assert(proof);
  async function connect(password) {
    return fetch(base + "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: proof },
      body: JSON.stringify({ email: "password@example.test", password, linkGoogle: true }),
    });
  }
  assert.equal((await connect("incorrect")).status, 401);
  assert.equal(await users.countDocuments({ googleId: "subject-collision" }), 0);
  assert.equal((await connect(pass)).status, 200);
  assert.equal((await connect(pass)).status, 401);
  assert.equal((await login("collision")).target, "/dashboard");
  console.log("Google checks passed");
} finally {
  child.kill();
  await mongoose.disconnect();
  await db.stop();
}
