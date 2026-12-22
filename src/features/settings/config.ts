import { categories } from "@/features/places/fields";
export const pages = {
  profile: "My Profile",
  account: "Account Settings",
  security: "Password & Security",
  "travel-preferences": "Travel Preferences",
  notifications: "Notifications",
  appearance: "Appearance & Language",
  privacy: "Privacy & Data",
  "connected-accounts": "Connected Accounts",
  support: "Help & Support",
  "delete-account": "Delete Account",
};
export type Page = keyof typeof pages;
export type Values = Record<string, string | boolean | string[]>;
export interface AccountData {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar: string;
  phoneNumber: string;
  phoneVerifiedAt?: string;
  role: string;
  createdAt: string;
  lastLoginAt: string;
  isVerified: boolean;
  accountStatus: string;
  hasPassword: boolean;
  google: boolean;
  googleEmail: string;
  googleAvatar: string;
  googleConnectedAt: string;
  twoFactor: string;
  profile: Values;
  travelPreferences: Values;
  appearancePreferences: Values;
  notificationPreferences: Values;
  privacyPreferences: Values;
  searchHistory: string[];
  recentPlaces: string[];
  recentGoogle: boolean;
}
export interface Option {
  key: string;
  label: string;
  kind: string;
  options: string[];
  section: string;
}
function field(key: string, label: string, kind = "text", options: string[] = [], section = ""): Option {
  return { key, label, kind, options, section };
}
const select = (key: string, label: string, list: string) =>
  field(key, label, "select", list.split("|"));
const multi = (key: string, label: string, list: string[]) => field(key, label, "multi", list);
function toggles(section: string, prefix: string, list: string) {
  return list
    .split("|")
    .map((label) => field(prefix + label.replaceAll(" ", ""), label, "switch", [], section));
}
const currencies = "INR|USD|EUR|GBP|JPY|AUD|CAD|AED|SGD";
export const forms: Record<string, Option[]> = {
  profile: [
    field("firstName", "First name"),
    field("lastName", "Last name"),
    field("name", "Display name"),
    field("username", "Username"),
    field("dateOfBirth", "Date of birth", "date"),
    field("gender", "Gender"),
    field("phoneNumber", "Phone with calling code", "tel"),
    field("country", "Country"),
    field("state", "State"),
    field("city", "City"),
    field("website", "Personal website", "url"),
    field("bio", "About me", "textarea"),
  ],
  travelPreferences: [
    multi("categories", "Favourite destinations", categories),
    multi(
      "styles",
      "Travel styles",
      "Solo travel|Couple travel|Family travel|Friends trip|Group travel|Backpacking|Adventure travel|Spiritual travel|Luxury travel|Budget travel|Road trips".split(
        "|",
      ),
    ),
    select("currency", "Currency", currencies),
    field("minimum", "Minimum budget", "number"),
    field("maximum", "Maximum budget", "number"),
    select("tier", "Budget category", "Budget-friendly|Standard|Premium|Luxury|No preference"),
    multi(
      "transport",
      "Transportation",
      "Train|Bus|Flight|Car|Bike|Public transportation|Walking|Rental vehicles".split("|"),
    ),
    multi(
      "stay",
      "Accommodation",
      "Hotels|Hostels|Resorts|Homestays|Camping|Dormitories|Guest houses|Budget accommodation".split(
        "|",
      ),
    ),
    field("duration", "Trip length in days", "number"),
    select("season", "Season", "Spring|Summer|Monsoon|Autumn|Winter|Year-round"),
    field("climate", "Climate"),
    field("distance", "Travel distance"),
    field("countries", "Favourite countries"),
    field("states", "Favourite states"),
    field("home", "Starting city"),
    field("food", "Food preferences"),
    field("accessibility", "Accessibility requirements"),
    select("difficulty", "Difficulty", "Easy|Moderate|Difficult|Expert"),
    field("crowds", "Crowd preference"),
  ],
  notificationPreferences: [
    select("frequency", "Delivery frequency", "Immediately|Daily|Weekly|Monthly|Never"),
    ...toggles(
      "Email",
      "email",
      "Destination recommendations|Trending destinations|Weekend trips|Newsletters|Seasonal recommendations|Offers and promotions|Saved destination updates|Travel reminders|Product updates",
    ),
    ...toggles(
      "In app",
      "app",
      "New places|Destination updates|Personalized recommendations|Trip reminders|Saved destination alerts",
    ),
  ],
  appearancePreferences: [
    select("theme", "Theme", "System|Light|Dark"),
    select("language", "Language", "English"),
    field("region", "Country or region"),
    field("timezone", "Time zone"),
    select("currency", "Currency", currencies),
    select("date", "Date format", "DD/MM/YYYY|MM/DD/YYYY|YYYY-MM-DD"),
    select("time", "Time format", "12-hour|24-hour"),
    select("temperature", "Temperature", "Celsius|Fahrenheit"),
    select("distance", "Distance", "Kilometres|Miles"),
  ],
  privacyPreferences: [
    field("startingCity", "Manual starting city"),
    ...toggles(
      "Location and personalization",
      "",
      "Location recommendations|Personalized recommendations|Travel interests|Search recommendations|Optional analytics|Marketing personalization|Store history",
    ),
  ],
};
export const sections: Record<string, string> = {
  profile: "profile",
  "travel-preferences": "travelPreferences",
  appearance: "appearancePreferences",
  notifications: "notificationPreferences",
  privacy: "privacyPreferences",
};
export const reasons = [
  "I no longer use WanderTrek",
  "I created another account",
  "Privacy concerns",
  "Technical issues",
  "Too many notifications",
  "Not satisfied with the service",
  "Other",
  "Prefer not to say",
];
export const supportCategories = [
  "Contact support",
  "Report a problem",
  "Feedback",
  "Incorrect destination",
  "Account recovery",
  "Privacy",
];
export function localDate(value: string, prefs: Values, time = true) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: String(prefs.timezone || "UTC"),
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: prefs.time === "12-hour",
    }).formatToParts(date);
    const d = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return (
      String(prefs.date || "DD/MM/YYYY")
        .replace("DD", d.day)
        .replace("MM", d.month)
        .replace("YYYY", d.year) +
      (time ? " " + d.hour + ":" + d.minute + " " + (d.dayPeriod || "") : "")
    );
  } catch {
    return value.slice(0, 10);
  }
}
