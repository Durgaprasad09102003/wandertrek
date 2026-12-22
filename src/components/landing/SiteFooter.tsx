import Link from "next/link";
import { Compass, ArrowRight } from "lucide-react";
import NavigationLinks from "./NavigationLinks";

export default function SiteFooter({ signedIn }: { signedIn: boolean }) {
  return (
    <footer className="border-t border-white/10 bg-[#060e0b] px-6 pt-14">

      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-3">

        <div>

          <Link href={signedIn ? "/dashboard" : "/"} className="flex items-center gap-2">
            <Compass size={32} className="text-emerald-400" />

            <span className="text-2xl font-bold">
              Wander<span className="text-emerald-400">Trek</span>
            </span>
          </Link>

          <p className="mt-4 max-w-sm text-sm leading-relaxed text-gray-400">
            Explore more. Worry less. Live freely.
            Your journey begins with WanderTrek.
          </p>
        </div>

        <div>

          <h3 className="mb-5 font-semibold">
            Quick Links
          </h3>

          <div className="flex flex-col gap-3 text-sm text-gray-400">
            <NavigationLinks signedIn={signedIn} />
          </div>
        </div>

        <div>

          <h3 className="mb-5 font-semibold">
            Join the Journey
          </h3>

          <p className="text-sm text-gray-400">
            Discover new places and make unforgettable memories.
          </p>

          <Link
            href={signedIn ? "#destinations" : "/register"}
            className="mt-5 inline-flex items-center gap-2 text-emerald-400"
          >
            {signedIn ? "Browse Destinations" : "Create an Account"}
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <div className="mx-auto mt-12 flex max-w-7xl flex-col items-center justify-between gap-4 border-t border-white/10 py-6 sm:flex-row">

        <p className="text-sm text-gray-500">
          © 2026 WanderTrek. All rights reserved.
        </p>

        <p className="text-sm text-gray-500">
          Powered by{" "}
          <span className="font-semibold text-emerald-400">
            DJ Studios
          </span>
        </p>
      </div>
    </footer>
  );
}
