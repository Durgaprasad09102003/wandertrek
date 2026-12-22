import MobileMenu from "@/components/navigation/MobileMenu";
import "@/features/places/places.css";
import "./settings.css";
import { account } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import Sidebar from "@/components/settings/Sidebar";
import Link from "next/link";
import LogoutButton from "@/components/auth/LogoutButton";
import { Compass, ArrowLeft } from "lucide-react";
export const metadata = { title: "Settings | WanderTrek", robots: { index: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const a = await account();
  if (!a) redirect("/login");
  const home = a.admin ? "/admin/places" : "/dashboard";
  return (
    <div className="explorer settings" data-theme={a.user.appearancePreferences?.theme}>
      <header className="border-b rule bg-[var(--paper)]">
        <div className="wrap flex items-center gap-3 py-4">
          <Link href={home} className="mr-auto flex items-center gap-2 text-lg font-bold">
            <Compass className="accent" />
            WanderTrek
          </Link>
          <div className="hidden items-center gap-4 lg:flex">
            <Link href="/places" className="accent">
              Travista
            </Link>
            <LogoutButton />
          </div>
          <MobileMenu userName={a.user.name} admin={a.admin} />
        </div>
      </header>
      <div className="wrap py-7 lg:py-10">
        <Link href={home} className="muted inline-flex items-center gap-2">
          <ArrowLeft size={15} />
          Back to dashboard
        </Link>
        <h1 className="mb-7 mt-3 text-4xl font-bold tracking-tight">Settings</h1>
        <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
          <Sidebar />
          <main className="min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
