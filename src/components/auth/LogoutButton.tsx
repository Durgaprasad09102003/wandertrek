"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

export default function LogoutButton({ showLabel = false }: { showLabel?: boolean }) {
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
      className={
        showLabel
          ? "flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-white/10 font-semibold text-white hover:bg-white/20"
          : "shrink-0 cursor-pointer rounded-full p-2.5 text-emerald-400 transition hover:bg-white/10 hover:text-white"
      }
    >
      <LogOut size={20} aria-hidden="true" />
      {showLabel && "Log out"}
    </button>
  );
}
