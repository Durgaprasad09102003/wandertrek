import MobileMenu from "@/components/navigation/MobileMenu";
import { account } from "@/lib/auth/session";
import "@/features/places/places.css";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/access";
import { logout } from "../actions";
export const metadata = { robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const a = await account();
  return (
    <div className="explorer" data-theme={a?.user.appearancePreferences?.theme}>
      <header className="wrap flex flex-wrap items-center gap-5 py-5">
        <Link href="/admin/places" className="accent mr-auto text-xl">
          Travista / Admin
        </Link>
        <div className="hidden items-center gap-5 lg:flex">
          <Link href="/places">Explorer ↗</Link>
          <Link href="/admin/tools">TrekKit</Link>
          <Link href="/settings">Settings</Link>
          <form action={logout}>
            <button className="pill">Sign out</button>
          </form>
        </div>
        <MobileMenu userName={a?.user.name} admin />
      </header>
      {children}
    </div>
  );
}
