import Link from "next/link";
import { Home, Backpack, Compass, Settings, BookOpen, Info, LayoutDashboard, ChevronRight } from "lucide-react";
interface NavigationProps {
  signedIn: boolean;
  mobile?: boolean;
  landing?: boolean;
  admin?: boolean;
}
export default function NavigationLinks({
  signedIn,
  mobile = false,
  landing = true,
  admin = false,
}: NavigationProps) {
  const home = signedIn ? "/dashboard" : "/";
  const section = landing ? "" : home;
  const links = [
    { href: home, label: "Home", icon: Home },
    ...(signedIn ? [{ href: "/tools", label: "TrekKit", icon: Backpack }] : []),
    ...(admin ? [{ href: "/admin/tools", label: "Manage TrekKit", icon: Settings }] : []),
    ...(signedIn ? [{ href: "/places", label: "Travista", icon: Compass }] : []),
    ...(admin ? [{ href: "/admin/places", label: "Manage destinations", icon: LayoutDashboard }] : []),
    ...(signedIn
      ? [
          { href: section + "#planning", label: "Planning Guide", icon: BookOpen },
          { href: "/settings", label: "Settings", icon: Settings },
        ]
      : []),
    { href: section + "#about", label: "About Us", icon: Info },
  ];
  return links.map(({ href, label, icon: Icon }) => (
    <Link
      key={href}
      href={href}
      className={
        mobile
          ? "flex min-h-12 items-center gap-3 rounded-xl px-3 py-3 text-base font-medium text-white transition hover:bg-white/10 focus-visible:bg-white/10"
          : "hover:text-emerald-400"
      }
    >
      {mobile && <Icon size={20} aria-hidden="true" className="shrink-0 text-emerald-400" />}
      {label}
      {mobile && <ChevronRight size={16} aria-hidden="true" className="ml-auto text-white/45" />}
    </Link>
  ));
}
