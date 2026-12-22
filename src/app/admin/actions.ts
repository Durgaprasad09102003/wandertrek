"use server";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth/session";
import { passwordLogin } from "@/lib/auth/password-login";
export async function login(form: FormData) {
  const role = await passwordLogin(form.get("username"), form.get("password"), true);
  if (role === "challenge") redirect("/verify-login");
  if (role !== "admin") redirect("/admin/login?error=invalid");
  redirect("/admin/places");
}
export async function logout() {
  await signOut();
  redirect("/login");
}
