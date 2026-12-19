-- Campsites In Kenya: tables, indexes, slugs
create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;
create schema if not exists private;

create or replace function private.slugify(t text) returns text language sql stable set search_path = '' as $$
  select trim(both '-' from left(regexp_replace(lower(replace(extensions.unaccent(coalesce(t,'')), '''', '')), '[^a-z0-9]+', '-', 'g'), 70))
$$;

-- People -------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username ~ '^[a-z0-9-]{3,40}$'),
  display_name text not null default 'Camper' check (length(display_name) between 1 and 80),
  avatar_url text, bio text check (length(bio) <= 500), home_town text,
  is_public boolean not null default true,
  show_saved boolean not null default false,
  suspended boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.profile_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  email text, phone text check (phone is null or phone ~ '^\+?[0-9 ]{9,16}$'),
  email_notifications boolean not null default true, marketing_opt_in boolean not null default false,
  updated_at timestamptz not null default now()
);
create table public.user_roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role text not null default 'camper' check (role in ('camper','owner','moderator','admin','super_admin')),
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.campsite_owners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  business_name text not null check (length(business_name) between 2 and 120),
  business_phone text, business_email text, website text, about text,
  verified boolean not null default false, verified_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- Places -------------------------------------------------------------------
create table public.counties (
  id smallint primary key, name text not null unique, slug text not null unique,
  region text, intro text, seo_title text, seo_description text, image_url text, image_credit text,
  lat double precision, lng double precision,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text not null unique,
  kind text not null default 'area' check (kind in ('town','park','reserve','lake','mountain','beach','forest','area')),
  county_id smallint references public.counties(id) on delete set null,
  intro text, getting_there text, best_time text, entry_info text,
  image_url text, image_credit text,
  lat double precision not null check (lat between -5.5 and 5.8), lng double precision not null check (lng between 33.5 and 42.5),
  radius_km numeric not null default 20 check (radius_km between 1 and 150),
  location extensions.geography(point,4326) generated always as (extensions.st_setsrid(extensions.st_makepoint(lng,lat),4326)::extensions.geography) stored,
  is_popular boolean not null default false, weekend_friendly boolean not null default false, sponsored boolean not null default false,
  published boolean not null default true, sort int not null default 100,
  seo_title text, seo_description text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.destinations using gist(location);
create index on public.destinations(county_id);

create table public.camping_categories (
  id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, short_name text,
  icon text not null default 'tent', color text not null default '#C65D21', intro text, tips text,
  image_url text, image_credit text, on_home boolean not null default false, published boolean not null default true, sort int not null default 100,
  seo_title text, seo_description text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.amenities (
  id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, icon text not null default 'check',
  group_name text not null default 'Facilities', intro text, published boolean not null default true, sort int not null default 100,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.activities (like public.amenities including all);

-- Campsites ----------------------------------------------------------------
create table public.campsites (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 3 and 120), slug text not null unique,
  owner_id uuid references public.profiles(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','pending','published','rejected','suspended','archived')),
  rejection_reason text,
  summary text check (length(summary) <= 300), description text,
  county_id smallint references public.counties(id), town text, address text,
  lat double precision check (lat between -5.5 and 5.8), lng double precision check (lng between 33.5 and 42.5),
  location extensions.geography(point,4326) generated always as (extensions.st_setsrid(extensions.st_makepoint(lng,lat),4326)::extensions.geography) stored,
  directions text,
  phone text, whatsapp text, website text,
  max_guests int check (max_guests > 0), opening_hours text, check_in text, check_out text,
  rules text, pet_policy text, pets_allowed boolean, family_friendly boolean, accessible boolean, accessibility_info text,
  cancellation_policy text, security_info text, road_access text, requires_4x4 boolean, network_coverage text, nearby_attractions text,
  price_from numeric(10,2), price_unit text,
  rating_avg numeric(3,2), rating_count int not null default 0, save_count int not null default 0,
  google_rating numeric(2,1), google_reviews int, google_url text, google_place_id text unique,
  verified boolean not null default false, verified_at timestamptz,
  featured boolean not null default false, featured_until timestamptz,
  is_demo boolean not null default false, source text not null default 'owner',
  availability_updated_at timestamptz, published_at timestamptz,
  seo_title text, seo_description text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.campsites using gist(location);
create index on public.campsites(status, published_at desc);
create index on public.campsites(county_id);
create index on public.campsites(owner_id);
create index on public.campsites using gin(name extensions.gin_trgm_ops);

-- Contact details we hold but never show to visitors
create table public.campsite_private (
  campsite_id uuid primary key references public.campsites(id) on delete cascade,
  contact_email text, notes text, updated_at timestamptz not null default now()
);
create table public.campsite_images (
  id uuid primary key default gen_random_uuid(), campsite_id uuid not null references public.campsites(id) on delete cascade,
  url text not null, alt text, credit text, is_area_photo boolean not null default false, sort int not null default 0,
  uploaded_by uuid references public.profiles(id) on delete set null, created_at timestamptz not null default now()
);
create index on public.campsite_images(campsite_id, sort);
create table public.accommodation_types (
  id uuid primary key default gen_random_uuid(), campsite_id uuid not null references public.campsites(id) on delete cascade,
  name text not null, description text, capacity int check (capacity > 0), units int check (units > 0), tent_provided boolean not null default false, sort int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.accommodation_types(campsite_id);
create table public.campsite_prices (
  id uuid primary key default gen_random_uuid(), campsite_id uuid not null references public.campsites(id) on delete cascade,
  accommodation_type_id uuid references public.accommodation_types(id) on delete cascade,
  label text not null, kind text not null default 'camping' check (kind in ('camping','accommodation','park_fee','activity','extra')),
  audience text not null default 'any' check (audience in ('any','resident','non_resident')),
  guest text not null default 'any' check (guest in ('any','adult','child')),
  unit text not null default 'person' check (unit in ('person','tent','night','vehicle','group')),
  amount numeric(10,2) not null check (amount >= 0), currency text not null default 'KES' check (currency in ('KES','USD')), notes text, sort int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.campsite_prices(campsite_id);
create index on public.campsite_prices(accommodation_type_id);
create table public.availability (
  campsite_id uuid not null references public.campsites(id) on delete cascade, day date not null,
  status text not null check (status in ('available','blocked')), note text, updated_at timestamptz not null default now(),
  primary key (campsite_id, day)
);
create table public.campsite_categories (campsite_id uuid references public.campsites(id) on delete cascade, category_id uuid references public.camping_categories(id) on delete cascade, primary key (campsite_id, category_id));
create table public.campsite_amenities (campsite_id uuid references public.campsites(id) on delete cascade, amenity_id uuid references public.amenities(id) on delete cascade, primary key (campsite_id, amenity_id));
create table public.campsite_activities (campsite_id uuid references public.campsites(id) on delete cascade, activity_id uuid references public.activities(id) on delete cascade, primary key (campsite_id, activity_id));
create table public.campsite_destinations (campsite_id uuid references public.campsites(id) on delete cascade, destination_id uuid references public.destinations(id) on delete cascade, distance_km numeric, primary key (campsite_id, destination_id));
create index on public.campsite_categories(category_id);
create index on public.campsite_amenities(amenity_id);
create index on public.campsite_activities(activity_id);
create index on public.campsite_destinations(destination_id);

-- Bookings and messages ----------------------------------------------------
create table public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default 'CK-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
  campsite_id uuid not null references public.campsites(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  accommodation_type_id uuid references public.accommodation_types(id) on delete set null,
  check_in date not null, check_out date not null, adults int not null default 1 check (adults between 1 and 200), children int not null default 0 check (children between 0 and 200),
  contact_name text not null check (length(contact_name) between 2 and 100), contact_email text, contact_phone text,
  special_requests text check (length(special_requests) <= 1500),
  status text not null default 'requested' check (status in ('requested','accepted','declined','cancelled','completed')),
  owner_note text check (length(owner_note) <= 1000), responded_at timestamptz,
  quoted_amount numeric(10,2), payment_status text not null default 'not_collected' check (payment_status in ('not_collected','pending','paid','refunded')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (check_out > check_in and check_out - check_in <= 60), check (contact_email is not null or contact_phone is not null)
);
create index on public.booking_requests(campsite_id, created_at desc);
create index on public.booking_requests(user_id);
create index on public.booking_requests(accommodation_type_id);
create table public.booking_guests (
  id uuid primary key default gen_random_uuid(), booking_id uuid not null references public.booking_requests(id) on delete cascade,
  full_name text not null, guest_type text not null default 'adult' check (guest_type in ('adult','child')), resident boolean, created_at timestamptz not null default now()
);
create index on public.booking_guests(booking_id);
create table public.inquiries (
  id uuid primary key default gen_random_uuid(), campsite_id uuid references public.campsites(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null, topic text not null default 'campsite',
  name text not null check (length(name) between 2 and 100), email text, phone text, message text not null check (length(message) between 5 and 3000),
  status text not null default 'new' check (status in ('new','read','replied','closed')), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (email is not null or phone is not null)
);
create index on public.inquiries(campsite_id, created_at desc);
create index on public.inquiries(user_id);
create table public.favourites (user_id uuid references public.profiles(id) on delete cascade, campsite_id uuid references public.campsites(id) on delete cascade, created_at timestamptz not null default now(), primary key (user_id, campsite_id));
create index on public.favourites(campsite_id);
create table public.recently_viewed (user_id uuid references public.profiles(id) on delete cascade, campsite_id uuid references public.campsites(id) on delete cascade, viewed_at timestamptz not null default now(), primary key (user_id, campsite_id));
create index on public.recently_viewed(campsite_id);
create table public.reviews (
  id uuid primary key default gen_random_uuid(), campsite_id uuid not null references public.campsites(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5), title text check (length(title) <= 120), body text not null check (length(body) between 20 and 3000), visited_on date,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (campsite_id, user_id)
);
create index on public.reviews(user_id);
create table public.review_images (id uuid primary key default gen_random_uuid(), review_id uuid not null references public.reviews(id) on delete cascade, url text not null, created_at timestamptz not null default now());
create index on public.review_images(review_id);
create table public.review_responses (
  review_id uuid primary key references public.reviews(id) on delete cascade, responder_id uuid references public.profiles(id) on delete set null,
  body text not null check (length(body) between 2 and 1500), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.review_responses(responder_id);
create table public.listing_claims (
  id uuid primary key default gen_random_uuid(), campsite_id uuid not null references public.campsites(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
  role_at_camp text not null, phone text not null, evidence text not null check (length(evidence) between 10 and 2000), evidence_url text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')), admin_note text, decided_by uuid references public.profiles(id) on delete set null, decided_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index on public.listing_claims(campsite_id, user_id) where status = 'pending';
create index on public.listing_claims(user_id);
create index on public.listing_claims(decided_by);
create table public.verification_requests (
  id uuid primary key default gen_random_uuid(), campsite_id uuid not null references public.campsites(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
  business_name text not null, registration_number text, details text not null check (length(details) between 10 and 2000), document_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')), admin_note text, decided_by uuid references public.profiles(id) on delete set null, decided_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index on public.verification_requests(campsite_id) where status = 'pending';
create index on public.verification_requests(user_id);
create index on public.verification_requests(decided_by);

-- Content ------------------------------------------------------------------
create table public.article_categories (id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, sort int not null default 100, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.articles (
  id uuid primary key default gen_random_uuid(), title text not null, slug text not null unique, excerpt text, body text not null default '',
  category_id uuid references public.article_categories(id) on delete set null, author_id uuid references public.profiles(id) on delete set null, author_name text not null default 'Campsites In Kenya',
  image_url text, image_alt text, image_credit text, listing_filter jsonb not null default '{}',
  status text not null default 'draft' check (status in ('draft','published','archived')), published_at timestamptz,
  seo_title text, seo_description text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.articles(status, published_at desc);
create index on public.articles(category_id);
create index on public.articles(author_id);
create table public.faqs (
  id uuid primary key default gen_random_uuid(), question text not null, answer text not null, topic text not null default 'Campers',
  campsite_id uuid references public.campsites(id) on delete cascade, published boolean not null default true, sort int not null default 100,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.faqs(campsite_id);
create table public.pages (
  id uuid primary key default gen_random_uuid(), title text not null, slug text not null unique, body text not null default '', seo_description text,
  needs_legal_review boolean not null default false, published boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.nav_items (
  id uuid primary key default gen_random_uuid(), label text not null, href text not null, placement text not null default 'menu' check (placement in ('menu','footer_explore','footer_company','footer_legal','footer_searches','social')),
  sort int not null default 100, visible boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.media (
  id uuid primary key default gen_random_uuid(), url text not null, path text, alt text, credit text, uploaded_by uuid references public.profiles(id) on delete set null, created_at timestamptz not null default now()
);
create index on public.media(uploaded_by);

-- Community ----------------------------------------------------------------
create table public.community_posts (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'experience' check (kind in ('experience','question','recommendation')), title text check (length(title) <= 140),
  body text not null check (length(body) between 5 and 4000), image_url text, campsite_id uuid references public.campsites(id) on delete set null,
  status text not null default 'published' check (status in ('published','pending','hidden')), like_count int not null default 0, comment_count int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.community_posts(status, created_at desc);
create index on public.community_posts(user_id);
create index on public.community_posts(campsite_id);
create table public.community_comments (
  id uuid primary key default gen_random_uuid(), post_id uuid not null references public.community_posts(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(body) between 1 and 1500), status text not null default 'published' check (status in ('published','pending','hidden')), created_at timestamptz not null default now()
);
create index on public.community_comments(post_id, created_at);
create index on public.community_comments(user_id);
create table public.community_likes (post_id uuid references public.community_posts(id) on delete cascade, user_id uuid references public.profiles(id) on delete cascade, created_at timestamptz not null default now(), primary key (post_id, user_id));
create index on public.community_likes(user_id);
create table public.user_follows (follower_id uuid references public.profiles(id) on delete cascade, following_id uuid references public.profiles(id) on delete cascade, created_at timestamptz not null default now(), primary key (follower_id, following_id), check (follower_id <> following_id));
create index on public.user_follows(following_id);
create table public.trips (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, name text not null check (length(name) between 2 and 100),
  start_date date, end_date date, notes text check (length(notes) <= 3000), visibility text not null default 'private' check (visibility in ('private','link','public')),
  share_token text not null unique default replace(gen_random_uuid()::text,'-',''), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check (end_date is null or end_date >= start_date)
);
create index on public.trips(user_id);
create table public.trip_campsites (trip_id uuid references public.trips(id) on delete cascade, campsite_id uuid references public.campsites(id) on delete cascade, sort int not null default 0, nights int check (nights between 1 and 60), note text check (length(note) <= 500), created_at timestamptz not null default now(), primary key (trip_id, campsite_id));
create index on public.trip_campsites(campsite_id);

-- System -------------------------------------------------------------------
create table public.notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, title text not null, body text, link text, read_at timestamptz, created_at timestamptz not null default now());
create index on public.notifications(user_id, created_at desc);
create table public.reports (
  id uuid primary key default gen_random_uuid(), reporter_id uuid references public.profiles(id) on delete set null, target_type text not null check (target_type in ('campsite','review','post','comment','site')),
  target_id uuid, target_url text, reason text not null, details text check (length(details) <= 2000), status text not null default 'open' check (status in ('open','resolved','dismissed')), admin_note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.reports(status, created_at desc);
create index on public.reports(reporter_id);
create table public.newsletter_subscribers (id uuid primary key default gen_random_uuid(), email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'), status text not null default 'subscribed' check (status in ('subscribed','unsubscribed')), token text not null unique default replace(gen_random_uuid()::text,'-',''), source text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.analytics_events (
  id bigint generated always as identity primary key, event text not null, visitor text not null, path text, campsite_id uuid references public.campsites(id) on delete cascade,
  term text, results int, referrer text, device text, created_at timestamptz not null default now()
);
create index on public.analytics_events(created_at);
create index on public.analytics_events(campsite_id, created_at);
create index on public.analytics_events(event, created_at);
create table public.site_settings (key text primary key, value jsonb not null, label text, updated_at timestamptz not null default now());
create table public.audit_logs (id bigint generated always as identity primary key, actor_id uuid references public.profiles(id) on delete set null, action text not null, table_name text not null, record_id text, summary text, changes jsonb, created_at timestamptz not null default now());
create index on public.audit_logs(created_at desc);
create index on public.audit_logs(actor_id);
create table public.email_outbox (id bigint generated always as identity primary key, to_email text not null, subject text not null, body text not null, link text, attempts int not null default 0, sent_at timestamptz, error text, created_at timestamptz not null default now());
create index on public.email_outbox(created_at) where sent_at is null;
create table private.rate_limits (key text not null, hit_at timestamptz not null default now());
create index on private.rate_limits(key, hit_at);
create table private.bootstrap_admins (email text primary key);
alter table private.rate_limits enable row level security;
alter table private.bootstrap_admins enable row level security;

-- updated_at + slugs on every table that has them ----------------------------
create or replace function private.touch() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at = now(); return new; end $$;
create or replace function private.set_slug() returns trigger language plpgsql security definer set search_path='' as $$
declare base text; s text; n int := 1; taken boolean;
begin
  if tg_op = 'UPDATE' and new.slug is not distinct from old.slug then return new; end if;
  base := private.slugify(coalesce(nullif(new.slug,''), to_jsonb(new)->>'name', to_jsonb(new)->>'title'));
  if base = '' then base := 'item'; end if;
  s := base;
  loop
    execute format('select exists(select 1 from public.%I where slug = $1 and id <> $2)', tg_table_name) into taken using s, new.id;
    exit when not taken; n := n + 1; s := base || '-' || n;
  end loop;
  new.slug := s; return new;
end $$;
do $$ declare t text; begin
  for t in select c.table_name from information_schema.columns c where c.table_schema='public' and c.column_name='updated_at' loop
    execute format('create trigger a_touch before update on public.%I for each row execute function private.touch()', t); end loop;
  for t in select unnest(array['destinations','camping_categories','amenities','activities','campsites','articles','article_categories','pages']) loop
    execute format('create trigger a_slug before insert or update of slug on public.%I for each row execute function private.set_slug()', t); end loop;
end $$;
