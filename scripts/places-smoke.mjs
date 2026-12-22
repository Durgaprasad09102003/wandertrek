// Exercises the built application with ephemeral credentials and an isolated database.
import { MongoMemoryServer } from "mongodb-memory-server-core";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout as pause } from "node:timers/promises";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
const portServer = createServer();
await new Promise((resolve) => portServer.listen(0, "127.0.0.1", resolve));
const port = portServer.address().port;
await new Promise((resolve) => portServer.close(resolve));
const base = "http://127.0.0.1:" + port;
const db = await MongoMemoryServer.create();
const password = randomUUID(),
  secret = randomUUID(),
  username = "test_admin";
const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)],
  {
    windowsHide: true,
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_ENV: "production",
      MONGODB_URI: db.getUri(),
      APP_URL: base,
      ADMIN_USERNAME: username,
      ADMIN_PASSWORD: password,
      ADMIN_SESSION_SECRET: secret,
      JWT_SECRET: randomUUID(),
      EMAIL_USER: "",
      EMAIL_PASS: "",
      WEATHER_API_KEY: "",
      YOUTUBE_API_KEY: "",
      GOOGLE_PLACES_API_KEY: "",
      PEXELS_API_KEY: "",
      UNSPLASH_ACCESS_KEY: "",
    },
  },
);
let cookie = "";
async function call(path, method = "GET", body, status = 200, admin = true) {
  const response = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", cookie: admin ? cookie : "" },
    body: JSON.stringify(body),
    redirect: "manual",
  });
  const text = await response.text();
  assert.equal(
    response.status,
    status,
    method + " " + path + " " + response.status + " " + text.slice(0, 120),
  );
  return text.startsWith("<") ? text : JSON.parse(text);
}
const api = "/api/admin/places",
  pub = "/api/places";
try {
  for (let n = 0; n < 80; n++) {
    try {
      await fetch(base + "/");
      break;
    } catch {
      await pause(180);
    }
  }

  await mongoose.connect(db.getUri());
  const users = mongoose.connection.collection("users");
  const hash = await bcrypt.hash(password, 10);
  const email = "admin@example.test";
  await users.insertMany([
    { email, username, role: "admin", isVerified: true, password: hash, name: "Test admin" },
    { email: "member@example.test", name: "Member", isVerified: true, password: hash },
  ]);
  async function signIn(email, role) {
    const response = await fetch(base + "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password, role: "admin" }),
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).role, role);
    cookie = response.headers.get("set-cookie").split(";")[0];
  }
  await signIn("member@example.test", "user");
  await call(api, "GET", undefined, 403);
  await call(api, "POST", {}, 403);
  await signIn(email, "admin");
  await call(api, "GET");
  await users.updateOne({ email }, { $set: { role: "user" } });
  await call(api, "GET", undefined, 403);
  await users.updateOne({ email }, { $set: { role: "admin" } });
  await signIn(username, "admin");
  await call(api + "/suggestions?q=Test", "GET", undefined, 403, false);
  await call(api + "/suggestions?q=x", "GET", undefined, 400);
  console.log("User isolation, live demotion and database admin login passed");
  await call(api, "GET", undefined, 403, false);
  await call(api, "POST", {}, 403, false);
  await call(api, "POST", { name: "Invalid", location: { latitude: "91", longitude: "0" } }, 400);
  const form = {
    name: "Test Place",
    shortDescription: "A short guide",
    categories: ["Mountains"],
    location: { latitude: "11", longitude: "22", country: "Example" },
    bestTimeToVisit: { duration: "2" },
    budget: { minimum: "20", currency: "INR" },
    travellerSuitability: [{ name: "Solo", status: "Suitable" }],
    faqs: [{ question: "Example?", answer: "Yes" }],
    informationSources: [{ name: "Source", notes: "private-note" }],
  };
  const p = await call(api, "POST", form, 201);
  assert.equal(p.placeId, "PLC000001");
  const item = api + "/" + p._id,
    url = pub + "/" + p.slug;
  await call(url, "GET", undefined, 404, false);
  await call(item + "/publish", "PATCH", {}, 403, false);
  await call(item + "/publish", "PATCH");
  const second = await call(api, "POST", { ...form, status: "published" }, 201);
  assert.notEqual(second.slug, p.slug);
  const result = await call(
    pub + "/search?q=tEst&category=Mountains&duration=3&budget=25&Solo=Suitable&limit=1",
    "GET",
    undefined,
    200,
    false,
  );
  assert.equal(result.total, 2);
  assert.equal(result.items.length, 1);
  const published = await call(url, "GET", undefined, 200, false);
  assert(!JSON.stringify(published).includes("private-note"));
  assert.equal((await call(url + "/nearby")).length, 1);
  assert.equal((await call(url + "/related")).length, 1);
  await call(item, "PATCH", { isFeatured: true });
  assert.equal((await call(url)).isFeatured, true);
  for (const page of [
    "/places",
    "/places/" + p.slug,
    "/admin/places",
    "/admin/places/create",
    "/admin/places/" + p._id + "/edit",
    "/sitemap.xml",
  ]) {
    const html = await call(page, "GET", undefined, 200, page.startsWith("/admin"));
    assert(
      (!html.includes("NEXT_HTTP_ERROR_FALLBACK") && !html.includes("private-note")) ||
        page.startsWith("/admin"),
    );
    if (page === "/places/" + p.slug) assert(html.includes("Example?"));
  }
  await call(item + "/unpublish", "PATCH");
  await call(url, "GET", undefined, 404, false);
  await call(item + "/publish", "PATCH");
  await call(item, "DELETE");
  await call(url, "GET", undefined, 404, false);
  const restored = await call(item + "/restore", "PATCH");
  assert.equal(restored.status, "draft");
  await call(item, "DELETE");
  await call(item + "?permanent=true", "DELETE");
  await call(item, "GET", undefined, 404);
  console.log("Places smoke tests passed");
  if (process.env.PLACES_BROWSER)
    await (await import("./places-browser.mjs")).checkBrowser(base, username, password);
} finally {
  child.kill();
  await mongoose.disconnect();
  await db.stop();
}
