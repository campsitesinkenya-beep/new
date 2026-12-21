# Campsites in Kenya

JavaScript, JSX, Next.js App Router, Tailwind, Supabase and Leaflet. Requires Node 22 or 24.

## Run locally

Run `npm ci`, copy .env.example to .env.local and set the project URL and publishable key. Keep keys in server variables. Set SITE_URL to your origin without a trailing slash. Run `npm run dev`. Allow your local and deployed origins including /reset in Supabase Auth redirect settings.

For an empty Supabase project, link with the Supabase CLI and review `supabase db push --dry-run` before applying migrations in timestamp order with `supabase db push`. Reference and listing seeds are separate. Never replay seeds on the existing populated project. The public directory reads published rows through search_campsites and campsite_cards. The browser uses row level security and the signed-in user's credentials. No service key is needed.

## Checks and deployment

Run `npm test`, `npm run lint`, `npm run build`, then `npm start`. Use HOSTAFRICA HCode for Next.js hosting and Supabase for the database. Connect the approved GitHub branch to a Node.js web service, set SITE_URL for production and any project overrides before building, and test on staging first. Use npm ci and npm run build, then npm start with the assigned PORT. This app requires server rendering. Verify email links, role isolation, moderation and booking status changes with test accounts on staging before production. Confirm photo rights and review location, pricing and policy text. Online checkout is limited to listing fees. Booking requests require owner confirmation. Outbox delivery is not configured.

## Data review

The two Google Places exports cover 356 IDs. The workbook has 125 unique IDs including 29 shared with the exports. All 262 database IDs match this combined set. Keep the remaining 190 candidates offline until verified. Do not commit the source exports. Missing photos use labelled generated category illustrations, never proof of property conditions.

## Administration
Sign in through /account with a confirmed administrator account. Open Manage site. Database policies enforce access. The first administrator must match the designated bootstrap email. The homepage reads home, features and contact settings. Banner URLs should point to authorised HTTPS images. Site settings are public and must never contain passwords or keys.

Location pages use counties and constituencies only. The migration 20261220010000 seeds 290 constituency names from kenya-regions 2.2.0 (MIT, licence included). It stops if the old location level contains data. Apply migrations in timestamp order on empty installations. On hosted projects check migration history first. Existing listings need a verified constituency assigned through Manage site. Empty constituency pages remain accessible and are excluded from indexing until a published camp is assigned.

## Owner dashboard
Open /host to register and submit a listing. The stepped form at /host?apply=1 saves every answer in the browser and works before sign-in. For signed-in hosts, moving between steps also saves a private `draft` campsite that follows them to other devices. No migration is needed. In /account choose My listings, then select a campsite to manage accommodation, WebP photos (3 MB maximum), prices, dates, inquiries, replies, verification and performance. Availability applies to a whole site. Both ends of the selected night range are included. Booking requests still require a host decision. Changes to listed amenities and activities save immediately. Visit totals cover only measured sessions.
Imports accept CSV, JSON arrays and the first XLSX sheet. Review matches and select eligible rows. Imports only create drafts. No photos, reviews or ownership credentials are imported. Photo removal detaches the database record but leaves the original storage object. Visit counts use a random session identifier and exclude browsers requesting Do Not Track or Global Privacy Control.

## Camper dashboard
Sign in at /account. The planner saves private wishlists or dated trips with ordered stops, nights and notes. Sharing exposes the display name, dates, notes and stops to anyone with the link. Revoking a link rotates the token. Shared pages are excluded from indexing, visit logging and referrer headers. No bookings are made when planning.

Account settings support data export, an email reset request and a browser-specific history opt-out. Email preference storage does not configure delivery. Photos use the public photos bucket. Removing an avatar unlinks it from the profile. Public file URLs may remain accessible. Review edits return to moderation under Manage site → Reviews.

## Phase 5
The WhatsApp link opens only wa.me with the listing's explicit number or a valid Kenyan mobile fallback. It never sends or pre-fills a message. Phone formatting alone cannot confirm a WhatsApp account.

Requests are unconfirmed until a host accepts. Select an accommodation type where available. One request consumes one unit for each night from check-in up to checkout, excluding checkout. Without accommodation inventory the default is one confirmed party per campsite per night. Add accommodation types and unit counts for multi-party properties. Owners cannot block a night already occupied by an accepted stay.

The private receipt URL contains a random key in the fragment. Anyone holding a guest link can read the status and cancel that stay. Signed-in campers cancel from Bookings. Do not publish receipt links. Admins review owner proof via Manage site → Verification. Use the private documents bucket for PDF or WebP files up to 5 MB.

The existing database may queue mail in email_outbox. No Resend client, delivery worker or payments are enabled. Review stale queued messages before integrating email later. Run supabase/checks/phase5.sql in a disposable test database with migrations installed. It uses test identities and rolls back.

## Phase 6
Campsites in Kenya has no built-in community feed. Migration 20261220030000 removes the empty social tables and stops if any still contain user content. Use Manage site → Group links to add labelled HTTPS links, set the display order and turn on Published. Supported destinations include Facebook groups, Telegram, WhatsApp invite links, Discord invites and Substack. Links appear on the homepage only when published. Use public invitations only.

Email campsite opens the visitor's mail client. Only the public_email field is used. This field can be edited in Campsites or My listings. Never copy an account email or a private business email into this field without consent. The live launch dataset includes matched organisation contacts from the supplied workbook. Data updates are separate from the schema migration. Claim listing is available on unowned camps and requires login and administrator approval.

Manage site → Analytics offers 7, 30 and 90 day reports. Traffic excludes opted-out browsers. Counts of saved listings and inventory are current totals. Homepage popularity is based on distinct browser sessions with campsite views over 30 days, with a minimum of three per result. Empty rankings remain hidden. Search reports omit queries containing digits, email markers or URL separators.

## Campsites in Kenya publishing guidelines

Founder [Blaire Gedi](https://x.com/BlaireGedi). The public platform email is campsitesinkenya@gmail.com. Edit the contact setting in Supabase through the admin dashboard. Keep campsite enquiries directed to each operator.

Follow [Google Search Central](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) for descriptive HTML links. Apply Koray Tuğberk Gübür’s topical map framework around finding campsites in Kenya. County, constituency, destination, camping type and campsite pages form the directory. Planning guides support decisions about cost, gear, safety and location. Connect each guide to the relevant directory page and related questions. Check links in both directions when publishing. Avoid empty location pages in the sitemap and keep wards out of navigation.

## Google indexing on HCode

Use `SITE_URL=https://www.campsitesinkenya.co.ke` in production. Set NEXT_PUBLIC_SUPABASE_URL and the runtime SUPABASE_PUBLISHABLE_KEY. The browser sends requests via the same-origin gateway. Never put a server secret in either variable. SITE_URL falls back to the live www address. In previews leave SITE_URL unset and set SITE_INDEX=off to emit noindex and disable sitemap delivery. Keep staging access restricted. Configure HTTPS and permanent redirects from the bare domain and HTTP to the www HTTPS origin, preserving paths and query strings.

The sitemap index at /sitemap.xml links to XML groups for pages, published campsites, published guides, counties, destinations and camping types. Constituencies join automatically once they have published stays. Filtered searches, private tools and empty listings stay out of the index. Each results page has a crawlable next link and its own canonical URL.

After deployment verify /robots.txt, /sitemap.xml and every child XML file on the public host. Check the homepage, a guide, a campsite and a location in Google Search Console URL Inspection and Rich Results Test. Verify domain ownership, submit the sitemap index once, then monitor indexing and duplicate canonical reports. Recheck the production URL after DNS or hosting changes.

## Google Search Console integration

1. Verify the production site in Search Console. Enable the Google Search Console API in Google Cloud and create a dedicated service account.
2. In Search Console, open Settings → Users and permissions and add the service account email with Full access to this property.
3. In HCode, store the full service account JSON as the private environment variable `GSC_SERVICE_ACCOUNT_JSON`. Preserve the escaped newlines in the JSON. Keep it out of chat, Git, browser code and NEXT_PUBLIC variables. Restrict access to production and rotate credentials regularly.
4. Set `GSC_PROPERTY=https://www.campsitesinkenya.co.ke/` for a verified URL-prefix property or `GSC_PROPERTY=sc-domain:campsitesinkenya.co.ke` for a verified domain property. Keep SITE_URL as the www origin without a trailing slash.
5. Redeploy. Confirm the production sitemap is publicly reachable, then open Admin → Manage site → Google indexing. Submit the sitemap index once, check processing and inspect a public page. Google controls crawling and indexing.

The POST endpoint /api/search-console verifies the Supabase bearer token and active admin role. JSON actions are submit, status and inspect. For inspect include a path such as /guides/camping-in-naivasha. Inspection reports the last known Google index state. It cannot request a crawl. Do not use the jobs and livestream Indexing API for directory pages.

## Internal linking and editorial review

The server builds a public Supabase link catalogue with a five-minute revalidation interval. County and constituency relationships come from assigned records. Destination matches include secondary locations. Links on area pages use shared published camps. The nearby list uses straight-line distances within 50 km, with up to four camps. Up to four other camps are ranked by shared camping types, then distance. Missing coordinates never qualify a camp for the nearby list.

Guide paragraphs may link one exact name per paragraph and up to four automatic matches per guide. Review the rendered article for context. Choose an explicit link with `[Lake Naivasha stays](/destinations/naivasha)`. Use `[Naivasha]()` to leave that paragraph unlinked. Automatic matching skips headings, URL paragraphs and paragraphs with manual links. Unsupported, self and unavailable targets render as text. Related campsite suggestions use the guide's geography and type filters.

In Admin → Manage site → Internal linking, start a scan on the deployed production origin. Keep the tab open. The browser reads sitemap groups and follows public directory links, including pagination. Three requests run at a time. Stop the scan if needed. Searches, offsite URLs and private tools are excluded. Results are session-only and cover server-rendered HTML. Page connections count distinct source and target pairs. Anchor counts include repeated navigation. Review failed requests and noindex issues before interpreting orphans, click depth and incoming counts. A gap means no direct guide link in either direction for an area or camping type. Review the visitor's needs before adding links or publishing content.

## Phase 9 operations

Apply supabase/migrations/20261220040000_growth.sql once before deploying the corresponding app. Keep existing migrations. The ck_submit function wraps the original receipt flow and stores an optional source in a private table. Use Analytics under Manage site for the ledger and source report. Only active admins can manage revenue. Use opaque entry and partner codes, never email addresses or phone numbers in tracking links.

A visit keeps its first utm_source, ref code, external hostname or direct label in session storage. Referral labels are user-provided marketing signals, unsuitable for authorising commissions. Privacy opt-outs skip attribution. Past bookings without a recorded source stay unattributed. Sessions are browser sessions, not unique people. The report counts requests created during the selected Nairobi dates, including cancellations. It separately sums receipts minus refunds by transaction date. Record only amounts received by Campsites in Kenya. Supply the booking reference to inherit its first source, or enter a fallback such as ref:partner. Listing payments verified in live mode automatically create receipts. Avoid duplicating verified refunds.

Record monthly and annual plans separately from cash receipts. One active plan contributes its monthly price or one twelfth of its annual price to MRR. End dates are exclusive. ARR is 12 times the unrounded MRR. End an old plan on its replacement's start date. The ledger editor shows the latest 100 entries. Aggregates use the whole ledger.

SEO & content checks published camps, guides and county records. It compares normalised titles, descriptions and copy of at least 60 characters. The 180-day review flag is based on record updates. Review guide topics against the internal linking report. Add redirects only from retired paths. Permanent redirects use HTTP 308 and preserve queries. The proxy caches mappings for one minute. Review image descriptions for accuracy. Search performance uses the existing Search Console credentials and the top 1,000 query/page pairs for a 28-day window ending three days ago. Query overlap is a review prompt, not a ranking diagnosis.

### Visual credits

Interface icons use lucide-react (https://github.com/lucide-icons/lucide). Camping icons missing from that set are drawn in app/icons.jsx. Logo files are in public/brand. Google and Search Console artwork comes from https://github.com/homarr-labs/dashboard-icons. Social marks come from https://github.com/simple-icons/simple-icons. The payment strip displays the supplied Visa, Mastercard, American Express and M-PESA row. Trademarks belong to their owners. Confirm payment options directly with each operator.

## Paystack for host listings

Apply 20261220050000_listing_payments.sql once after the growth migration. In the HCode server environment set SITE_URL to the HTTPS site origin, SUPABASE_SECRET_KEY to the server-only Supabase secret, PAYSTACK_MODE to test and PAYSTACK_SECRET_KEY to the corresponding Paystack test secret. No public Paystack key is required for hosted checkout. Never prefix secrets with NEXT_PUBLIC or put real values in Git.

Use the production webhook https://www.campsitesinkenya.co.ke/api/paystack/webhook and callback https://www.campsitesinkenya.co.ke/api/paystack/callback on Paystack. Use the corresponding staging origin for staging tests. Verify a test checkout under My listings → Listing on a pending or published listing. Confirm that the fee appears as paid only for that listing in test mode, inspect webhook delivery, and verify the revenue ledger is unchanged. Use live mode only after confirming the fee, domain and live webhook configuration. Live mode requires the exact production origin. Apply environment changes by redeploying.

The fee is optional and one-time per campsite per mode. The amount is locked when checkout starts. Existing pending transactions resume at the original checkout. Contact support to reconcile an expired checkout before replacing a pending record. PAYSTACK_MODE=off disables the whole integration. Only a verified live KES payment creates a receipt. There is no recurring billing, auto-publication, booking charge, payout or refund initiation. Subscribe to refund.processed and charge.success. Verified refunds including partial refunds revoke Lifetime. Reconcile historical transactions separately. Existing campsite approval rules remain in effect.

## Lifetime and founding memberships

Apply the memberships migration after listing_payments. The public plans at /pricing are Free and Lifetime. The Lifetime price is KSh 499 once per campsite, enforced in the API and the database. Remove obsolete LISTING_FEE_KES configuration. Checkout stays off until Paystack is configured. Test payments never consume badges. The first 15 distinct paying hosts earn a founding badge for their first campsite. Assignment occurs on verified live settlement under a transaction lock. Checking out does not reserve a badge. Later buyers receive identical Lifetime benefits without the badge. A listing remains subject to moderation.

Free includes direct contact, a website, availability, booking requests and three photos. Lifetime includes fifteen photos and three YouTube links. Admins can grant Standard (six photos) or Premium (ten photos and two videos) until a selected date via Memberships. These private grants do not bill automatically. Existing media is retained when an access period ends. The public listing limits the gallery to the current allowance.

Hosts set available and blocked nights in My listings. Plain nights require confirmation. The guest calendar checks accepted requests, group size and accommodation capacity. Departures can fall on blocked nights. The summary estimates one applicable general rate when available. Hosts confirm other rates and deposits. No guest payments are taken.

## Sign in with Google

The button appears by itself once Google is enabled in Supabase. Create an OAuth web client in Google Cloud with `https://<project-ref>.supabase.co/auth/v1/callback` as an authorised redirect URI, then add its client ID and secret under Supabase Authentication > Providers > Google. Allow `/account`, `/login`, `/login?listing=1` and `/host?apply=1` in the Supabase Auth redirect URLs.

## Listings without an account

`20261220203600_guest_listings.sql` lets a host send a listing before signing up. Until it is applied, the form asks for an account instead.

## Photos

`lib/places.js` lists openly licensed Wikimedia Commons photos with their credits. Google Maps photos may not be stored. With `GOOGLE_MAPS_API_KEY` set (Places API New), camp pages that have no photos of their own load up to three live, with credit. `GOOGLE_PHOTOS_PER_DAY` caps paid lookups for each server process.

## Camp descriptions

`supabase/seed/campsite-descriptions.json` holds the written summary, search description and full text for each published camp, keyed by slug. Text edited in the admin area or by a host is stored in the database and takes over from then on.

## Admin export

Admins can open `/account?export` to download camps as CSV, by status and county.

## Badges

Admins open `/account?badges` to search camps, tick several and award or take back a badge in bulk, or open one camp to add a reason. "Manage badges" creates, edits, reorders, hides and deletes the badges. Apply `20261222090000_campsite_badges.sql` and then `20261222100000_badge_manager.sql`. Until then pages load without badges. The database allows only admins to change badges and at most four per camp. The patch pictures are in `app/badge.jsx`.

## Search engines and AI assistants

`/sitemap.xml` lists every indexable page. `/llms.txt` summarises the site for AI assistants and `/llms-full.txt` lists every camp. All three read from the database and need no upkeep. The header menu links are in `lib/menu.js`: only link to places and styles that have camps.
