import Link from "next/link";
import { Compass, ArrowRight } from "lucide-react";

export default function TravelCallToAction({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="px-6 pb-24">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl border border-emerald-500/20 bg-gradient-to-br from-emerald-950 to-[#10231a] px-6 py-20 text-center">

        <Compass
          size={280}
          className="absolute -right-16 -top-16 rotate-12 text-emerald-500/5"
        />

        <div className="relative z-10">

          <h2 className="text-4xl font-bold md:text-6xl">
            Your Next Adventure
            <br />
            <span className="text-emerald-400">
              Starts Here.
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-xl text-gray-400">
            The world is waiting. Pack your bags,
            follow your curiosity, and make every
            journey count.
          </p>

          <Link
            href={signedIn ? "#destinations" : "/register"}
            className="mt-8 inline-flex items-center gap-3 rounded-full bg-emerald-500 px-8 py-4 font-semibold text-black transition hover:bg-emerald-400"
          >
            {signedIn ? "Find Your Next Trip" : "Join WanderTrek"}
            <ArrowRight size={20} />
          </Link>
        </div>
      </div>
    </section>
  );
}
