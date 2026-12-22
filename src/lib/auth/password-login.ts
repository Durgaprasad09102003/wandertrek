import { pendingGoogleLink } from "./google/accounts";
import "server-only";
import { activity, startLogin } from "./session";
import { digest, limit } from "./verification";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";

export async function passwordLogin(
  identifier: unknown,
  password: unknown,
  adminOnly = false,
  linkGoogle = false,
) {
  if (
    typeof identifier !== "string" ||
    typeof password !== "string" ||
    !identifier.trim() ||
    !password ||
    identifier.length > 254 ||
    password.length > 128
  )
    return null;
  await connectDB();
  const login = identifier.trim().toLowerCase();
  await limit("login:" + digest(login), 20);
  const query = login.includes("@") ? { email: login } : { username: login, role: "admin" };
  const user = await User.findOne({ ...query, isVerified: true }).select("+password");
  if (!user?.password || !(await bcrypt.compare(password, user.password))) {
    if (user) await activity(String(user._id), "Failed login attempt");
    return null;
  }
  const role = user.role === "admin" ? "admin" : "user";
  if (adminOnly && role !== "admin") return null;
  if (linkGoogle) {
    const pending = await pendingGoogleLink();
    if (!pending || pending.id !== String(user._id) || pending.email !== user.email || role === "admin")
      return null;
    return startLogin(pending.id, "link:" + pending.sid);
  }
  return startLogin(String(user._id), "password");
}
