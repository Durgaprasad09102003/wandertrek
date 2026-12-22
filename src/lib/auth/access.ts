import "server-only";
import { account } from "./session";
import { redirect } from "next/navigation";
export async function getCurrentUser() {
  return (await account())?.user ?? null;
}

export async function currentAdmin() {
  const a = await account();
  return a?.admin ? a.id : null;
}
export async function isAdmin() {
  return Boolean(await currentAdmin());
}
export async function requireAdmin() {
  const id = await currentAdmin();
  if (!id) redirect("/admin/login");
  return id;
}

export async function requireMember() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return { name: user.name };
}
