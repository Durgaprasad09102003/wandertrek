
import Link from "next/link";
import {
  Compass,
  Mountain,
  Waves,
  Trees,
  MapPin,
  ArrowRight,
  Globe2,
  Camera,
  Backpack,
  Instagram,
  Youtube,
  Menu,
  Tent,
} from "lucide-react";

const destinations = [
  {
    name: "Manali",
    location: "Himachal Pradesh, India",
    category: "Mountains",
    image: "/images/manali.jpg",
  },
  {
    name: "Gokarna",
    location: "Karnataka, India",
    category: "Beaches",
    image: "/images/gokarna.jpg",
  },
  {
    name: "Munnar",
    location: "Kerala, India",
    category: "Nature",
    image: "/images/munnar.jpg",
  },
];

const categories = [
  {
    name: "Mountains",
    icon: Mountain,
    description: "Reach new heights",
  },
  {
    name: "Beaches",
    icon: Waves,
    description: "Chase the waves",
  },
  {
    name: "Nature",
    icon: Trees,
    description: "Reconnect with nature",
  },
  {
    name: "Camping",
    icon: Tent,
    description: "Sleep under the stars",
  },
  {
    name: "Road Trips",
    icon: Backpack,
    description: "Enjoy the journey",
  },
  {
    name: "Photography",
    icon: Camera,
    description: "Capture every moment",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#081310] text-white">

      {/* Navbar */}
      <nav className="absolute top-0 left-0 z-50 w-full border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <Compass
              size={34}
              className="text-emerald-400"
            />

            <span className="text-2xl font-bold tracking-tight">
              Wander<span className="text-emerald-400">Trek</span>
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden items-center gap-8 text-sm text-gray-200 md:flex">
            <Link href="/" className="hover:text-emerald-400">
              Home
            </Link>

            <Link href="#destinations" className="hover:text-emerald-400">
              Destinations
            </Link>

            <Link href="#explore" className="hover:text-emerald-400">
              Explore
            </Link>

            <Link href="#about" className="hover:text-emerald-400">
              About Us
            </Link>
          </div>

          {/* Authentication */}
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden text-sm text-gray-200 hover:text-white sm:block"
            >
              Login
            </Link>

            <Link
              href="/register"
              className="rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-black transition hover:bg-emerald-400"
            >
              Join Us
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section
        className="relative flex min-h-screen items-center justify-center bg-cover bg-center px-6 pt-24"
        style={{
          backgroundImage: "url('/images/travel-hero.jpg')",
        }}
      >
        {/* Background Overlay */}
        <div className="absolute inset-0 bg-black/50" />

        <div className="absolute inset-0 bg-gradient-to-t from-[#081310] via-transparent to-black/40" />

        {/* Hero Content */}
        <div className="relative z-10 mx-auto max-w-5xl text-center">

          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2 text-sm backdrop-blur-md">
            <Globe2 size={16} className="text-emerald-400" />
            The World Is Yours to Explore
          </div>

          <h1 className="text-5xl font-bold leading-tight tracking-tight sm:text-6xl md:text-8xl">
            Life is a Journey.
            <br />

            <span className="text-emerald-400">
              Make it an Adventure.
            </span>
          </h1>

          <p className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-gray-200 md:text-xl">
            Discover breathtaking destinations, hidden gems,
            unforgettable journeys, and experiences that
            stay with you forever.
          </p>

          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">

            <Link
              href="#destinations"
              className="flex items-center justify-center gap-3 rounded-full bg-emerald-500 px-8 py-4 font-semibold text-black transition hover:bg-emerald-400"
            >
              Start Exploring
              <ArrowRight size={20} />
            </Link>

            <Link
              href="#explore"
              className="flex items-center justify-center gap-3 rounded-full border border-white/30 bg-white/10 px-8 py-4 font-semibold backdrop-blur-md transition hover:bg-white/20"
            >
              <Compass size={20} />
              Find Your Adventure
            </Link>

          </div>

          <div className="mt-16 flex flex-wrap justify-center gap-8 text-sm text-gray-300">

            <div className="flex items-center gap-2">
              <Mountain size={19} className="text-emerald-400" />
              Explore Nature
            </div>

            <div className="flex items-center gap-2">
              <MapPin size={19} className="text-emerald-400" />
              Discover Places
            </div>

            <div className="flex items-center gap-2">
              <Camera size={19} className="text-emerald-400" />
              Create Memories
            </div>

          </div>
        </div>
      </section>

      {/* Destinations Section */}
      <section
        id="destinations"
        className="mx-auto max-w-7xl scroll-mt-10 px-6 py-24"
      >
        <div className="mb-12 flex flex-wrap items-end justify-between gap-5">

          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-emerald-400">
              Discover the world
            </p>

            <h2 className="text-4xl font-bold md:text-5xl">
              Popular Destinations
            </h2>

            <p className="mt-4 text-gray-400">
              Extraordinary places for your next extraordinary journey.
            </p>
          </div>

          <Link
            href="#explore"
            className="flex items-center gap-2 text-emerald-400 hover:text-emerald-300"
          >
            Explore more
            <ArrowRight size={18} />
          </Link>

        </div>

        <div className="grid grid-cols-1 gap-7 md:grid-cols-3">

          {destinations.map((destination) => (
            <article
              key={destination.name}
              className="group relative h-[420px] overflow-hidden rounded-3xl border border-white/10"
            >

              <div
                className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                style={{
                  backgroundImage: `url('${destination.image}')`,
                }}
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />

              <div className="absolute left-5 top-5 rounded-full border border-white/20 bg-black/30 px-4 py-2 text-xs backdrop-blur-md">
                {destination.category}
              </div>

              <div className="absolute bottom-0 left-0 w-full p-7">

                <h3 className="text-3xl font-bold">
                  {destination.name}
                </h3>

                <div className="mt-2 flex items-center gap-2 text-sm text-gray-300">
                  <MapPin size={16} className="text-emerald-400" />
                  {destination.location}
                </div>

              </div>
            </article>
          ))}

        </div>
      </section>

      {/* Travel Categories */}
      <section
        id="explore"
        className="scroll-mt-10 border-y border-white/5 bg-[#0d1c17] px-6 py-24"
      >
        <div className="mx-auto max-w-7xl">

          <div className="mb-14 text-center">

            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-emerald-400">
              Travel your way
            </p>

            <h2 className="text-4xl font-bold md:text-5xl">
              Find Your Adventure
            </h2>

            <p className="mt-4 text-gray-400">
              Every traveler has a different story.
              What&apos;s yours?
            </p>

          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">

            {categories.map((category) => (
              <div
                key={category.name}
                className="group rounded-2xl border border-white/10 bg-[#12241d] p-6 text-center transition duration-300 hover:-translate-y-2 hover:border-emerald-500/50"
              >

                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 transition group-hover:bg-emerald-500 group-hover:text-black">

                  <category.icon size={30} />

                </div>

                <h3 className="mt-5 font-semibold">
                  {category.name}
                </h3>

                <p className="mt-2 text-xs text-gray-400">
                  {category.description}
                </p>

              </div>
            ))}

          </div>
        </div>
      </section>

      {/* About Section */}
      <section
        id="about"
        className="mx-auto grid max-w-7xl items-center gap-14 px-6 py-24 md:grid-cols-2"
      >

        <div
          className="min-h-[450px] rounded-3xl bg-cover bg-center"
          style={{
            backgroundImage: "url('/images/adventure.jpg')",
          }}
        />

        <div>

          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.25em] text-emerald-400">
            Our philosophy
          </p>

          <h2 className="text-4xl font-bold leading-tight md:text-5xl">
            Collect Memories,
            <br />
            <span className="text-emerald-400">
              Not Things.
            </span>
          </h2>

          <p className="mt-6 leading-relaxed text-gray-400">
            WanderTrek is more than just a travel platform.
            It is a space for explorers, dreamers, adventure
            seekers, and everyone who believes that life
            is meant to be experienced.
          </p>

          <p className="mt-4 leading-relaxed text-gray-400">
            From peaceful mountains to unexplored beaches,
            we inspire you to step outside your comfort zone
            and discover the beauty of the world.
          </p>

          <Link
            href="/register"
            className="mt-8 inline-flex items-center gap-3 rounded-full bg-emerald-500 px-7 py-4 font-semibold text-black transition hover:bg-emerald-400"
          >
            Become a Wanderer
            <ArrowRight size={18} />
          </Link>

        </div>
      </section>

      {/* Call to Action */}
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
              href="/register"
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-emerald-500 px-8 py-4 font-semibold text-black transition hover:bg-emerald-400"
            >
              Join WanderTrek
              <ArrowRight size={20} />
            </Link>

          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#060e0b] px-6 pt-14">

        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-3">

          <div>

            <Link href="/" className="flex items-center gap-2">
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
              <Link href="/" className="hover:text-emerald-400">
                Home
              </Link>

              <Link href="#destinations" className="hover:text-emerald-400">
                Destinations
              </Link>

              <Link href="#explore" className="hover:text-emerald-400">
                Explore
              </Link>

              <Link href="#about" className="hover:text-emerald-400">
                About Us
              </Link>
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
              href="/register"
              className="mt-5 inline-flex items-center gap-2 text-emerald-400"
            >
              Create an Account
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

    </main>
  );
}
