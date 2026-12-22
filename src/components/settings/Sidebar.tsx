"use client";
import {
  UserRound,
  Settings,
  ShieldCheck,
  Backpack,
  Bell,
  Languages,
  Lock,
  Link2,
  LifeBuoy,
  Trash2,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { pages } from "@/features/settings/config";
import Link from "next/link";
const icons = [
  UserRound,
  Settings,
  ShieldCheck,
  Backpack,
  Bell,
  Languages,
  Lock,
  Link2,
  LifeBuoy,
  Trash2,
];
export default function Sidebar() {
  const path = usePathname(),
    router = useRouter();
  const links = Object.entries(pages);
  return (
    <nav aria-label="Settings" className="lg:sticky lg:top-4">
      <select
        aria-label="Settings section"
        className="lg:hidden"
        value={path}
        onChange={(e) => {
          if (document.querySelector("[data-dirty=true]") && !confirm("Discard your changes?")) {
            e.target.value = path;
            return;
          }
          router.push(e.target.value);
        }}
      >
        {links.map(([key, title]) => (
          <option key={key} value={"/settings/" + key}>
            {title}
          </option>
        ))}
      </select>
      <div className="panel side hidden !p-3 lg:grid">
        {links.map(([key, title], i) => {
          const Icon = icons[i],
            url = "/settings/" + key;
          return (
            <Link
              key={key}
              href={url}
              aria-current={path === url ? "page" : undefined}
              className={
                "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold " +
                (path === url ? "active " : "") +
                (key === "delete-account" ? "mt-3 border-t rule !text-rose-600" : "")
              }
            >
              <Icon size={18} />
              {title}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
