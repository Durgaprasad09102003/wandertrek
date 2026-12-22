import Link from "next/link";
import { MapPin, ArrowRight } from "lucide-react";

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

export default function DestinationsSection() {
  return (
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
  );
}
