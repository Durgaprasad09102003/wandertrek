import Link from "next/link";
import { Compass, UserRound, Settings } from "lucide-react";
import LogoutButton from "@/components/auth/LogoutButton";
import NavigationLinks from "./NavigationLinks";

export default function SiteHeader({ userName }: { userName?: string }) {
  const home = userName ? "/dashboard" : "/";

  return (
    <nav className="absolute top-0 left-0 z-50 w-full border-b border-white/10">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-3 sm:px-5 py-5">
        {/* Logo */}
        <Link href={home} className="flex items-center gap-2">
          <Compass size={34} className="text-emerald-400" />

          <span className="text-lg sm:text-2xl font-bold tracking-tight">
            Wander<span className="text-emerald-400">Trek</span>
          </span>
        </Link>

        {/* Navigation Links */}
        <div className="hidden items-center gap-8 text-sm text-gray-200 lg:flex">
          <NavigationLinks signedIn={Boolean(userName)} />
        </div>

        <Link href="/places" className="text-xs text-emerald-300 lg:hidden">
          Travista
        </Link>
        {userName ? (
          <div className="flex min-w-0 items-center gap-2 pl-2">
            <Link aria-label="Settings" href="/settings" className="lg:hidden">
              <Settings size={18} />
            </Link>
            <UserRound
              size={18}
              className="hidden shrink-0 text-emerald-400 sm:block"
              aria-hidden="true"
            />
            <span className="max-w-44 truncate text-sm font-semibold" title={userName}>
              {userName}
            </span>
            <LogoutButton />
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden text-sm text-gray-200 hover:text-white sm:block">
              Login
            </Link>

            <Link
              href="/register"
              className="rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-black transition hover:bg-emerald-400"
            >
              Join Us
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
