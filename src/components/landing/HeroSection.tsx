import Link from "next/link";
import { Compass, Mountain, MapPin, ArrowRight, Globe2, Camera } from "lucide-react";

export default function HeroSection() {
  return (
    <section
      className="relative flex min-h-svh items-center justify-center bg-cover bg-center px-4 pt-24 pb-10 sm:px-6 sm:pt-28 sm:pb-14"
      style={{
        backgroundImage: "url('/images/travel-hero.jpg')",
      }}
    >
      {/* Background Overlay */}
      <div className="absolute inset-0 bg-black/50" />

      <div className="absolute inset-0 bg-gradient-to-t from-[#081310] via-transparent to-black/40" />

      {/* Hero Content */}
      <div className="relative z-10 mx-auto w-full min-w-0 max-w-5xl text-center">
        <div className="mb-5 sm:mb-8 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 sm:px-5 py-2 text-xs sm:text-sm backdrop-blur-md">
          <Globe2 size={16} className="text-emerald-400" />
          The World Is Yours to Explore
        </div>

        <h1 className="text-[clamp(2.125rem,9.5vw,3.75rem)] font-bold leading-[1.12] tracking-tight text-balance md:text-[clamp(3.75rem,7vw,6rem)]">
          Life is a Journey.
          <br />
          <span className="text-emerald-400">Make it an Adventure.</span>
        </h1>

        <p className="mx-auto mt-5 sm:mt-7 max-w-2xl text-sm sm:text-base leading-relaxed text-gray-200 md:text-xl">
          Discover breathtaking destinations, hidden gems, unforgettable journeys, and experiences that
          stay with you forever.
        </p>

        <div className="mx-auto mt-7 sm:mt-10 flex max-w-sm flex-col justify-center gap-3 sm:max-w-none sm:flex-row">
          <Link
            href="#destinations"
            className="flex items-center justify-center gap-3 rounded-full bg-emerald-500 px-5 py-3.5 sm:px-8 sm:py-4 font-semibold text-black transition hover:bg-emerald-400"
          >
            Start Exploring
            <ArrowRight size={20} />
          </Link>

          <Link
            href="#explore"
            className="flex items-center justify-center gap-3 rounded-full border border-white/30 bg-white/10 px-5 py-3.5 sm:px-8 sm:py-4 font-semibold backdrop-blur-md transition hover:bg-white/20"
          >
            <Compass size={20} />
            Find Your Adventure
          </Link>
        </div>

        <div className="mt-9 grid grid-cols-3 gap-2 text-xs sm:mt-14 sm:flex sm:justify-center sm:gap-8 sm:text-sm text-gray-300">
          <div className="flex flex-col items-center gap-2 sm:flex-row">
            <Mountain size={19} className="text-emerald-400" />
            Explore Nature
          </div>

          <div className="flex flex-col items-center gap-2 sm:flex-row">
            <MapPin size={19} className="text-emerald-400" />
            Discover Places
          </div>

          <div className="flex flex-col items-center gap-2 sm:flex-row">
            <Camera size={19} className="text-emerald-400" />
            Create Memories
          </div>
        </div>
      </div>
    </section>
  );
}
