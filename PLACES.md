# Travista destination explorer

## Start locally

1. Use Node 22.20 or newer and run `npm ci` from the folder containing package.json.
2. Merge missing keys from .env.example into .env.local. Keep existing credentials. Set APP_URL to the application origin, including the scheme. Set MONGODB_URI to an Atlas database with index creation permissions. Allow the deployment network in Atlas.
3. Set a strong JWT_SECRET. For a new admin, set ADMIN_EMAIL, ADMIN_USERNAME and ADMIN_PASSWORD temporarily in .env.local and run `npm run create:admin`. Use a username without @ and a unique password of 8 or more characters up to 72 UTF-8 bytes. The script refuses to overwrite an existing account. Remove these bootstrap values afterward. Login reads verified users from MongoDB and checks bcrypt hashes. A single account may have role admin. All others default to user. Reauthenticate after this upgrade.
4. Run `npm run dev`. Visit /admin/login, then /admin/places. Add a destination and save a draft. A name is required for drafts. Add a description or short description to publish. Coordinates are decimal degrees and must be supplied together. Budget filters use destination currency, with no exchange-rate conversion. Select a currency for cross-country comparisons.
5. Guests and members can browse /places and /places/[slug]. The old /travista route redirects to /places. Nothing is seeded automatically. The admin can restore a trashed destination as a draft before publishing it again.

## Existing Travista records

Back up the database first. Stop writes during migration. Run `npm run migrate:places` to count legacy entries, then `npm run migrate:places -- --apply` to convert them. The script selects records with a string location and no place ID. It preserves the address text, assigns an ID and slug and leaves each record in draft for manual review. It is safe to resume. Review and publish from /admin/places. The old records remain outside the published listing until this is done.

## Providers

- Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET for [signed Cloudinary uploads](https://cloudinary.com/documentation/upload_images). JPEG, PNG and WebP files up to 5 MB are decoded, rotated and converted to WebP. Set the hosting body limit accordingly. Purging checks shared references before removing registered uploads. Abandoned editor uploads and failed cleanup attempts require periodic review in the PlaceAsset collection and Cloudinary. Never delete an asset still referenced by another guide.
- Enable [Places API (New)](https://developers.google.com/maps/documentation/places/web-service/place-photos) for GOOGLE_PLACES_API_KEY on the server. The picker searches for destinations and displays live photo previews. It stores a place ID and photo position. Google can change the ordering. Use a licensed stable URL or owned upload when a specific image must persist. Enter credit and alternative text. Check licensing and the provider's attribution, terms and privacy requirements before deployment.
- Enable [Maps Embed API](https://developers.google.com/maps/documentation/embed/get-started) for NEXT_PUBLIC_GOOGLE_MAPS_KEY. This key is visible to visitors. Restrict it to Maps Embed and the site's browser referrers before building. Restrict server keys to their own APIs and trusted server IP addresses where available.
- Set YOUTUBE_API_KEY for [YouTube Data API v3](https://developers.google.com/youtube/v3/docs/search/list). Enable discovery for individual guides and enter custom keywords if needed. Manually excluded URLs are removed from discovered results. Results are fetched on the server and cached for six hours. Playback opens YouTube. Configure provider quota alerts.
- Set WEATHER_API_KEY for OpenWeather current weather and [three-hour forecast](https://openweathermap.org/forecast5). Coordinates are required. The guide requests metric values and shows local observation times, with a 15-minute provider cache. Stored climate notes remain visible when live data is unavailable.
- Configure the same environment variables at deployment and rebuild for browser key changes. Keep all private keys server-side. Review deployment logs for accidental query-string logging.

## Content and API

Enter headings using #, list items using - and bold text using ** around words. HTML is rendered as text. Repeat an itinerary title to group its stops, then use the move buttons to change the order. Use the same order controls for photos, FAQs and videos. Enter a published slug to link a nearby destination. Generated distances use straight lines. Admin-entered road distances should have a source. Verification notes are private.

GET /api/places and /api/places/search accept q, page, limit (up to 48), sort, category, country, continent, state, district, season, currency, budget, difficulty, duration, Solo, Families, transport, entry and kind. Public slug subroutes are weather, videos, nearby, related and photo. Use /api/places/categories for category names. A POST to the view subroute increments a non-unique page counter.

Admin endpoints use the HttpOnly login session and a live admin role check. GET and POST /api/admin/places list and create. GET, PATCH and DELETE /api/admin/places/[id] read, update and trash. PATCH publish, unpublish or restore below the ID. POST duplicate, images (multipart file) or videos (JSON URL). Permanent DELETE requires a trashed record and permanent=true. The /api/admin/places/categories endpoint supports GET, POST and DELETE for custom choices. The built-in list stays available. Category removal retains existing assignments.

The application limiter is process-local. In production configure a shared gateway limit for login, media and API traffic, strip untrusted forwarding headers and enforce request body limits. Deploy as a Node application with dynamic routes and server-side secrets. Do not use static export.

## Verification

Run `npm run build` and `npm run test:places`. The test starts a loopback-only production server with isolated credentials and ephemeral MongoDB. The first run downloads a MongoDB binary. To include the mobile browser flow set PLACES_BROWSER to msedge or chrome with that browser installed. No Atlas data or live provider credentials are needed.
