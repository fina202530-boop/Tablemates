# TableMates Japan

## Run locally

From this folder, run:

```powershell
python server.py
```

Then open <http://127.0.0.1:8000>. Do not open `index.html` directly or use a static preview such as VS Code Live Server; registration and login require the Python server to serve both the site and its account API.

Without `DATABASE_URL`, the first run creates `data/tablemates.sqlite3`. With `DATABASE_URL`, the app uses PostgreSQL instead. Both databases store salted PBKDF2 password hashes; raw passwords are never stored. Keep local `data` backups if you want to preserve local SQLite accounts.

## Browser-only authentication demo

The **Sign Up · Demo** and **Login · Demo** navigation links open a separate learning flow at `signup.html`, `login.html`, and `account.html`. It does not call or change the existing account API or database. Demo account records and the signed-in demo session are kept in this browser's local storage; the demo password is PBKDF2-hashed in the browser rather than stored as readable text.

This is **not secure production authentication**: browser storage and client-side checks can be read or changed by the user and do not provide server-side identity verification. Use only made-up names, email addresses, and throwaway passwords—never real passwords or sensitive personal information. To clear demo accounts, remove the `tablemates.demoAccounts.v1` and `tablemates.demoSession.v1` entries from this site's browser local storage.

To try it locally, start `python server.py`, open <http://127.0.0.1:8000>, choose **Sign Up · Demo**, create an account with test-only details, then log in and confirm your name and email appear on the dashboard. Use **Logout** to end the demo session. The app's existing **Log in** button continues to use the original server-backed account flow.

## Deploy on Render

`render.yaml` configures a Python API Web Service, a Static Site matching the current `tablemates-ja16.onrender.com` hostname, a PostgreSQL database, HTTPS session cookies, and a persistent disk for community uploads. PostgreSQL stores accounts, sessions, comments, and bookings; the disk stores uploaded photos and videos. The Web Service and persistent disk are retained from the existing configuration, and the PostgreSQL plan is paid. Review all current Render plan and storage prices before creating or syncing the Blueprint. No Render resource is created by running this project locally.

1. Make sure the GitHub repository contains only this project; do not connect a home directory or parent folder with unrelated files.
2. In Render, choose **New + → Blueprint** and connect this repository. Review the `tablemates-japan` API service, `tablemates-ja16` Static Site, `tablemates-db` PostgreSQL database, and persistent upload disk.
3. Before confirming, check the current prices for the `0.5c-512mb` Web Service, its disk, and the PostgreSQL `0.1c-256mb` plan. A paid database is required for a persistent managed PostgreSQL database; the existing Web Service and disk settings may also incur charges.
4. The Blueprint wires these environment values automatically: `DATABASE_URL` (PostgreSQL connection string), `TABLEMATES_API_URL` (API host for the frontend build), `TABLEMATES_ALLOWED_ORIGIN` (frontend origin for CORS), and `TABLEMATES_BASE_URL` (frontend URL for Stripe return links). It also configures `TABLEMATES_DATA_DIR=/var/data` and `TABLEMATES_SECURE_COOKIES=1`. Do not paste database credentials into source files.
5. After deployment, open the Static Site URL and test registration, login, logout, `/api/me`, event comments, community posts, and the `/health` endpoint on the API service. Check Render logs if the health check or API requests fail.

The PostgreSQL database starts empty; the existing local `data/tablemates.sqlite3` is not automatically copied to Render. The Static Site service name in the Blueprint is based on the provided live URL. If its name in your Render dashboard is different, update the Static Site name and its `fromService` references in `render.yaml` before creating/syncing the Blueprint.

## Stripe event checkout

The site creates Stripe Checkout sessions in JPY. It uses server-side event prices, reserves up to eight seats per small-group event while checkout is open, and marks a booking paid only after Stripe confirms it. Adjust `EVENT_CAPACITIES` in `server.py` to each confirmed event's actual capacity before launch. The International New Year food gathering and the Niigata Station international food festival have ¥3,000-per-person entry tickets; food and drinks are purchased separately from each stall.

The Niigata Station festival is scheduled for March 5, 2027, with the event details and ¥3,000 entry price confirmed for public display. Verify every event's date, price, and actual capacity before enabling payment; some other displayed event details may still be samples. Checkout stays disabled unless all of the following are configured:

- `TABLEMATES_BOOKINGS_ENABLED=1`
- `STRIPE_SECRET_KEY` — use an `sk_test_...` key while testing; only use a live key after launch checks.
- `STRIPE_WEBHOOK_SECRET` — configure the webhook signing secret for `/api/stripe/webhook`.
- `TABLEMATES_BASE_URL` — the public HTTPS URL of the frontend, with no trailing slash (set automatically by the Blueprint).

In Stripe, send the `checkout.session.completed` and `checkout.session.expired` events to `https://<your-api-service>/api/stripe/webhook`. Keep keys in your local shell or deployment environment settings; never put them in the repository or share them in chat. Test a successful checkout and an abandoned checkout before enabling live payments. Stripe handles card entry; this site never stores card details. Use `python server.py --list-bookings` to review bookings and payment status.

## Community photos and videos

Signed-in members can publish one JPEG, PNG, or WebP photo (up to 5 MB) or MP4/WebM video (up to 20 MB) with a caption. Posts become public immediately; anyone can browse them. The files are stored on the persistent data disk, not in the source repository. Use the removal contact link on a post to request that it be taken down.

This is a small demo using Python's built-in HTTP server, PostgreSQL in production, and SQLite for local development. Before using it for a high-traffic or business-critical service, add production-grade request throttling, media moderation/reporting, monitoring, backups, and a supported production application server. The configured upload disk is limited to 1 GB, so plan media retention or object storage before broad public use.

## Event comments

Visitors can read comments for each event, and the comment form becomes available after that event's listed date in Japan time. Comments are stored in the configured database. Reviews are public and are not verified against bookings. When editing the event cards in `index.html`, keep the event names and dates in sync with `EVENT_DATES` in `server.py`.

To see who has registered and when each member last logged in, open a second terminal in this folder and run:

```powershell
python server.py --list-users
```

This prints member IDs, names, email addresses, registration times, and last login times. It never prints passwords or password hashes.

Press `Ctrl+C` in the server terminal to stop the local website.
