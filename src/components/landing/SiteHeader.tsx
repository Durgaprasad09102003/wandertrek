import Link from "next/link";
import { Compass, UserRound } from "lucide-react";
import LogoutButton from "@/components/auth/LogoutButton";
import NavigationLinks from "./NavigationLinks";
import MobileMenu from "@/components/navigation/MobileMenu";

export default function SiteHeader({ userName }: { userName?: string }) {
  const signedIn = Boolean(userName);
  return (
    <header className="absolute inset-x-0 top-0 z-50 border-b border-white/10">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:py-5">
        <Link href={signedIn ? "/dashboard" : "/"} className="flex shrink-0 items-center gap-2">
          <Compass className="size-7 text-emerald-400 sm:size-8" aria-hidden="true" />
          <span className="text-xl font-bold tracking-tight sm:text-2xl">
            Wander<span className="text-emerald-400">Trek</span>
          </span>
        </Link>
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-5 text-sm text-gray-200 lg:flex xl:gap-8"
        >
          <NavigationLinks signedIn={signedIn} />
        </nav>
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {userName ? (
            <>
              <UserRound className="hidden shrink-0 text-emerald-400 sm:block" size={18} />
              <span title={userName} className="max-w-40 truncate text-sm font-semibold">
                {userName}
              </span>
              <div className="hidden lg:block">
                <LogoutButton />
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden px-2 py-3 text-sm text-gray-200 hover:text-white lg:block"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="shrink-0 rounded-full bg-emerald-400 px-3 py-3 text-sm font-semibold text-black hover:bg-emerald-300 sm:px-5"
              >
                Join Us
              </Link>
            </>
          )}
          <MobileMenu userName={userName} landing />
        </div>
      </div>
    </header>
  );
}
