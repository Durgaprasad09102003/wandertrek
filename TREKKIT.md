# TrekKit by WanderTrek

Open /tools to search 25 tools, filter by category or star a favourite. Guests can open the toolkit under the TrekKit brief. Travista, published member guide data and account settings retain their authentication checks. Admins can open /admin/tools from the Travista admin header.

## Run locally

Use Node 22 and npm from the application directory containing package.json. Run npm ci for a clean installation using package-lock.json. Preserve the existing .env.local and use .env.example as a list of variable names. Restart Next.js after environment changes.

```sh
npm run dev
```

Open http://localhost:3000/tools. For an offline check, use npm run build followed by npm start. Visit the index and the desired tool online, reload once after service worker activation and then test a reload offline. Development mode does not install the worker.

## Files and phases

| Phase | Implementation | What to check |
| --- | --- | --- |
| 1. Foundation | src/app/tools, src/features/trekkit/registry.ts, TrekKit.tsx, kit.css, shared.tsx, Help.tsx | Filter, clear, star, toggle theme, navigate a direct URL |
| 2. Local calculations | math.ts, Convert.tsx, Money.tsx, Plan.tsx, SunTimeline.tsx | Convert temperatures, check units and zones, build a budget, start a countdown |
| 3. Plans and expenses | Money.tsx, Plan.tsx, sync.ts, store.ts, src/app/api/trekkit/route.ts | Create a named plan, add bills, reload, duplicate, delete and check another account |
| 4. External data | geo.ts, Nature.tsx, Guide.tsx, src/app/api/trekkit/data and guide | Search a city, inspect weather, compare months, check cached rate dates |
| 5. Planning | Plan.tsx, Nature.tsx, MapView.tsx | Reorder stops, enter a semicolon-separated route, check leave dates and export ICS |
| 6. International and utility | World.tsx, reference.ts, Files.tsx, src/app/api/trekkit/translate | Compare plugs, use offline phrases, open GPS on a phone, process local PDFs and QR codes |
| 7. Operations | src/app/admin/tools, src/app/api/trekkit/reference, public/trek-sw.js, public/tools.webmanifest, scripts/trekkit-* | Review reference data, check permissions, production cache and tests |

Component paths without a directory are relative to src/features/trekkit. The dynamic slug route statically generates each registered tool and its metadata. Site integration changes are in src/components/landing/NavigationLinks.tsx and src/app/admin/places/layout.tsx. Dependency and script changes are in package.json and package-lock.json. The root README points here.

The project uses its existing Next.js, React, Tailwind, Mongoose, Lucide, Zod, qrcode, Playwright Core and tsx packages. Added date-fns, @date-fns/tz, countries-and-timezones, suncalc, leaflet, react-leaflet, recharts, jspdf, pdf-lib, world-countries and types for Leaflet and SunCalc. Heavy components and export modules load on demand.

## Server configuration

- MONGODB_URI, APP_URL and JWT_SECRET come from the existing application. Set APP_URL to the exact deployment origin. Account and admin features use the existing session cookie. Local tools can continue in guest mode if the database cannot be reached.
- OPENROUTESERVICE_API_KEY enables road routing and point-of-interest lookup via api.heigit.org. Never place this value in client code or a NEXT_PUBLIC variable. Without routing, distances use great-circle segments. For a nearby search, public Overpass is a fallback. If both are unavailable the user can open a separate map search.
- LIBRETRANSLATE_API_URL is optional. Set it to the trusted HTTPS origin of a LibreTranslate server that accepts POST /translate. LIBRETRANSLATE_API_KEY is optional for instances requiring authentication. Live translation sends the requested phrase to that provider only on demand. The small built-in phrasebook covers English, Hindi, Telugu and Spanish. Browser voice playback is not included.
- No paid Google Places or AI service is called by TrekKit. Avoid sending personal data in location queries. Search text and coordinates can be present in request logs. Redact query strings at the hosting layer and set log retention accordingly.

## Providers and deployment checks

Use the existing Netlify Next.js build configuration or a Node-capable Next.js host. Set the secrets in hosting settings separately from local development, allow database connections and use HTTPS. Build with npm run build. Deploy the Next.js runtime and public assets together. Static-only hosting cannot serve the API handlers. Confirm permissions and quotas before making the app public.

- [HeiGIT](https://account.heigit.org/info/plans) handles directions and nearby searches. Verify current plan permissions and request quotas in the account. The application uses the [new provider paths](https://ask.openrouteservice.org/t/deprecating-api-openrouteservice-org-in-favour-of-api-heigit-org/7912). No application-level route or nearby result caching.
- [Open-Meteo](https://open-meteo.com/en/terms) free hosted endpoints are for qualifying non-commercial use. For commercial deployment replace these endpoints with a licensed service or approved self-hosted instance first. Weather and CAMS air quality are revalidated every 15 minutes, city search and archive climate daily. Displayed forecasts are model data. No official severe weather alerts are generated.
- [Frankfurter](https://frankfurter.dev/) reference rates revalidate hourly. Local fallback retains the last successful rate and its date. [Nager.Date](https://date.nager.at/Api) holidays revalidate daily. Enter missing regional holidays manually.
- Preserve [OpenStreetMap attribution](https://www.openstreetmap.org/copyright). Never prefetch or cache public map tiles for offline use. Review [tile policy](https://operations.osmfoundation.org/policies/tiles/) and [Overpass capacity](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html) before increasing traffic. Move to dedicated infrastructure for high usage.
- The country lookup uses [world-countries](https://github.com/mledoze/countries) with ODbL attribution. Initial electrical references cover ten countries. Check [World Standards](https://www.worldstandards.eu/electricity/plug-voltage-by-country/) and current local guidance. Emergency numbers cover India, the United States and the United Kingdom. Links to official sources appear in the assistant. Confirm each source before updating the admin JSON.

## Saving, privacy and limits

The registry supplies tool identifiers and routes. All named plans for an account share a validated MongoDB document in TrekBook. Write operations check the session, origin, owner and revision. If an older tab is rejected, export the draft before refreshing. Limits include 500,000 bytes per account write and 1,500 rows per plan. Simultaneous changes do not merge. Guest plans stay in local browser storage, separate from account data. Sign in before starting a plan to synchronize it. Location assistant and file-tool form state are excluded from saved plans. Other saved tools can contain entered locations or notes. Downloaded PDFs and CSVs belong to the user.

The manager exposes aggregate opens and service successes or failures, not billing balances. Counters are approximate and include testing on the database where a test runs. Rate limits are process-local. Enforce shared limits at the hosting edge for a scaled deployment. The worker only considers public toolkit page shells and static assets. Increment its version when changing the cache policy. Do not personalize these static shells or add session data to cached responses.

The itinerary is an editable allocation based on days, pace, interests and budget. Proximity uses nearest straight-line stops. Check opening hours, travel time and route restrictions yourself before departure. Climate ranking is based on three complete years and cannot predict crowds or pricing. Country coverage varies. Offline availability depends on browser storage and previously loaded modules. Use browser print for complex-script text if the PDF font cannot display it.

## Verification

```sh
npm run test:trekkit
npm run build
node scripts/trekkit-integration.mjs
```

The integration script starts a temporary MongoDB and a production server on 127.0.0.1 port 3247, exercises permissions, stale saves and account isolation, runs the 390-pixel browser checks and then stops both processes. It needs Microsoft Edge or a Playwright-compatible BROWSER_CHANNEL and a MongoDB test binary. Set TREK_LIVE=1 to include public sample API calls and the route map check. Review the printed provider statuses. Opening the currency page can request live rates even without this flag. For an already running isolated server, set TEST_URL and run npm run test:trekkit:browser.

Use a real phone to check compass calibration and location permissions. Review provider licensing, mobile accessibility, local language PDF rendering, attempted large uploads and browser storage eviction before public release. The suite covers selected paths and does not establish complete feature or device coverage.
