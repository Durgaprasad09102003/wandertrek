import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function AboutSection({ signedIn }: { signedIn: boolean }) {
  return (
    <section
      id="about"
      className="mx-auto grid max-w-7xl items-center gap-8 lg:gap-14 px-4 sm:px-6 py-14 md:py-24 md:grid-cols-2"
    >
      <div
        className="aspect-[4/3] md:aspect-auto md:min-h-[330px] lg:h-[420px] rounded-3xl bg-cover bg-center"
        style={{
          backgroundImage: "url('/images/adventure.jpg')",
        }}
      />

      <div>
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.25em] text-emerald-400">
          Our philosophy
        </p>

        <h2 className="text-3xl sm:text-4xl font-bold leading-tight md:text-5xl">
          Collect Memories,
          <br />
          <span className="text-emerald-400">Not Things.</span>
        </h2>

        <p className="mt-6 leading-relaxed text-gray-400">
          WanderTrek is more than just a travel platform. It is a space for explorers, dreamers,
          adventure seekers, and everyone who believes that life is meant to be experienced.
        </p>

        <p className="mt-4 leading-relaxed text-gray-400">
          From peaceful mountains to unexplored beaches, we inspire you to step outside your comfort zone
          and discover the beauty of the world.
        </p>

        <Link
          href={signedIn ? "#destinations" : "/register"}
          className="mt-8 inline-flex items-center gap-3 rounded-full bg-emerald-500 px-7 py-4 font-semibold text-black transition hover:bg-emerald-400"
        >
          {signedIn ? "Explore Destinations" : "Become a Wanderer"}
          <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  );
}
