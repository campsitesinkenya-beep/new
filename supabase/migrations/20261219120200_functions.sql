-- Search, bookings, analytics and account functions
create view public.campsite_cards with (security_invoker = true) as
select c.id, c.slug, c.name, c.status, c.summary, c.town, c.lat, c.lng, c.price_from, c.price_unit, c.rating_avg, c.rating_count, c.google_rating, c.google_reviews, c.save_count,
  c.verified, c.featured, c.is_demo, c.max_guests, c.pets_allowed, c.family_friendly, c.accessible, c.requires_4x4, c.road_access, c.published_at, c.updated_at, c.availability_updated_at, c.owner_id, c.location, c.county_id,
  co.name as county, co.slug as county_slug,
  (select jsonb_build_object('url',i.url,'alt',i.alt,'credit',i.credit,'area',i.is_area_photo) from public.campsite_images i where i.campsite_id=c.id order by i.is_area_photo, i.sort limit 1) as image,
  (select coalesce(jsonb_agg(jsonb_build_object('slug',k.slug,'name',coalesce(k.short_name,k.name),'icon',k.icon,'color',k.color) order by k.sort),'[]') from public.campsite_categories x join public.camping_categories k on k.id=x.category_id where x.campsite_id=c.id) as categories,
  (select coalesce(jsonb_agg(jsonb_build_object('slug',a.slug,'name',a.name,'icon',a.icon) order by a.sort),'[]') from public.campsite_amenities x join public.amenities a on a.id=x.amenity_id where x.campsite_id=c.id) as amenities,
  (select coalesce(jsonb_agg(jsonb_build_object('slug',a.slug,'name',a.name,'icon',a.icon) order by a.sort),'[]') from public.campsite_activities x join public.activities a on a.id=x.activity_id where x.campsite_id=c.id) as activities,
  (select jsonb_build_object('slug',d.slug,'name',d.name) from public.campsite_destinations x join public.destinations d on d.id=x.destination_id where x.campsite_id=c.id and d.published order by x.distance_km / d.radius_km limit 1) as destination
from public.campsites c left join public.counties co on co.id=c.county_id;
grant select on public.campsite_cards to anon, authenticated, service_role;

create or replace function public.search_campsites(p jsonb default '{}', lim int default 24, off int default 0) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare res jsonb; pt extensions.geography; q text := nullif(trim(p->>'q'),''); s text := coalesce(p->>'sort','recommended'); rad numeric := nullif(p->>'radius','')::numeric;
begin
  if nullif(p->>'lat','') is not null and nullif(p->>'lng','') is not null then pt := extensions.st_setsrid(extensions.st_makepoint((p->>'lng')::float,(p->>'lat')::float),4326)::extensions.geography; end if;
  with f as (
    select c.*, case when pt is null then null else round((extensions.st_distance(c.location,pt)/1000)::numeric,1) end as distance_km
    from public.campsite_cards c where c.status='published'
      and (q is null or c.name ilike '%'||q||'%' or c.town ilike '%'||q||'%' or c.county ilike '%'||q||'%' or c.summary ilike '%'||q||'%' or extensions.word_similarity(q,c.name) > 0.55
        or exists(select 1 from public.campsite_destinations x join public.destinations d on d.id=x.destination_id where x.campsite_id=c.id and (d.name ilike '%'||q||'%' or replace(d.slug,'-',' ') ilike '%'||replace(q,'''','')||'%')))
      and (nullif(p->>'county','') is null or c.county_slug = p->>'county')
      and (nullif(p->>'town','') is null or c.town ilike p->>'town')
      and (nullif(p->>'destination','') is null or c.county_slug = p->>'destination' or exists(select 1 from public.campsite_destinations x join public.destinations d on d.id=x.destination_id where x.campsite_id=c.id and d.slug = p->>'destination'))
      and (nullif(p->>'type','') is null or c.categories @> any(select jsonb_build_array(jsonb_build_object('slug',v)) from unnest(string_to_array(p->>'type',',')) v))
      and (nullif(p->>'activity','') is null or (select bool_and(c.activities @> jsonb_build_array(jsonb_build_object('slug',v))) from unnest(string_to_array(p->>'activity',',')) v))
      and (nullif(p->>'amenity','') is null or (select bool_and(c.amenities @> jsonb_build_array(jsonb_build_object('slug',v))) from unnest(string_to_array(p->>'amenity',',')) v))
      and (nullif(p->>'min','') is null or c.price_from >= (p->>'min')::numeric) and (nullif(p->>'max','') is null or c.price_from <= (p->>'max')::numeric)
      and (nullif(p->>'guests','') is null or c.max_guests is null or c.max_guests >= (p->>'guests')::int)
      and (nullif(p->>'rating','') is null or coalesce(c.rating_avg, c.google_rating) >= (p->>'rating')::numeric)
      and (p->>'verified' is distinct from '1' or c.verified) and (p->>'pets' is distinct from '1' or c.pets_allowed) and (p->>'family' is distinct from '1' or c.family_friendly) and (p->>'accessible' is distinct from '1' or c.accessible)
      and (p->>'road' is distinct from '2wd' or c.requires_4x4 = false) and (p->>'priced' is distinct from '1' or c.price_from is not null)
      and (pt is null or rad is null or extensions.st_dwithin(c.location,pt,rad*1000))
      and (nullif(p->>'bbox','') is null or (c.lng between split_part(p->>'bbox',',',1)::float and split_part(p->>'bbox',',',3)::float and c.lat between split_part(p->>'bbox',',',2)::float and split_part(p->>'bbox',',',4)::float))
      and (nullif(p->>'checkin','') is null or not exists(select 1 from public.availability a where a.campsite_id=c.id and a.status='blocked' and a.day >= (p->>'checkin')::date and a.day < coalesce(nullif(p->>'checkout','')::date,(p->>'checkin')::date+1)))
      and (p->>'available' is distinct from '1' or (nullif(p->>'checkin','') is not null and (select count(*) from public.availability a where a.campsite_id=c.id and a.status='available' and a.day >= (p->>'checkin')::date and a.day < coalesce(nullif(p->>'checkout','')::date,(p->>'checkin')::date+1)) = coalesce(nullif(p->>'checkout','')::date,(p->>'checkin')::date+1) - (p->>'checkin')::date))
      and (nullif(p->>'not','') is null or c.slug <> p->>'not')
  ), o as (
    select f.*, row_number() over (order by
      case when s='nearest' then f.distance_km end asc nulls last, case when s='price_asc' then f.price_from end asc nulls last, case when s='price_desc' then f.price_from end desc nulls last,
      case when s='rating' then coalesce(f.rating_avg, f.google_rating) end desc nulls last, case when s='reviews' then f.rating_count + coalesce(f.google_reviews,0) end desc nulls last, case when s='newest' then f.published_at end desc nulls last,
      f.featured desc, f.verified desc, (coalesce(f.rating_avg,f.google_rating,3.5) * ln(2 + f.rating_count*5 + coalesce(f.google_reviews,0))) desc, f.name) rn from f
  ) select jsonb_build_object('total',(select count(*) from f),'items',coalesce((select jsonb_agg(to_jsonb(o) - 'location' - 'rn' - 'owner_id' - 'county_id' order by rn) from o where rn > off and rn <= off + least(lim,500)),'[]')) into res;
  return res;
end $$;

create or replace function public.trending_campsites(lim int default 6) returns jsonb language sql stable security definer set search_path='' as $$
  with v as (select campsite_id, count(distinct visitor) n from public.analytics_events where event='campsite_view' and created_at > now() - interval '7 days' and campsite_id is not null group by 1 having count(distinct visitor) >= 3),
  t as (select c.*, v.n from public.campsite_cards c join v on v.campsite_id=c.id where c.status='published' order by v.n desc limit lim)
  select jsonb_build_object('live',(select count(*) from t) >= lim,'items',coalesce((select jsonb_agg(to_jsonb(t) - 'location' - 'owner_id' - 'county_id' - 'n' order by n desc) from t),'[]')) $$;

create or replace function public.facet_counts() returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
   'categories',(select jsonb_object_agg(slug,n) from (select k.slug, count(*) n from public.campsite_categories x join public.camping_categories k on k.id=x.category_id join public.campsites c on c.id=x.campsite_id and c.status='published' group by 1) a),
   'amenities',(select jsonb_object_agg(slug,n) from (select k.slug, count(*) n from public.campsite_amenities x join public.amenities k on k.id=x.amenity_id join public.campsites c on c.id=x.campsite_id and c.status='published' group by 1) a),
   'activities',(select jsonb_object_agg(slug,n) from (select k.slug, count(*) n from public.campsite_activities x join public.activities k on k.id=x.activity_id join public.campsites c on c.id=x.campsite_id and c.status='published' group by 1) a),
   'destinations',(select jsonb_object_agg(slug,n) from (select d.slug, count(*) n from public.campsite_destinations x join public.destinations d on d.id=x.destination_id join public.campsites c on c.id=x.campsite_id and c.status='published' group by 1) a),
   'counties',(select jsonb_object_agg(slug,n) from (select k.slug, count(*) n from public.campsites c join public.counties k on k.id=c.county_id where c.status='published' group by 1) a),
   'total',(select count(*) from public.campsites where status='published')) $$;

create or replace function public.request_booking(p jsonb, visitor text default '') returns text language plpgsql security definer set search_path='' as $$
declare ref text; cid uuid := (p->>'campsite_id')::uuid; ci date := (p->>'check_in')::date; co date := (p->>'check_out')::date; begin
  if not private.is_live(cid) then raise exception 'This campsite is not taking requests'; end if;
  if ci < (now() at time zone 'Africa/Nairobi')::date then raise exception 'Choose a check-in date from today onwards'; end if;
  if not private.rate_ok('booking:' || coalesce(auth.uid()::text, nullif(left(visitor,64),''), 'anon'), 6, '1 hour') or not private.rate_ok('booking-camp:' || cid, 60, '1 hour') then raise exception 'Too many requests. Please try again later.'; end if;
  if exists(select 1 from public.availability where campsite_id=cid and status='blocked' and day >= ci and day < co) then raise exception 'The campsite has marked some of those dates as unavailable'; end if;
  insert into public.booking_requests(campsite_id,user_id,accommodation_type_id,check_in,check_out,adults,children,contact_name,contact_email,contact_phone,special_requests)
  values (cid, auth.uid(), (select id from public.accommodation_types where id = nullif(p->>'accommodation_type_id','')::uuid and campsite_id=cid), ci, co, coalesce(nullif(p->>'adults','')::int,1), coalesce(nullif(p->>'children','')::int,0), trim(p->>'contact_name'), nullif(trim(p->>'contact_email'),''), nullif(trim(p->>'contact_phone'),''), nullif(trim(p->>'special_requests'),'')) returning reference into ref;
  return ref; end $$;
create or replace function public.cancel_booking(bid uuid) returns void language plpgsql security definer set search_path='' as $$
begin update public.booking_requests set status='cancelled' where id=bid and user_id=auth.uid() and status in ('requested','accepted'); if not found then raise exception 'This booking cannot be cancelled'; end if; end $$;
create or replace function public.send_inquiry(p jsonb, visitor text default '') returns void language plpgsql security definer set search_path='' as $$
declare cid uuid := nullif(p->>'campsite_id','')::uuid; begin
  if cid is not null and not private.is_live(cid) then raise exception 'This campsite is not taking messages'; end if;
  if not private.rate_ok('inquiry:' || coalesce(auth.uid()::text, nullif(left(visitor,64),''), 'anon'), 6, '1 hour') then raise exception 'Too many messages. Please try again later.'; end if;
  insert into public.inquiries(campsite_id,user_id,topic,name,email,phone,message) values (cid,auth.uid(),left(coalesce(p->>'topic','campsite'),60),trim(p->>'name'),nullif(trim(p->>'email'),''),nullif(trim(p->>'phone'),''),trim(p->>'message')); end $$;
create or replace function public.send_report(p jsonb, visitor text default '') returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.rate_ok('report:' || coalesce(auth.uid()::text, nullif(left(visitor,64),''), 'anon'), 6, '1 hour') then raise exception 'Too many reports. Please try again later.'; end if;
  insert into public.reports(reporter_id,target_type,target_id,target_url,reason,details) values (auth.uid(),p->>'target_type',nullif(p->>'target_id','')::uuid,left(p->>'target_url',300),left(p->>'reason',120),left(p->>'details',2000)); end $$;
create or replace function public.newsletter_subscribe(mail text, src text default null, visitor text default '') returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.rate_ok('news:' || coalesce(nullif(left(visitor,64),''),'anon'), 10, '1 hour') then raise exception 'Too many tries. Please try again later.'; end if;
  insert into public.newsletter_subscribers(email,source) values (lower(trim(mail)),left(src,60)) on conflict (email) do update set status='subscribed'; end $$;
create or replace function public.newsletter_unsubscribe(t text) returns boolean language plpgsql security definer set search_path='' as $$
begin update public.newsletter_subscribers set status='unsubscribed' where token=t; return found; end $$;
create or replace function public.track_event(p jsonb, visitor text) returns void language plpgsql security definer set search_path='' as $$
begin
  if p->>'event' not in ('page_view','campsite_view','search','whatsapp_click','phone_click','website_click','directions_click','share') or length(visitor) < 16 then return; end if;
  if not private.rate_ok('track:' || left(visitor,64), 400, '1 hour') then return; end if;
  insert into public.analytics_events(event,visitor,path,campsite_id,term,results,referrer,device) values (p->>'event',left(visitor,64),left(p->>'path',200),(select id from public.campsites where id = nullif(p->>'campsite_id','')::uuid),lower(left(nullif(trim(p->>'term'),''),80)),nullif(p->>'results','')::int,left(nullif(p->>'referrer',''),120),left(p->>'device',12));
  if p->>'event'='campsite_view' and auth.uid() is not null then insert into public.recently_viewed(user_id,campsite_id) select auth.uid(), id from public.campsites where id = nullif(p->>'campsite_id','')::uuid on conflict (user_id,campsite_id) do update set viewed_at=now(); end if; end $$;
create or replace function public.shared_trip(t text) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',x.id,'name',x.name,'start_date',x.start_date,'end_date',x.end_date,'notes',x.notes,'visibility',x.visibility,'by',p.display_name,
   'stops',(select coalesce(jsonb_agg(jsonb_build_object('nights',s.nights,'note',s.note,'camp',to_jsonb(c) - 'location' - 'owner_id' - 'county_id') order by s.sort, s.created_at),'[]') from public.trip_campsites s join public.campsite_cards c on c.id=s.campsite_id where s.trip_id=x.id and c.status='published'))
  from public.trips x join public.profiles p on p.id=x.user_id where x.share_token=t and x.visibility in ('link','public') and not p.suspended $$;
create or replace function public.profile_counts(uid uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('followers',(select count(*) from public.user_follows where following_id=uid),'following',(select count(*) from public.user_follows where follower_id=uid)) where exists(select 1 from public.profiles where id=uid and is_public) $$;

-- Admin decisions
create or replace function public.decide_claim(claim uuid, approve boolean, note text default null) returns void language plpgsql security definer set search_path='' as $$
declare r record; begin
  if not private.is_admin() then raise exception 'Not allowed'; end if;
  select l.*, c.name, c.owner_id into r from public.listing_claims l join public.campsites c on c.id=l.campsite_id where l.id=claim and l.status='pending' for update of l; if not found then raise exception 'This claim was already decided'; end if;
  if approve and r.owner_id is not null then raise exception 'This campsite already has an owner'; end if;
  update public.listing_claims set status = case when approve then 'approved' else 'rejected' end, admin_note=note, decided_by=auth.uid(), decided_at=now() where id=claim;
  if approve then update public.campsites set owner_id=r.user_id where id=r.campsite_id; update public.user_roles set role='owner' where user_id=r.user_id and role='camper'; end if;
  perform private.notify(r.user_id, 'Your claim for ' || r.name || ' was ' || case when approve then 'approved' else 'declined' end, note, case when approve then '/dashboard/camp' else '/dashboard/camper' end); end $$;
create or replace function public.decide_verification(req uuid, approve boolean, note text default null) returns void language plpgsql security definer set search_path='' as $$
declare r record; begin
  if not private.is_admin() then raise exception 'Not allowed'; end if;
  select v.*, c.name into r from public.verification_requests v join public.campsites c on c.id=v.campsite_id where v.id=req and v.status='pending' for update of v; if not found then raise exception 'This request was already decided'; end if;
  update public.verification_requests set status = case when approve then 'approved' else 'rejected' end, admin_note=note, decided_by=auth.uid(), decided_at=now() where id=req;
  if approve then update public.campsites set verified=true, verified_at=now() where id=r.campsite_id; update public.campsite_owners set verified=true, verified_at=now() where user_id=r.user_id; end if;
  perform private.notify(r.user_id, 'Verification for ' || r.name || ' was ' || case when approve then 'approved' else 'declined' end, note, '/dashboard/camp/verification'); end $$;
create or replace function public.set_user_role(uid uuid, new_role text) returns void language plpgsql security definer set search_path='' as $$
declare cur text := (select role from public.user_roles where user_id=uid); begin
  if uid = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if not private.is_super() and (not private.is_admin() or new_role not in ('camper','owner') or cur not in ('camper','owner')) then raise exception 'Only a super admin can change staff roles'; end if;
  update public.user_roles set role=new_role, granted_by=auth.uid() where user_id=uid; end $$;
create or replace function public.set_user_suspended(uid uuid, value boolean) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.is_admin() or uid = auth.uid() or ((select role from public.user_roles where user_id=uid) in ('admin','super_admin') and not private.is_super()) then raise exception 'Not allowed'; end if;
  update public.profiles set suspended=value where id=uid; end $$;
create or replace function public.become_owner() returns void language plpgsql security definer set search_path='' as $$ begin update public.user_roles set role='owner' where user_id=auth.uid() and role='camper'; end $$;
create or replace function public.find_duplicates(nm text, la float, ln float, pid text default null) returns table(id uuid, name text, slug text, status text, distance_km numeric) language plpgsql stable security definer set search_path='' as $$
begin if not private.is_admin() then raise exception 'Not allowed'; end if;
  return query select c.id,c.name,c.slug,c.status, round((extensions.st_distance(c.location,extensions.st_setsrid(extensions.st_makepoint(ln,la),4326)::extensions.geography)/1000)::numeric,2) from public.campsites c
  where (pid is not null and c.google_place_id=pid) or lower(c.name)=lower(nm) or (extensions.similarity(c.name,nm) > 0.5 and la is not null and extensions.st_dwithin(c.location,extensions.st_setsrid(extensions.st_makepoint(ln,la),4326)::extensions.geography,3000)) limit 3; end $$;

-- Dashboards
create or replace function public.admin_overview(d1 date, d2 date) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare a timestamptz := d1::timestamp at time zone 'Africa/Nairobi'; b timestamptz := (d2+1)::timestamp at time zone 'Africa/Nairobi'; begin
  if not private.is_staff() then raise exception 'Not allowed'; end if;
  return (with e as materialized (select * from public.analytics_events where created_at >= a and created_at < b), days as (select g::date d from generate_series(d1,d2,'1 day') g)
  select jsonb_build_object(
   'counts', jsonb_build_object('campsites',(select count(*) from public.campsites where status='published'),'pending',(select count(*) from public.campsites where status='pending'),'users',(select count(*) from public.profiles),'owners',(select count(*) from public.user_roles where role='owner'),
     'claims',(select count(*) from public.listing_claims where status='pending'),'verifications',(select count(*) from public.verification_requests where status='pending'),'reviews',(select count(*) from public.reviews where status='pending'),'reports',(select count(*) from public.reports where status='open'),
     'posts',(select count(*) from public.community_posts where status='pending'),'inquiries',(select count(*) from public.inquiries where status='new' and campsite_id is null or status='new' and exists(select 1 from public.campsites c where c.id=campsite_id and c.owner_id is null)),'bookings_open',(select count(*) from public.booking_requests where status='requested'),'subscribers',(select count(*) from public.newsletter_subscribers where status='subscribed')),
   'visits',(select count(distinct visitor || created_at::date) from e),'visitors',(select count(distinct visitor) from e),'page_views',(select count(*) from e where event='page_view'),'camp_views',(select count(*) from e where event='campsite_view'),
   'whatsapp',(select count(*) from e where event='whatsapp_click'),'phone',(select count(*) from e where event='phone_click'),'website',(select count(*) from e where event='website_click'),
   'bookings',(select count(*) from public.booking_requests where created_at >= a and created_at < b),'new_users',(select count(*) from public.profiles where created_at >= a and created_at < b),'new_owners',(select count(*) from public.campsite_owners where created_at >= a and created_at < b),
   'trend',(select jsonb_agg(jsonb_build_object('day',d,'views',(select count(*) from e where event='page_view' and (created_at at time zone 'Africa/Nairobi')::date=d),'visitors',(select count(distinct visitor) from e where (created_at at time zone 'Africa/Nairobi')::date=d),'bookings',(select count(*) from public.booking_requests r where (r.created_at at time zone 'Africa/Nairobi')::date=d)) order by d) from days),
   'top_camps',(select coalesce(jsonb_agg(x),'[]') from (select c.name, c.slug, count(*) n from e join public.campsites c on c.id=e.campsite_id where event='campsite_view' group by 1,2 order by 3 desc limit 10) x),
   'top_saved',(select coalesce(jsonb_agg(x),'[]') from (select name, slug, save_count n from public.campsites where save_count > 0 order by save_count desc limit 10) x),
   'top_destinations',(select coalesce(jsonb_agg(x),'[]') from (select d.name, count(*) n from e join public.campsite_destinations cd on cd.campsite_id=e.campsite_id join public.destinations d on d.id=cd.destination_id where event='campsite_view' group by 1 order by 2 desc limit 10) x),
   'top_categories',(select coalesce(jsonb_agg(x),'[]') from (select k.name, count(*) n from e join public.campsite_categories cc on cc.campsite_id=e.campsite_id join public.camping_categories k on k.id=cc.category_id where event='campsite_view' group by 1 order by 2 desc limit 10) x),
   'searches',(select coalesce(jsonb_agg(x),'[]') from (select term name, count(*) n from e where event='search' and term is not null group by 1 order by 2 desc limit 15) x),
   'empty_searches',(select coalesce(jsonb_agg(x),'[]') from (select term name, count(*) n from e where event='search' and term is not null and results=0 group by 1 order by 2 desc limit 15) x),
   'sources',(select coalesce(jsonb_agg(x),'[]') from (select coalesce(referrer,'Direct') name, count(distinct visitor) n from e where event='page_view' group by 1 order by 2 desc limit 8) x),
   'devices',(select coalesce(jsonb_agg(x),'[]') from (select coalesce(device,'other') name, count(distinct visitor) n from e group by 1 order by 2 desc) x),
   'by_county',(select coalesce(jsonb_agg(x),'[]') from (select co.name, count(*) n from public.campsites c join public.counties co on co.id=c.county_id where c.status='published' group by 1 order by 2 desc limit 10) x))); end $$;
create or replace function public.owner_stats(d1 date, d2 date, cid uuid default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare a timestamptz := d1::timestamp at time zone 'Africa/Nairobi'; b timestamptz := (d2+1)::timestamp at time zone 'Africa/Nairobi'; begin
  return (with mine as (select id,name,save_count,rating_avg,rating_count from public.campsites where owner_id=auth.uid() and (cid is null or id=cid)), e as materialized (select v.* from public.analytics_events v join mine m on m.id=v.campsite_id where v.created_at >= a and v.created_at < b), bk as (select r.* from public.booking_requests r join mine m on m.id=r.campsite_id where r.created_at >= a and r.created_at < b)
  select jsonb_build_object('views',(select count(*) from e where event='campsite_view'),'visitors',(select count(distinct visitor) from e),'whatsapp',(select count(*) from e where event='whatsapp_click'),'phone',(select count(*) from e where event='phone_click'),'website',(select count(*) from e where event='website_click'),
   'bookings',(select count(*) from bk),'accepted',(select count(*) from bk where status in ('accepted','completed')),'saves',(select coalesce(sum(save_count),0) from mine),'rating',(select round(sum(rating_avg*rating_count)/nullif(sum(rating_count),0),1) from mine),'reviews',(select coalesce(sum(rating_count),0) from mine),
   'trend',(select jsonb_agg(jsonb_build_object('day',g::date,'views',(select count(*) from e where event='campsite_view' and (created_at at time zone 'Africa/Nairobi')::date=g::date),'bookings',(select count(*) from bk where (created_at at time zone 'Africa/Nairobi')::date=g::date)) order by g) from generate_series(d1,d2,'1 day') g),
   'camps',(select coalesce(jsonb_agg(jsonb_build_object('name',m.name,'n',(select count(*) from e where e.campsite_id=m.id and event='campsite_view'))),'[]') from mine m))); end $$;

-- Your data
create or replace function public.export_my_data() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := auth.uid(); begin if u is null then raise exception 'Sign in first'; end if;
  return jsonb_build_object('exported_at',now(),'profile',(select to_jsonb(x) from public.profiles x where id=u),'private',(select to_jsonb(x) from public.profile_private x where user_id=u),'owner',(select to_jsonb(x) from public.campsite_owners x where user_id=u),
   'bookings',(select jsonb_agg(to_jsonb(x)) from public.booking_requests x where user_id=u),'inquiries',(select jsonb_agg(to_jsonb(x)) from public.inquiries x where user_id=u),'saved',(select jsonb_agg(to_jsonb(x)) from public.favourites x where user_id=u),'recently_viewed',(select jsonb_agg(to_jsonb(x)) from public.recently_viewed x where user_id=u),
   'reviews',(select jsonb_agg(to_jsonb(x)) from public.reviews x where user_id=u),'posts',(select jsonb_agg(to_jsonb(x)) from public.community_posts x where user_id=u),'comments',(select jsonb_agg(to_jsonb(x)) from public.community_comments x where user_id=u),'trips',(select jsonb_agg(to_jsonb(x)) from public.trips x where user_id=u),
   'follows',(select jsonb_agg(to_jsonb(x)) from public.user_follows x where follower_id=u),'campsites',(select jsonb_agg(to_jsonb(x) - 'location') from public.campsites x where owner_id=u),'claims',(select jsonb_agg(to_jsonb(x)) from public.listing_claims x where user_id=u)); end $$;
create or replace function public.delete_my_account(confirm text) returns void language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid(); begin
  if u is null or confirm <> 'DELETE' then raise exception 'Type DELETE to confirm'; end if;
  if private.role_of(u) = 'super_admin' and (select count(*) from public.user_roles where role='super_admin') = 1 then raise exception 'You are the only super admin. Give someone else that role first.'; end if;
  update public.booking_requests set contact_name='Deleted user', contact_email=null, contact_phone='0000000000', special_requests=null where user_id=u;
  update public.inquiries set name='Deleted user', email=null, phone='0000000000' where user_id=u;
  delete from auth.users where id=u; end $$;

do $$ declare f record; begin for f in select p.oid::regprocedure s, p.proname from pg_proc p where p.pronamespace='public'::regnamespace and p.prokind='f' loop
  execute format('revoke execute on function %s from public, anon, authenticated', f.s); execute format('grant execute on function %s to authenticated, service_role', f.s);
  if f.proname in ('search_campsites','trending_campsites','facet_counts','request_booking','send_inquiry','send_report','newsletter_subscribe','newsletter_unsubscribe','track_event','shared_trip','profile_counts') then execute format('grant execute on function %s to anon', f.s); end if; end loop; end $$;
