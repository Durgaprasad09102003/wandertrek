import type { Tool } from "./registry";
const tips = [
  "Choose two currency codes and enter an amount. Frankfurter reference rates may differ from the price your bank offers. The displayed date belongs to the rate.",
  "Enter a temperature, including negative values. Calculations use Celsius as the intermediate scale. Values below absolute zero are rejected.",
  "Select a measurement family first. Units convert through their base measure. Litres per 100 km uses the reciprocal of distance per litre.",
  "Choose a city in the time zone list and save it. Leave the date blank for a live clock. Offsets follow the selected date, including daylight saving changes.",
  "Enter costs for the entire group except room rates and daily food. Lodging multiplies nights by rooms and rate. Enter actual spending to compare.",
  "List distinct names separated by commas. Enter each bill once. Use Shares and enter zero for anyone excluded. Totals are rounded cumulatively to keep every cent accounted for.",
  "Use New to start another trip. Enter the price and the number of budget currency units per bill currency unit. Statistics include all entries even when you filter the list.",
  "Enter one-way distance and total tolls and parking for the whole trip. Electric use is distance × kWh per 100 km ÷ 100. Mileage uses kilometres even when distance is entered in miles.",
  "Set a departure and savings target. The emergency buffer increases the target. Projections spread monthly deposits across 30.44 days.",
  "Enter a city or use GPS, then select Explore. Open-Meteo model forecasts can change. Check official sources for warnings.",
  "Choose a date and city. SunCalc estimates solar events using a level horizon. Local terrain can shift the visible sunrise.",
  "Enter the temperature you like and a rain preference. The ranking penalizes distance from this temperature and higher rainfall. It uses three historical years. Published guide information is available to members for matching destinations.",
  "Select a city to see US AQI and pollutant estimates from CAMS via Open-Meteo. Follow the linked AirNow guidance and local advisories.",
  "Explore a date for local moon and night times. Look for low illumination and low cloud cover during astronomical darkness. Phase dates are approximations.",
  "Separate cities with semicolons. Order stops by distance, then build a schedule. Review travel times, drag entries into order and edit estimated costs before you leave.",
  "Choose a travel mode and enter cities or latitude,longitude. Optional stops use semicolons. HeiGIT routes follow mapped roads and paths. Straight distances use a spherical Earth model.",
  "Choose a category and radius. Results use mapped points from OpenStreetMap via HeiGIT or Overpass. Confirm availability and opening times before travelling.",
  "Add public or company holidays and mark your weekly days off. Leave is counted only on working days. Results span the selected year and show the top 20 breaks of up to 60 days.",
  "Choose conditions and generate a list. Suggestions use your travel type, activities and weather. Check each item as you pack it.",
  "Set local departure time and select the destination time zone. Save a copy for each trip. Download an ICS file to add your departure to a calendar.",
  "Select a country name to browse the bundled world-countries dataset. Border and currency details may change.",
  "Compare the plug types and the device input label. Reference coverage is limited. Check local sockets and device specifications before connecting equipment.",
  "Select a language pair and tap a stored phrase. Only use online translation for text you are comfortable sending to the configured provider.",
  "Allow location or compass access when prompted. Absolute orientation requires compatible hardware. GPS accuracy varies. Verify location before sharing.",
  "Choose files in order, adjust rotation and optionally enter page numbers. For a QR code, paste the complete text or link. Anyone with the code can read it.",
];
export default function Help({ tool }: { tool: Tool }) {
  return (
    <section className="no-print tk-panel">
      <h3>How to use {tool.name}</h3>
      <p>{tips[tool.id - 1]}</p>
      <h3>Common questions</h3>
      <details>
        <summary>Where is my work saved?</summary>
        <p>
          {tool.id >= 24
            ? "This tool keeps input in the current page only."
            : "Guests save plans in this browser. Clearing site data removes them. Sign in before starting to save plans to your account. Guest drafts stay separate."}
        </p>
      </details>
      <details>
        <summary>Can I use this offline?</summary>
        <p>
          {tool.offline
            ? "Open this tool online first. Core local features can work on a return visit if your browser keeps the cached files. Maps, online searches and account sync require a connection."
            : "Live results require a connection. Check the timestamp for any previously saved result."}
        </p>
      </details>
    </section>
  );
}
