# Camp Kenya

JavaScript, JSX, Next.js App Router, Tailwind, Supabase and Leaflet. Requires Node 22 or 24.

## Run locally

Run `npm ci`, copy .env.example to .env.local and set the project URL and publishable key. Only a public key belongs in NEXT_PUBLIC variables. Set SITE_URL to your origin without a trailing slash. Run `npm run dev`. Allow your local and deployed origins including /reset in Supabase Auth redirect settings.

For an empty Supabase project, link with the Supabase CLI and review `supabase db push --dry-run` before applying migrations in timestamp order with `supabase db push`. Reference and listing seeds are separate. Never replay seeds on the existing populated project. The public directory reads published rows through search_campsites and campsite_cards. The browser uses row level security and the signed-in user's credentials. No service key is needed.

## Checks and deployment

Run `npm test`, `npm run lint`, `npm run build`, then `npm start`. Import the branch in Vercel as Next.js, configure the three environment variables for each environment and test a preview first. Verify email links, role isolation, moderation and booking status changes with test accounts on staging before production. Confirm photo rights and review location, pricing and policy text. No online payments. Booking requests require owner confirmation. Outbox delivery is not configured.

## Data review

The two Google Places exports cover 356 IDs. The workbook has 125 unique IDs including 29 shared with the exports. All 262 database IDs match this combined set. Keep the remaining 190 candidates offline until verified. Do not commit the source exports. Missing photos use labelled generated category illustrations, never proof of property conditions.

## Administration
Sign in through /account with a confirmed administrator account. Open Manage site. Database policies enforce access. The first administrator must match the designated bootstrap email. The homepage reads home, features and contact settings. Banner URLs should point to authorised HTTPS images. Site settings are public and must never contain passwords or keys.

Location codes use the existing county, constituency and ward hierarchy. Enter constituencies before wards. On an existing hosted project the locations migration and admin editing policies were applied together. Check migration history before syncing any database.

Imports accept CSV, JSON arrays and the first XLSX sheet. Review matches and select eligible rows. Imports only create drafts. No photos, reviews or ownership credentials are imported. Photo removal detaches the database record but leaves the original storage object. Visit counts use a random session identifier and exclude browsers requesting Do Not Track or Global Privacy Control.
