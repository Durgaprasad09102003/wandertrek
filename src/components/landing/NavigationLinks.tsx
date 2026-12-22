import Link from "next/link";

export default function NavigationLinks({ signedIn }: { signedIn: boolean }) {
  const links = [
    { href: signedIn ? "/dashboard" : "/", label: "Home" },
    { href: "/places", label: "Travista" },
    ...(signedIn ? [{ href: "/settings", label: "Settings" }] : []),
    ...(signedIn ? [{ href: "#planning", label: "Planning Guide" }] : []),
    { href: "#about", label: "About Us" },
  ];

  return links.map(({ href, label }) => (
    <Link key={href} href={href} className="hover:text-emerald-400">
      {label}
    </Link>
  ));
}
