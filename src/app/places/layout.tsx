import MobileMenu from "@/components/navigation/MobileMenu";
import { isAdmin } from "@/lib/auth/access";
import { Plus, Settings2 } from "lucide-react";
import "@/features/places/places.css";
import { Compass, Settings } from "lucide-react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/access";
import LogoutButton from "@/components/auth/LogoutButton";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const [user, admin] = await Promise.all([getCurrentUser(), isAdmin()]);
  return (
    <div className="explorer" data-theme={user?.appearancePreferences?.theme}>
      <header className="wrap flex items-center justify-between gap-2 py-4">
        <Link
          href={admin ? "/admin/places" : user ? "/dashboard" : "/"}
          className="flex items-center gap-2 text-base sm:text-xl font-bold"
        >
          <Compass className="accent" />
          WanderTrek
        </Link>
        <div className="hidden min-w-0 lg:flex">
          {user ? (
            <div className="flex min-w-0 items-center gap-2">
              <Link href={admin ? "/admin/places" : "/dashboard"} className="accent">
                Dashboard
              </Link>
              <span className="hidden truncate sm:inline">{user.name}</span>
              <Link href="/settings" aria-label="Settings">
                <Settings size={18} />
              </Link>
              <LogoutButton />
            </div>
          ) : (
            <Link href="/login" className="pill">
              Sign in
            </Link>
          )}
        </div>
        <MobileMenu userName={user?.name} admin={admin} />
      </header>
      {admin && (
        <nav aria-label="Manage Travista" className="wrap mb-4 flex flex-wrap items-center gap-3">
          <strong className="mr-auto max-sm:w-full">Travista admin</strong>
          <Link className="pill primary" href="/admin/places/create">
            <Plus size={16} />
            Add destination
          </Link>
          <Link className="pill" href="/admin/places">
            <Settings2 size={16} />
            Manage destinations
          </Link>
        </nav>
      )}
      {children}
    </div>
  );
}
