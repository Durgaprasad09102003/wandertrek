import { Mountain, Waves, Trees, Camera, Backpack, Tent } from "lucide-react";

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

export default function TravelCategories() {
  return (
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
  );
}
