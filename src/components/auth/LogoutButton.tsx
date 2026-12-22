
"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", {
      method: "POST",
    });

    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      onClick={handleLogout}
      aria-label="Log out"
      title="Log out"
      className="shrink-0 cursor-pointer rounded-full p-2.5 text-emerald-400 transition hover:bg-white/10 hover:text-white"
    >
      <LogOut size={20} aria-hidden="true" />
    </button>
  );
}
