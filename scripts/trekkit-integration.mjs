import { MongoMemoryServer } from "mongodb-memory-server-core";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import assert from "node:assert/strict";
const db = await MongoMemoryServer.create();
const uri = db.getUri(),
  origin = "http://127.0.0.1:3247",
  secret = randomUUID();
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3247"],
  {
    env: {
      ...process.env,
      MONGODB_URI: uri,
      APP_URL: origin,
      JWT_SECRET: secret,
    },
    stdio: "inherit",
    windowsHide: true,
  },
);
try {
  for (let n = 0; n < 60; n++) {
    if (server.exitCode !== null) throw Error("Server failed");
    if (await fetch(origin + "/tools").catch(() => null)) break;
    await new Promise((r) => setTimeout(r, 300));
  }
  await mongoose.connect(uri);
  async function session(role) {
    const id = new mongoose.Types.ObjectId(),
      sid = new mongoose.Types.ObjectId();
    await mongoose.connection.collection("users").insertOne({
      _id: id,
      name: "Test",
      role,
      isVerified: true,
      accountStatus: "active",
    });
    await mongoose.connection.collection("accountsessions").insertOne({
      _id: sid,
      userId: String(id),
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 600000),
      lastActive: new Date(),
    });
    return (
      "authToken=" +
      jwt.sign({ userId: String(id), role, jti: String(sid) }, secret, {
        expiresIn: 600,
      })
    );
  }
  const a = await session("user"),
    b = await session("user"),
    admin = await session("admin");
  const who = jwt.decode(a.split("=")[1]).userId;
  const save = (cookie, manage = false) =>
    fetch(origin + "/api/trekkit" + (manage ? "?admin=1" : ""), {
      method: "PUT",
      headers: {
        cookie,
        origin,
        "content-type": "application/json",
        "X-Trek-Owner": who,
        "If-Match": "0",
      },
      body: JSON.stringify(
        manage
          ? {}
          : {
              library: { "5:Test": { values: { days: "3" }, rows: [] } },
              favorites: [5],
            },
      ),
    });
  assert.equal(
    (
      await fetch(origin + "/api/trekkit/reference", {
        method: "PUT",
        headers: { origin, "content-type": "application/json" },
        body: "{}",
      })
    ).status,
    403,
  );
  assert.equal((await save("")).status, 403);
  assert.equal((await save(a, true)).status, 403);
  assert.equal((await save(admin, true)).status, 200);
  assert.equal((await save(a)).status, 200);
  assert.equal((await save(a)).status, 409);
  assert.equal((await save(b)).status, 403);
  const read = async (cookie) =>
    (await fetch(origin + "/api/trekkit", { headers: { cookie } })).json();
  assert.deepEqual((await read(a)).favorites, [5]);
  assert.equal((await read(b)).library, undefined);
  console.log("PASS ownership, permissions and saved data");
  for (const path of ["", "/data?kind=rates&q=USD", "/session", "/translate"]) {
    const r = await fetch(origin + "/api/trekkit" + path, {
      method: path === "/translate" ? "POST" : "GET",
    });
    assert.equal(r.status, 401, path);
  }
  process.env.TREK_TEST_COOKIE = b.split("=")[1];
  if (process.env.TREK_LIVE)
    await Promise.all(
      [
        ["city", "Berlin"],
        ["rates", "USD"],
        ["weather", "[13.4,52.5]"],
        ["air", "[13.4,52.5]"],
        ["holidays", "2026/DE"],
        ["route", "[[8.681495,49.41461],[8.687872,49.420318]]", "driving-car"],
        ["climate", "[13.4,52.5]"],
        ["near", "[13.4,52.5]", "amenity=restaurant"],
      ].map(async ([kind, q, mode = ""]) => {
        const r = await fetch(
          origin +
            "/api/trekkit/data?" +
            new URLSearchParams({ kind, q, mode, radius: "500" }),
          { headers: { cookie: b } },
        );
        console.log(kind, r.status);
      }),
    );
  process.env.TEST_URL = origin;
  await import("./trekkit-browser.mjs");
} finally {
  server.kill();
  await mongoose.disconnect();
  await db.stop();
}
