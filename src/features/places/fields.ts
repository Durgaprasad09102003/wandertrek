export const categories =
  "Mountains|Beaches|Waterfalls|Temples|Hill Stations|Historical Places|Forests|Wildlife|National Parks|Lakes|Rivers|Caves|Deserts|Islands|Adventure|Trekking|Camping|Pilgrimage|Cities|Villages|Hidden Gems|Viewpoints|Heritage Sites|Scenic Roads|Amusement Parks|Museums|Gardens|Cultural Destinations".split(
    "|",
  );
export const months =
  "January February March April May June July August September October November December".split(" ");
export const facilities =
  "Parking|Public toilets|Drinking water|Restaurants|Rest areas|Lockers|Changing rooms|Medical facilities|ATMs|Petrol stations|EV charging stations|Mobile coverage|Internet|Wheelchair access|Guides|Luggage storage".split(
    "|",
  );
export const travellers =
  "Solo|Couples|Families|Children|Seniors|Adventure|Budget|Photographers|Pilgrims|Public transport|Accessibility".split(
    "|",
  );
export const steps =
  "Basic information|Location and categories|Cover image|About and history|Climate and weather|Best time to visit|Timings and entry fees|Transportation|Activities|Nearby attractions|Accommodation and food|Budget|Itineraries|Facilities and safety|Traveller suitability|Festivals and FAQs|Photo gallery|YouTube videos|SEO and sources|Preview and publish".split(
    "|",
  );
export const choices: Record<string, string[]> = {
  difficulty: ["Easy", "Moderate", "Difficult", "Expert"],
  season: ["Spring", "Summer", "Monsoon", "Autumn", "Winter", "Year-round"],
  entry: ["Free", "Paid"],
  yes: ["Yes", "No"],
  mode: ["Train", "Bus", "Flight", "Car or bike", "Local"],
  distanceType: ["Road", "Straight-line"],
  level: ["Highly recommended", "Moderate", "Not recommended"],
  status: ["Available", "Unavailable", "Unknown"],
  fit: ["Suitable", "Partially suitable", "Unsuitable", "Unknown"],
  kind: ["Official", "Admin uploaded", "External"],
  tier: ["Budget", "Standard", "Luxury"],
  stay: [
    "Budget hotel",
    "Premium hotel",
    "Resort",
    "Hostel",
    "Homestay",
    "Dormitory",
    "Camping",
    "Guest house",
    "Pilgrim accommodation",
  ],
  event: ["Annual", "Specific date"],
};
export interface Field {
  key: string;
  label: string;
  type: string;
}
export interface Group {
  step: number;
  key: string;
  label: string;
  fields: Field[];
  repeat: boolean;
  fixed?: string[];
}
export type Row = Record<string, string>;
export interface EditorData {
  name: string;
  description: string;
  shortDescription: string;
  alternativeNames: string;
  tags: string[];
  categories: string[];
  history: string;
  highlights: string;
  officialWebsite: string;
  lastVerifiedAt: string;
  youtubeSearchKeywords: string;
  isFeatured: boolean;
  isTrending: boolean;
  isHiddenGem: boolean;
  autoVideos: boolean;
}

export interface Destination extends EditorData {
  _id: string;
  placeId: string;
  slug: string;
  status: "draft" | "published" | "unpublished";
  createdAt: string;
  updatedAt: string;
  viewCount: number;
  deletedAt?: string;
  location: Row;
  coverImage: Row;
  seo: Row;
  budget: Row;
  bestTimeToVisit: Row;
  transportation: Row;
  entryFees: Row;
  openingHours: Row;
  gallery: Row[];
  youtubeVideos: Row[];
  activities: Row[];
  nearbyAttractions: Row[];
  travellerSuitability: Row[];
}
export function rows(data: object, key: string): Row[] {
  const value = (data as Record<string, unknown>)[key];
  return value ? (Array.isArray(value) ? value : [value as Row]) : [];
}
function group(
  step: number,
  key: string,
  label: string,
  spec: string,
  repeat = false,
  fixed?: string[],
): Group {
  const fields = spec.split("|").map((part) => {
    const [key, type = "text", title] = part.split(":");
    const words = key.replace(/[A-Z]/g, (c) => " " + c.toLowerCase());
    return { key, type, label: title || words[0].toUpperCase() + words.slice(1) };
  });
  return { step, key, label, fields, repeat, fixed };
}
const photo =
  "url:image:Photo URL|alt|title|caption|source|attribution|creditUrl:url:Photographer profile|kind:kind|placeRef:text:Google place ID|photoIndex:number:Google photo position";
export const groups = [
  group(
    1,
    "basic",
    "Essentials",
    "name|alternativeNames|shortDescription:long|tags:list|isFeatured:flag:Featured|isTrending:flag:Trending|isHiddenGem:flag:Hidden gem",
  ),
  group(
    2,
    "location",
    "Location",
    "continent|country|state|district|city:text:City or village|address|postalCode|altitude|latitude:latitude|longitude:longitude",
  ),
  group(3, "coverImage", "Cover", photo),
  group(
    4,
    "story",
    "About",
    "description:long:Introduction|history:long|highlights:long:Reasons to visit",
  ),
  group(
    4,
    "about",
    "Local character",
    "geography:long|culture:long|religion:long|uniqueFeatures:long|facts:long|traditions:long|experiences:long",
  ),
  group(
    5,
    "climate",
    "General seasonal climate",
    "summerRange|winterRange|monsoon|averageRainfall|accessibility|precautions:long",
  ),
  group(
    6,
    "bestTimeToVisit",
    "Travel window",
    "season:season|bestMonths|duration:number:Recommended days|difficulty:difficulty|peakSeason|offSeason|timeOfDay|photography|trekking|waterfalls|festivalSeason|avoidMonths|closures",
  ),
  group(
    6,
    "monthlyTravelGuide",
    "Travel calendar",
    "name|level:level:Suitability|weather|temperatureRange|crowds|highlights|recommendations",
    true,
    months,
  ),
  group(
    7,
    "openingHours",
    "Opening hours",
    "allDay:yes:Open 24 hours|opening|closing|weeklyHolidays|specialHours|holidayRestrictions",
  ),
  group(
    7,
    "entryFees",
    "Entry and permits",
    "entry:entry|adult|child|foreignVisitor|photography|videography|parking|guide|permits|booking:url",
  ),
  group(7, "links", "Official links", "officialWebsite:url"),
  group(
    8,
    "transportation",
    "How to reach",
    "publicTransport:yes|withoutVehicle:yes|railwayStation|airport|busStation",
  ),
  group(
    8,
    "routes",
    "Transport options · estimated prices",
    "mode:mode|name:text:Station, airport or route|code|distance|connections|routes:long|operators|cost|transfers|lastMile|highways|roadConditions|parking|tolls|precautions|localOptions:long:Autos, taxis, buses, rentals and walking",
    true,
  ),
  group(
    9,
    "activities",
    "Activities",
    "name|image:image|description:long|estimatedCost|duration|difficulty:difficulty|minimumAge:number|safety|bestTime|booking:url",
    true,
  ),
  group(
    10,
    "nearbyAttractions",
    "Nearby places",
    "name|image:image|category|distance:number:Distance (km)|distanceType:distanceType|travelTime|description:long|slug:text:Published destination slug",
    true,
  ),
  group(
    11,
    "accommodations",
    "Where to stay",
    "name|image:image|type:stay|estimatedNightlyPrice|distance|address|facilities|contact|map:url|booking:url",
    true,
  ),
  group(
    11,
    "localFood",
    "Local food",
    "famousDishes|traditionalFood|streetFood|vegetarian|nonVegetarian|averageExpense|specialties|precautions",
  ),
  group(
    11,
    "restaurants",
    "Dishes and restaurants",
    "name|image:image|description:long|estimatedPrice|location",
    true,
  ),
  group(
    12,
    "budget",
    "Estimated budget per person",
    "currency:currency:ISO currency|minimum:number|maximum:number",
  ),
  group(
    12,
    "expenses",
    "Estimated expenses",
    "name|minimum:number|maximum:number|transportation|accommodation|food|entryTickets|localTransport|activities|shopping|miscellaneous",
    true,
    choices.tier,
  ),
  group(
    13,
    "itineraries",
    "Itinerary stops",
    "title:text:Itinerary title (repeat to group stops)|duration|day:number|time|name:text:Activity|description:long|estimatedExpenses|transport",
    true,
  ),
  group(14, "facilities", "Facilities", "name|status:status|notes", true, facilities),
  group(
    14,
    "safetyGuidelines",
    "Safety",
    "general:long|trekking|water|wildlife|weatherWarnings|restrictedAreas|photography|dressCode|permits|localRules|environment|do:long:Things to do|avoid:long:Things to avoid",
  ),
  group(14, "emergencyContacts", "Emergency contacts", "numbers|nearestHospital|nearestPoliceStation"),
  group(14, "packingList", "Things to carry", "item|notes", true),
  group(15, "travellerSuitability", "Traveller suitability", "name|status:fit|notes", true, travellers),
  group(
    16,
    "festivals",
    "Festivals and events",
    "name|recurrence:event|dates|description:long|significance|activities|crowds|precautions",
    true,
  ),
  group(16, "faqs", "Frequently asked questions", "question|answer:long", true),
  group(17, "gallery", "Gallery", photo, true),
  group(
    18,
    "discovery",
    "YouTube discovery",
    "autoVideos:flag:Discover videos automatically|youtubeSearchKeywords",
  ),
  group(
    18,
    "youtubeVideos",
    "YouTube videos",
    "url:video|title|featured:yes|exclude:yes:Exclude from discovery",
    true,
  ),
  group(19, "seo", "Search and social", "title|description:long"),
  group(19, "verification", "Verification", "lastVerifiedAt:date"),
  group(
    19,
    "informationSources",
    "Information sources",
    "name|url:url|category|verified:date|notes:long:Private verification notes",
    true,
  ),
];
export const flat = ["basic", "story", "links", "discovery", "verification"];
export const sorts: Record<string, string> = {
  recent: "Recently added",
  popular: "Most popular",
  az: "Alphabetical A–Z",
  za: "Alphabetical Z–A",
  low: "Budget: low to high",
  high: "Budget: high to low",
  views: "Most viewed",
};
export function videoId(input: string) {
  try {
    const u = new URL(input);
    if (
      u.protocol !== "https:" ||
      ![
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "youtu.be",
        "www.youtube-nocookie.com",
      ].includes(u.hostname)
    )
      return "";
    const id = u.searchParams.get("v") || u.pathname.split("/").pop() || "";
    return /^[\w-]{11}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}
export function locationText(p: Destination) {
  const l = p.location || {};
  return [l.city, l.district, l.state, l.country].filter(Boolean).join(", ") || l.address || "";
}
export function price(p: Destination) {
  const b = p.budget;
  return b?.minimum ? [b.currency, b.minimum + (b.maximum ? " – " + b.maximum : "")].join(" ") : "";
}
