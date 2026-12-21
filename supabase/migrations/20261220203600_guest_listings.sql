-- Accept a listing before authentication. Keep the receipt and contact email private.
create table private.guest_listings (
  receipt_hash bytea primary key,
  campsite_id uuid not null unique references public.campsites(id) on delete cascade,
  email text not null,
  business_name text not null,
  created_at timestamptz not null default now()
);
alter table private.guest_listings enable row level security;
revoke all on private.guest_listings from public, anon, authenticated;

create function public.ck_submit_guest_listing(p jsonb, receipt uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  receipt_key bytea := pg_catalog.sha256(pg_catalog.uuid_send(receipt));
  contact text := lower(trim(coalesce(p->>'email','')));
  camp_name text := trim(coalesce(p->>'name',''));
  business text := trim(coalesce(p->>'business',''));
  blurb text := trim(coalesce(p->>'summary',''));
  telephone text := trim(coalesce(p->>'phone',''));
  county_code text := p->>'county';
  seat_code text := p->>'constituency';
  site uuid;
  y double precision := case when p->>'lat' ~ '^-?[0-9]{1,2}([.][0-9]{1,10})?$' then (p->>'lat')::double precision end;
  x double precision := case when p->>'lng' ~ '^[0-9]{1,2}([.][0-9]{1,10})?$' then (p->>'lng')::double precision end;
begin
  if receipt is null or length(p::text) > 15000
    or length(contact) > 254 or contact !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[.][A-Za-z]{2,}$'
    or length(camp_name) not between 3 and 120 or length(business) not between 2 and 120
    or length(blurb) not between 10 and 300
    or telephone !~ '^[0-9+() -]{7,24}$'
    or coalesce(county_code,'') !~ '^[0-9]{1,4}$'
    or coalesce(seat_code,'') !~ '^[0-9]{1,4}$' then
    raise exception 'Please check your campsite and contact details.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('guest-receipt:' || receipt::text));
  if exists(select 1 from private.guest_listings where receipt_hash=receipt_key and email=contact) then
    return true;
  end if;
  if not exists(select 1 from public.constituencies where id=seat_code::smallint and county_id=county_code::smallint) then
    raise exception 'Choose a constituency within the selected county.';
  end if;
  if not private.rate_ok('guest-listing-email:' || encode(pg_catalog.sha256(convert_to(contact,'UTF8')),'hex'), 3, '1 hour')
    or not private.rate_ok('guest-listings', 100, '1 hour') then
    raise exception 'Too many listing requests. Please try again later.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('guest-slug:' || private.slugify(camp_name)));
  insert into public.campsites(name, slug, status, source, summary, description, county_id, constituency_id, town, address, phone, whatsapp, website,
    lat, lng, max_guests, directions, check_in, check_out, rules, cancellation_policy, public_email)
  values (camp_name, '', 'pending', 'guest', blurb, nullif(left(trim(p->>'description'),6000),''),
    county_code::smallint, seat_code::smallint, nullif(left(trim(p->>'town'),120),''), nullif(left(trim(p->>'address'),200),''),
    telephone, case when p->>'whatsapp' ~ '^[0-9+() -]{7,24}$' then p->>'whatsapp' end,
    case when p->>'website' ~* '^https?://[^[:space:]]+$' and length(p->>'website') <= 500 then p->>'website' end,
    case when y between -5.5 and 5.8 and x between 33.5 and 42.5 then y end,
    case when y between -5.5 and 5.8 and x between 33.5 and 42.5 then x end,
    case when p->>'max_guests' ~ '^[1-9][0-9]{0,3}$' then (p->>'max_guests')::int end,
    nullif(left(trim(p->>'directions'),2000),''), nullif(left(trim(p->>'check_in'),80),''), nullif(left(trim(p->>'check_out'),80),''),
    nullif(left(trim(p->>'rules'),3000),''), nullif(left(trim(p->>'cancellation_policy'),2000),''),
    case when length(p->>'public_email') <= 254 and p->>'public_email' ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[.][A-Za-z]{2,}$' then p->>'public_email' end)
  returning id into site;
  insert into public.campsite_categories(campsite_id, category_id)
    select site, k.id from public.camping_categories k where jsonb_typeof(p->'categories')='array' and p->'categories' ? k.id::text;
  insert into public.campsite_amenities(campsite_id, amenity_id)
    select site, k.id from public.amenities k where jsonb_typeof(p->'amenities')='array' and p->'amenities' ? k.id::text;
  insert into public.campsite_activities(campsite_id, activity_id)
    select site, k.id from public.activities k where jsonb_typeof(p->'activities')='array' and p->'activities' ? k.id::text;
  if p->>'rate' ~ '^[0-9]{1,7}([.][0-9]{1,2})?$' and (p->>'rate')::numeric > 0 then
    insert into public.campsite_prices(campsite_id, label, amount, unit)
      values (site, 'Standard rate', (p->>'rate')::numeric, case when p->>'rate_unit' in ('person','tent','night','vehicle','group') then p->>'rate_unit' else 'person' end);
  end if;
  insert into public.campsite_private(campsite_id, contact_email) values (site, contact);
  insert into private.guest_listings(receipt_hash, campsite_id, email, business_name) values (receipt_key, site, contact, business);
  return true;
end $$;

create function public.ck_attach_guest_listing(receipt uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  ticket private.guest_listings%rowtype;
  site uuid;
begin
  if uid is null or receipt is null or not private.is_active() then
    raise exception 'Sign in to attach your listing.';
  end if;
  select * into ticket
  from private.guest_listings g
  where g.receipt_hash=pg_catalog.sha256(pg_catalog.uuid_send(receipt))
    and exists(select 1 from auth.users u where u.id=uid and lower(u.email)=g.email and u.email_confirmed_at is not null)
  for update;
  if not found then
    raise exception 'Use the confirmed email address from your listing application.';
  end if;
  update public.campsites set owner_id=uid
    where id=ticket.campsite_id and owner_id is null
    returning id into site;
  if site is null then
    select id into site from public.campsites where id=ticket.campsite_id and owner_id=uid;
    if site is null then raise exception 'This listing is already linked to another account.'; end if;
    return site;
  end if;
  insert into public.campsite_owners(user_id, business_name, business_email) values (uid, ticket.business_name, ticket.email)
    on conflict (user_id) do nothing;
  update public.user_roles set role='owner' where user_id=uid and role='camper';
  return site;
end $$;

revoke all on function public.ck_submit_guest_listing(jsonb,uuid), public.ck_attach_guest_listing(uuid) from public, anon, authenticated;
grant execute on function public.ck_submit_guest_listing(jsonb,uuid) to anon, authenticated;
grant execute on function public.ck_attach_guest_listing(uuid) to authenticated;
