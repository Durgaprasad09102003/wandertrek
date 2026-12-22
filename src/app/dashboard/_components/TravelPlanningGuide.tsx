import {
  MapPin,
  Wallet,
  CalendarDays,
  TrainFront,
  BedDouble,
  Route,
  Files,
  Backpack,
  Globe2,
  LifeBuoy,
  HeartPulse,
  CreditCard,
  Wifi,
  ListChecks,
  Download,
} from "lucide-react";

const steps = [
  [MapPin, "Destination Selection", "Research and choose the place you want to visit."],
  [Wallet, "Budgeting", "Decide on your travel budget, including travel, stay, food, and activities."],
  [CalendarDays, "Travel Dates", "Set your travel dates and check for seasonal weather conditions."],
  [TrainFront, "Transportation", "Book flights, trains, buses, or other transport modes in advance."],
  [BedDouble, "Accommodation", "Reserve hotels, hostels, or homestays based on your preferences."],
  [Route, "Itinerary", "Plan a flexible schedule with key attractions and activities."],
  [Files, "Travel Documents", "Ensure passports, visas, and travel insurance are ready."],
  [Backpack, "Packing", "Pack essentials based on the climate and planned activities."],
  [Globe2, "Local Research", "Learn about local culture, food, language basics, and customs."],
  [LifeBuoy, "Emergency Planning", "Note down emergency contacts and backup plans."],
  [HeartPulse, "Health Preparation", "Carry necessary medicines and check vaccination requirements."],
  [
    CreditCard,
    "Payment Options",
    "Prepare local currency and ensure digital payment options are available.",
  ],
  [Wifi, "Connectivity", "Arrange for internet access or local SIM cards if needed."],
  [ListChecks, "Checklist", "Double-check tickets, IDs, bookings, and packed items before leaving."],
] as const;

const checklist = [
  "WanderTrek | Travel Planning Guide",
  "Destination: ________________________    Dates: __________________",
  ...steps.map(([, title, description]) => `[ ] ${title}\r\n    ${description}`),
].join("\r\n\r\n");

export default function TravelPlanningGuide() {
  return (
    <section
      id="planning"
      aria-labelledby="planning-title"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20"
    >
      <div className="mb-10 flex flex-wrap items-center justify-between gap-6">
        <div>
          <h2 id="planning-title" className="text-3xl sm:text-4xl font-bold md:text-5xl">
            Travel Planning <span className="text-emerald-400">Guide</span>
          </h2>
          <p className="mt-4 text-gray-300">
            Everything you need to plan your perfect trip, from budgeting to packing
          </p>
        </div>
        <a
          href={`data:text/plain;charset=utf-8,${encodeURIComponent(checklist)}`}
          download="WanderTrek-Checklist.txt"
          className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-black transition hover:bg-emerald-400"
        >
          <Download size={18} aria-hidden="true" />
          Download Checklist
        </a>
      </div>
      <ol className="grid gap-4 lg:grid-cols-2">
        {steps.map(([Icon, title, description], index) => (
          <li
            key={title}
            className="flex gap-3 sm:gap-4 rounded-2xl border border-white/10 bg-[#10231a] p-4 sm:p-5"
          >
            <div className="h-fit rounded-xl bg-emerald-400/10 p-2 sm:p-3 text-emerald-400">
              <Icon size={22} aria-hidden="true" />
            </div>
            <div className="flex-1">
              <h3 className="text-base sm:text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-gray-300">{description}</p>
            </div>
            <span aria-hidden="true" className="hidden font-mono text-emerald-300/70 sm:block">
              {String(index + 1).padStart(2, "0")}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
