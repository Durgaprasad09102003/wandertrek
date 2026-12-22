import { loadEnvConfig } from "@next/env";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

async function createAdmin() {
  loadEnvConfig(process.cwd());
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (
    !email ||
    !/^\S+@\S+\.\S+$/.test(email) ||
    !username ||
    username.includes("@") ||
    !password ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  )
    throw Error("configuration");
  const { default: connect } = await import("../src/lib/mongodb");
  const { default: User } = await import("../src/models/User");
  await connect();
  await User.init();
  if (await User.exists({ $or: [{ email }, { username }, { role: "admin" }] })) {
    console.error("An admin or matching account already exists. No account changed.");
    process.exitCode = 1;
    return;
  }
  await User.create({
    name: username,
    email,
    username,
    password: await bcrypt.hash(password, 12),
    role: "admin",
    isVerified: true,
  });
  console.log("Admin created in users. Sign in with email or username.");
}
createAdmin()
  .catch(() => {
    console.error(
      "Admin setup failed. Check ADMIN_EMAIL, ADMIN_USERNAME, ADMIN_PASSWORD, database access and indexes.",
    );
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
