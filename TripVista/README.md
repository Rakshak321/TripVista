# TripVista

Travel booking simulator with a React/Vite frontend and a separate Django REST Framework backend in the sibling `backend` folder. Use Node 22.12+ or 24 for the frontend. Run `npm ci` and `npm run dev`. Build with `npm run build` and check the build with `npm run preview`. A static host must return index.html for unknown routes.

## Walkthrough

- Search for a Delhi to Mumbai flight. Select a fare, book and test TRAVEL10, WELCOME500 or SUMMER15 in the cart.
- Use Login / Create Account and choose Demo Login. Enter fictional traveller and contact data. Select Simulate payment failure, then retry. Download a receipt and open My Trips.
- Choose Demo Admin to test the dashboard. Charts use bookings from that session. Catalogue changes are scoped to this browser.
- Select List Your Property, then create an account. Enter a mobile number including its country code, a nightly rate in INR, area in square feet and one to six JPG, PNG or WebP photos (up to 5 MB each). Use zero bedrooms for a studio. Reopen submitted listings from My Properties.
- With the development server running, run `npm test`. Playwright uses installed Chrome on Windows or /usr/bin/chromium on Linux. Set CHROME for a custom executable. Override the target with the URL environment variable.

## Data and integration

- model.jsx contains pricing, date helpers and offline seed records. data.json supplies inventory templates. Routes, photos, times, hotels, reviews, seat maps and fares are illustrative. Rates and weather use ExchangeRate-API and Open-Meteo. Maps use OpenStreetMap tiles. Live features need network access. Images are bundled from images.unsplash.com.
- To use Django, set `VITE_API_URL=http://127.0.0.1:8000/api` in the frontend `.env`, start the backend using [backend/README.md](../backend/README.md), and restart Vite. The frontend then loads the Django catalogue and stores account state, bookings, properties and support requests through the API. Without `VITE_API_URL`, the browser-only demo remains available. `VITE_CATALOG_URL` remains supported for a legacy read-only catalogue.
- Hindi currently changes the main heading and search button. Visa guidance is a generic checklist with official links. Map markers indicate approximate destination centres. Inventory templates are reused across destinations and service combinations.

## Accounts and private data

- Browse and plan trips as a guest. Signing in carries the guest cart and itinerary over to the account. Account pages, wishlist saves, checkout, receipts, support requests and listings return visitors to their intended destination after login or signup. In API mode, Django JWT authentication protects account data and staff accounts access the admin API. Demo Login and Demo Admin remain local-only simulations.
- Use HTTPS, localhost or the offline file in Chrome or Edge. Browser-only accounts need Web Crypto and IndexedDB and exist only on this device. Django mode stores accounts and trip data on the configured backend. Save the recovery code from Account Settings after signup; the local backend prints email only if configured and does not send SMS.
- In browser-only mode, Google sign-in can be enabled by registering a Firebase web app, enabling Google under Authentication > Sign-in method, and adding `localhost` plus your production domain under Authorized domains. Set the Firebase web app values in `.env`. Google sign-in is hidden in Django API mode; use the Django email/password account flow there.
- src/useTravelData.js supplies the existing React context, including account-specific tables. In browser-only mode, src/accountStore.js stores encrypted profiles and separate encrypted listings with resized photos in IndexedDB. In Django mode, JWT-protected APIs store account state, bookings, properties and support requests. Remember me stores browser access tokens in local storage until logout; otherwise access lasts for the browser tab. Sign out before sharing the device. Demo Login and Demo Admin remain isolated temporary local sessions.
- Older demo profiles had no verified credentials. The app reuses the public catalogue from tv.db but ignores legacy sign-ins and private records. They remain in the old browser storage. Create a new account for private features. Clearing site data removes all local accounts, listings and legacy records.
- Keep using fictional data. Django accounts use hashed passwords and API-owned records; existing encrypted browser accounts are not automatically migrated. Property listings are private to the submitting account and never enter public inventory. Checkout, cancellations and payments remain simulated. The local backend defaults to SQLite; configure production secrets, database, HTTPS, email delivery, CORS and media storage before deployment.
- After building, run `npm run test:property` for login redirects, form validation, uploads, recovery and account isolation in Chrome.

## Open locally
Extract the ZIP and double-click TripVista.html in Chrome or Edge. The demo uses hash routing and browser storage. Live weather, maps and rates need internet. Run npm run package with Python 3 installed to regenerate both downloads on Windows or Linux. The offline HTML contains photography and local animations. Streamed video layers are omitted to keep it portable.

## Cinematic mode

The first visit to the home page starts a skippable globe sequence. Subsequent visits use a short cut. Use the sliders in the hero or the language and currency menu to replay it, change quality or disable animation. Sound is synthesized locally and starts only after interaction. Escape skips the intro. Drag a globe to rotate it or use the destination buttons. Drag the aircraft window shade or focus it and press the arrow keys.

Auto considers data saving, reduced motion, device capacity, viewport and measured frame times. High and Balanced enable muted clips and lazy Three.js scenes. Lite uses locally encoded pictures and SVG vehicles. When WebGL is unavailable the fallback preserves search, maps, seat selection and checkout. A reduced motion preference forces static presentation. Camera and animation work is suspended in hidden tabs. To inspect the 3D models on a slow computer, choose High manually.

## Plan a trip

- Hover over or focus a city in the search suggestions to see a preview. Select a globe marker or a country in Beyond borders to compare holiday packages.
- Open the compass button on desktop or Plan in the phone navigation. Find ideas lists curated suggestions by interest. Add stops here, on a destination card, or from the globe. In My route, choose your starting point and date, then drag the grips or use the arrows to reorder destinations. The flight search uses your stay lengths to calculate travel dates.
- The itinerary is saved in the guest tab or the signed-in account. Lighting preferences are shared in this browser. Experience settings lets you choose Day or Night. Auto uses Day from 6 am until 6 pm in the device's local time.
- After packaging, run npm run test:interactive for planner, globe, date, search and lighting checks in Chrome.

## Implementation

- src/config contains clip IDs and sample itineraries. MEDIA.md lists the footage and photography provenance. The destination clips, fares, card temperatures, aircraft seats and hotel walkthroughs are illustrative. Actual weather observations require a connection. Routes are drawn between approximate centres, not obtained from a directions service.
- src/cinematic contains the shared intro, camera, 3D meshes, destination pages, audio, ticket and window interactions. The ten existing lazy category modules remain under src/components/animations. Their scene selection is configured in src/data/heroConfig.js. MP4 files and posters live in public/films. Aircraft, trains, buses and cars use procedural geometry.
- The offline package uses browser storage only. Do not enter real contact or payment information. QR codes identify demo bookings and cannot be used to travel.
- npm run build produces the normal static site. npm run package also includes offline HTML and source ZIP downloads in dist. Run npm run test:motion after packaging to exercise all tabs at 320, 390, 820 and 1440 pixels. npm run test:cinema exercises destination, map, signup, wishlist and accessibility flows, then samples Chrome frame rates at desktop and mobile viewport sizes. Mobile emulation is not a physical phone benchmark. To test the full checkout against a build in PowerShell, run $env:URL='https://tripvista.test/' before npm test.
