export const categories = [
  "Converters",
  "Budget & Expenses",
  "Weather & Nature",
  "Trip Planning",
  "International Travel",
  "Travel Utilities",
];
const colors = [
  "#2563eb",
  "#15803d",
  "#c4510b",
  "#8041cc",
  "#087e7b",
  "#4f46e5",
];
const entries = [
  [
    "currency-converter",
    "Currency Converter",
    "Compare current reference rates across currencies.",
    "Banknote",
    "Frankfurter",
  ],
  [
    "temperature-converter",
    "Temperature Converter",
    "Switch between Celsius, Fahrenheit and Kelvin.",
    "Thermometer",
  ],
  [
    "unit-converter",
    "Universal Unit Converter",
    "Compare distances, weights, volumes, speed and mileage.",
    "Ruler",
  ],
  [
    "world-clock",
    "World Clock",
    "Compare cities and plan across time zones.",
    "Clock",
  ],
  [
    "trip-budget-calculator",
    "Trip Budget Calculator",
    "Estimate your daily and per-person costs.",
    "Wallet",
  ],
  [
    "expense-splitter",
    "Group Expense Splitter",
    "Track shared bills and settle up with friends.",
    "Users",
  ],
  [
    "expense-tracker",
    "Travel Expense Tracker",
    "Log daily spending against a trip budget.",
    "Receipt",
  ],
  [
    "fuel-calculator",
    "Fuel Cost & Mileage",
    "Price a road trip by fuel or electricity use.",
    "Fuel",
  ],
  [
    "travel-savings-calculator",
    "Travel Savings Calculator",
    "Turn your travel goal into a savings schedule.",
    "PiggyBank",
  ],
  [
    "weather",
    "Weather Explorer",
    "Check hourly conditions and a seven-day forecast.",
    "CloudSun",
    "Open-Meteo",
  ],
  [
    "sunrise-sunset",
    "Sunrise, Sunset & Golden Hour",
    "Find daylight and the best light for photographs.",
    "Sunrise",
  ],
  [
    "best-time-to-visit",
    "Best Time to Visit",
    "Compare months using historical rain and temperature.",
    "CalendarRange",
    "Open-Meteo",
  ],
  [
    "air-quality",
    "Air Quality Checker",
    "Review forecast US AQI and pollutant levels.",
    "Wind",
    "Open-Meteo",
  ],
  [
    "stargazing",
    "Stargazing & Moon Planner",
    "Explore lunar phases and dark sky windows.",
    "Moon",
  ],
  [
    "trip-planner",
    "Smart Trip Planner",
    "Build and arrange your daily itinerary.",
    "Map",
  ],
  [
    "route-calculator",
    "Distance & Route Calculator",
    "Map a road trip, walk or bike ride with stops.",
    "Route",
    "OpenRouteService",
  ],
  [
    "nearby-places",
    "Nearby Places Finder",
    "Locate services and attractions around you.",
    "MapPin",
    "HeiGIT / Overpass",
  ],
  [
    "leave-planner",
    "Long Weekend & Leave Planner",
    "Make the most of holidays and days off.",
    "CalendarDays",
  ],
  [
    "packing-checklist",
    "Smart Packing Checklist",
    "Build a packing list for your destination and weather.",
    "Backpack",
  ],
  [
    "travel-countdown",
    "Travel Countdown",
    "Count down to departure in the right time zone.",
    "Timer",
  ],
  [
    "country-explorer",
    "Country Explorer",
    "Look up capitals, languages, area and borders.",
    "Globe",
  ],
  [
    "power-plug-finder",
    "Power Plug & Adapter Finder",
    "Compare outlets, voltage and frequency.",
    "Plug",
  ],
  [
    "travel-translator",
    "Travel Translator & Phrasebook",
    "Save useful phrases for conversations abroad.",
    "Languages",
  ],
  [
    "travel-assistant",
    "Compass, GPS & Emergency Finder",
    "Check your heading and share your position.",
    "Compass",
  ],
  [
    "pdf-qr-toolkit",
    "Travel PDF & QR Toolkit",
    "Combine documents and create QR codes on device.",
    "QrCode",
  ],
];
export const tools = entries.map(
  ([slug, name, description, icon, provider], i) => {
    const group = [4, 9, 14, 20, 23, 25].findIndex((n) => i < n);
    return {
      id: i + 1,
      slug,
      name,
      description,
      icon,
      provider,
      category: categories[group],
      color: colors[group],
      route: "/tools/" + slug,
      offline: !provider,
      featured: [0, 4, 9, 18].includes(i),
      enabled: true,
      order: i + 1,
      maintenance: "",
      keywords: [
        name,
        slug.replaceAll("-", " "),
        categories[group],
        provider || "offline",
      ],
      loginToSync: true,
    };
  },
);
export type Tool = (typeof tools)[number];
export type Config = Pick<
  Tool,
  "enabled" | "featured" | "order" | "description" | "maintenance"
>;
export type Fields = Record<string, string>;
export type Book = { values: Fields; rows: Fields[] };
export type Library = Record<string, Book>;
export type Kit = {
  reference?: import("./reference").Reference;
  id: number;
  v: Fields;
  rows: Fields[];
  set: (f: Fields) => void;
  update: (rows: Fields[]) => void;
  replace: (b: Book) => void;
};
export const empty = (): Book => ({ values: {}, rows: [] });
export const interests = [
  "Food",
  "Nature",
  "History",
  "Shopping",
  "Adventure",
  "Culture",
];
