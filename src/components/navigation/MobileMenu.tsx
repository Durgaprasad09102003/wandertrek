"use client";
import { useEffect, useId, useRef } from "react";
import { Compass, Menu, UserRound, X } from "lucide-react";
import Link from "next/link";
import NavigationLinks from "@/components/landing/NavigationLinks";
import LogoutButton from "@/components/auth/LogoutButton";

interface MobileMenuProps {
  userName?: string;
  admin?: boolean;
  landing?: boolean;
}
export default function MobileMenu({ userName, admin = false, landing = false }: MobileMenuProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    function resize() {
      if (desktop.matches) dialog.current?.close();
    }
    desktop.addEventListener("change", resize);
    return () => desktop.removeEventListener("change", resize);
  }, []);
  return (
    <>
      <button
        type="button"
        aria-label="Open navigation"
        aria-haspopup="dialog"
        aria-controls={id}
        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-current/20 transition hover:bg-emerald-400/15 lg:hidden"
        onClick={() => dialog.current?.showModal()}
      >
        <Menu size={23} aria-hidden="true" />
      </button>
      <dialog
        id={id}
        ref={dialog}
        aria-label="Navigation"
        className="mobile-navigation"
        onClick={(event) => {
          if (event.target === event.currentTarget || (event.target as Element).closest("a,button"))
            dialog.current?.close();
        }}
      >
        <div className="flex min-h-full flex-col px-5 py-4">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
            <span className="flex items-center gap-2 text-xl font-bold">
              <Compass className="text-emerald-400" size={28} />
              WanderTrek
            </span>
            <button
              type="button"
              aria-label="Close navigation"
              className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <X size={21} />
            </button>
          </div>
          {userName && (
            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-emerald-400/10 p-3">
              <UserRound className="shrink-0 text-emerald-300" size={22} />
              <span className="min-w-0 text-sm font-semibold wrap-anywhere">{userName}</span>
            </div>
          )}
          <nav aria-label="Mobile links" className="my-5 grid gap-1">
            <NavigationLinks signedIn={!!userName} mobile landing={landing} admin={admin} />
          </nav>
          <div className="mt-auto grid gap-3 border-t border-white/10 pt-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {userName ? (
              <LogoutButton showLabel />
            ) : (
              <>
                <Link
                  className="rounded-full border border-white/25 px-5 py-3 text-center font-semibold text-white"
                  href="/login"
                >
                  Login
                </Link>
                <Link
                  className="rounded-full bg-emerald-400 px-5 py-3 text-center font-semibold text-emerald-950"
                  href="/register"
                >
                  Join Us
                </Link>
              </>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
