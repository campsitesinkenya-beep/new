-- Remove the empty internal feed, stopping rather than discarding any user content.
lock table public.community_posts,public.community_comments,public.community_likes,public.user_follows in access exclusive mode;
do $$ begin
if exists(select from public.community_posts) or exists(select from public.community_comments) or exists(select from public.community_likes) or exists(select from public.user_follows) then raise exception 'Existing social content needs review'; end if;
end $$;
drop function public.profile_counts(uuid);
drop table public.community_likes,public.community_comments,public.community_posts,public.user_follows;
drop function private.sync_post_counts();
update public.site_settings set value=value-'community' where key='features';
update public.nav_items set visible=false where href='/community' or href like '/community/%';
create table public.group_links(
id uuid primary key default gen_random_uuid(),label text not null check(length(trim(label)) between 1 and 90),
url text unique not null check(url ~ '^https://[^[:space:]]+$'),
published boolean not null default false,sort int not null default 0,updated_at timestamptz not null default now());
alter table public.group_links enable row level security;
revoke all on public.group_links from public,anon,authenticated;
grant select on public.group_links to anon,authenticated;
grant insert,update,delete on public.group_links to authenticated;
create policy visible on public.group_links for select using (published or (select private.is_admin()));
create policy manage on public.group_links for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create trigger touch before update on public.group_links for each row execute function private.touch();
alter table public.campsites add column public_email text check(length(public_email)<=254 and public_email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[.][A-Za-z]{2,}$');
create unique index one_pending_claim on public.listing_claims(user_id,campsite_id) where status='pending';
create or replace function private.guard_misc() returns trigger language plpgsql set search_path='' as $$
begin
  if current_user not in ('anon','authenticated') or private.is_staff() then return new; end if;
  if tg_table_name = 'profiles' then new.suspended := old.suspended; new.created_at := old.created_at;
  elsif tg_table_name = 'campsite_owners' then if tg_op='INSERT' then new.verified := false; new.verified_at := null; else new.verified := old.verified; new.verified_at := old.verified_at; end if;
  elsif tg_table_name = 'profile_private' then new.email := old.email;
  elsif tg_table_name = 'reviews' then new.status := 'pending'; if tg_op='UPDATE' then new.campsite_id := old.campsite_id; end if;
  elsif tg_table_name = 'listing_claims' or tg_table_name = 'verification_requests' then new.status := 'pending'; new.admin_note := null; new.decided_by := null; new.decided_at := null;
  elsif tg_table_name = 'booking_requests' then -- owner side only; campers use cancel_booking()
    if not ((old.status = 'requested' and new.status in ('requested','accepted','declined')) or (old.status='accepted' and new.status in ('accepted','cancelled','completed')) or old.status = new.status) then raise exception 'That booking can no longer be changed'; end if;
    new.campsite_id := old.campsite_id; new.user_id := old.user_id; new.reference := old.reference; new.check_in := old.check_in; new.check_out := old.check_out; new.adults := old.adults; new.children := old.children;
    new.contact_name := old.contact_name; new.contact_email := old.contact_email; new.contact_phone := old.contact_phone; new.special_requests := old.special_requests; new.accommodation_type_id := old.accommodation_type_id; new.payment_status := old.payment_status; new.created_at := old.created_at;
    if new.status is distinct from old.status then new.responded_at := now(); end if;
  elsif tg_table_name = 'inquiries' then
    new.campsite_id := old.campsite_id; new.user_id := old.user_id; new.name := old.name; new.email := old.email; new.phone := old.phone; new.message := old.message; new.topic := old.topic;
  end if;
  return new; end $$;
create or replace function private.on_event() returns trigger language plpgsql security definer set search_path='' as $$
declare c record; begin
  if tg_table_name = 'booking_requests' then
    select name, slug, owner_id into c from public.campsites where id = new.campsite_id;
    if tg_op = 'INSERT' then
      if c.owner_id is not null then perform private.notify(c.owner_id, 'New booking request for ' || c.name, new.contact_name || ' would like to stay from ' || to_char(new.check_in,'DD Mon YYYY') || ' to ' || to_char(new.check_out,'DD Mon YYYY') || '.', '/dashboard/camp/bookings');
      else perform private.notify_staff('Booking request for an unclaimed camp', c.name || ': ' || new.reference, '/admin/bookings'); end if;
      if new.contact_email is not null then insert into public.email_outbox(to_email,subject,body,link) values (new.contact_email, 'We received your request ' || new.reference, 'Thank you, ' || new.contact_name || '. Your request to stay at ' || c.name || ' from ' || to_char(new.check_in,'DD Mon YYYY') || ' to ' || to_char(new.check_out,'DD Mon YYYY') || ' has been recorded. This is not a confirmed booking until the campsite accepts it.', '/campsite/' || c.slug); end if;
    elsif new.status is distinct from old.status then
      if new.status = 'cancelled' and auth.uid() = new.user_id then perform private.notify(c.owner_id, 'Booking request cancelled', new.reference || ' at ' || c.name || ' was cancelled by the camper.', '/dashboard/camp/bookings');
      else
        insert into public.notifications(user_id,title,body,link) select new.user_id, 'Your request for ' || c.name || ' was ' || new.status, new.owner_note, '/dashboard/camper/bookings' where new.user_id is not null;
        if new.contact_email is not null then insert into public.email_outbox(to_email,subject,body,link) values (new.contact_email, 'Your request ' || new.reference || ' was ' || new.status, c.name || ' has marked your request as ' || new.status || '.' || coalesce(' Message from the campsite: ' || new.owner_note,''), '/campsite/' || c.slug); end if; end if;
    end if;
  elsif tg_table_name = 'inquiries' then
    select name, owner_id into c from public.campsites where id = new.campsite_id;
    if c.owner_id is not null then perform private.notify(c.owner_id, 'New question about ' || c.name, left(new.message,200), '/dashboard/camp/inquiries'); else perform private.notify_staff('New message from ' || new.name, left(new.message,200), '/admin/inquiries'); end if;
  elsif tg_table_name = 'reviews' then
    if tg_op='INSERT' then perform private.notify_staff('Review waiting for approval', left(new.body,160), '/admin/reviews');
    elsif new.status='approved' and old.status <> 'approved' then select name, slug, owner_id into c from public.campsites where id = new.campsite_id;
      perform private.notify(c.owner_id, 'New review for ' || c.name, new.rating || ' stars', '/dashboard/camp/reviews'); insert into public.notifications(user_id,title,link) values (new.user_id,'Your review of ' || c.name || ' is live','/campsite/' || c.slug); end if;
  elsif tg_table_name = 'campsites' then
    if new.status = 'pending' and (tg_op='INSERT' or old.status <> 'pending') and current_user is not null and new.owner_id is not null then perform private.notify_staff('Campsite waiting for approval', new.name, '/admin/campsites/' || new.id);
    elsif tg_op='UPDATE' and new.status is distinct from old.status and new.status in ('published','rejected','suspended') then perform private.notify(new.owner_id, new.name || ' is now ' || new.status, new.rejection_reason, '/dashboard/camp/listings/' || new.id); end if;
  elsif tg_table_name = 'listing_claims' then perform private.notify_staff('New listing claim', left(new.evidence,160), '/admin/claims');
  elsif tg_table_name = 'verification_requests' then perform private.notify_staff('New verification request', new.business_name, '/admin/verifications');
  elsif tg_table_name = 'reports' then perform private.notify_staff('New report: ' || new.reason, left(new.details,160), '/admin/reports');
  end if; return null; end $$;
create or replace function public.track_event(p jsonb, visitor text) returns void language plpgsql security definer set search_path='' as $$
begin
  if p->>'event' not in ('page_view','campsite_view','search','whatsapp_click','phone_click','website_click','email_click','group_click','claim_click','directions_click','share') or length(visitor) < 16 then return; end if;
  if not private.rate_ok('track:' || left(visitor,64), 400, '1 hour') then return; end if;
  insert into public.analytics_events(event,visitor,path,campsite_id,term,results,referrer,device) values (p->>'event',left(visitor,64),left(p->>'path',200),(select id from public.campsites where id = nullif(p->>'campsite_id','')::uuid),lower(left(nullif(trim(p->>'term'),''),80)),nullif(p->>'results','')::int,left(nullif(p->>'referrer',''),120),left(p->>'device',12));
  if p->>'event'='campsite_view' and auth.uid() is not null then insert into public.recently_viewed(user_id,campsite_id) select auth.uid(), id from public.campsites where id = nullif(p->>'campsite_id','')::uuid on conflict (user_id,campsite_id) do update set viewed_at=now(); end if; end $$;
create or replace function public.decide_claim(claim uuid, approve boolean, note text default null) returns void language plpgsql security definer set search_path='' as $$
declare r record; begin
  if not private.is_admin() then raise exception 'Not allowed'; end if;
  select l.*, c.name, c.owner_id into r from public.listing_claims l join public.campsites c on c.id=l.campsite_id where l.id=claim and l.status='pending' for update of l,c; if not found then raise exception 'This claim was already decided'; end if;
  if approve and r.owner_id is not null then raise exception 'This campsite already has an owner'; end if;
  update public.listing_claims set status = case when approve then 'approved' else 'rejected' end, admin_note=note, decided_by=auth.uid(), decided_at=now() where id=claim;
  if approve then update public.campsites set owner_id=r.user_id where id=r.campsite_id; update public.user_roles set role='owner' where user_id=r.user_id and role='camper'; end if;
  perform private.notify(r.user_id, 'Your claim for ' || r.name || ' was ' || case when approve then 'approved' else 'declined' end, note, case when approve then '/dashboard/camp' else '/dashboard/camper' end); end $$;
create or replace function public.admin_overview(d1 date, d2 date) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare a timestamptz := d1::timestamp at time zone 'Africa/Nairobi'; b timestamptz := (d2+1)::timestamp at time zone 'Africa/Nairobi'; begin
  if not private.is_staff() then raise exception 'Not allowed'; end if;
  return (with e as materialized (select * from public.analytics_events where created_at >= a and created_at < b), days as (select g::date d from generate_series(d1,d2,'1 day') g)
  select jsonb_build_object(
   'counts', jsonb_build_object('campsites',(select count(*) from public.campsites where status='published'),'pending',(select count(*) from public.campsites where status='pending'),'users',(select count(*) from public.profiles),'owners',(select count(*) from public.user_roles where role='owner'),
     'claims',(select count(*) from public.listing_claims where status='pending'),'verifications',(select count(*) from public.verification_requests where status='pending'),'reviews',(select count(*) from public.reviews where status='pending'),'reports',(select count(*) from public.reports where status='open'),
     'inquiries',(select count(*) from public.inquiries where status='new' and campsite_id is null or status='new' and exists(select 1 from public.campsites c where c.id=campsite_id and c.owner_id is null)),'bookings_open',(select count(*) from public.booking_requests where status='requested'),'subscribers',(select count(*) from public.newsletter_subscribers where status='subscribed')),
   'visits',(select count(distinct visitor || created_at::date) from e),'visitors',(select count(distinct visitor) from e),'page_views',(select count(*) from e where event='page_view'),'camp_views',(select count(*) from e where event='campsite_view'),
   'email_clicks',(select count(*) from e where event='email_click'),'group_clicks',(select count(*) from e where event='group_click'),'claim_clicks',(select count(*) from e where event='claim_click'),'whatsapp',(select count(*) from e where event='whatsapp_click'),'phone',(select count(*) from e where event='phone_click'),'website',(select count(*) from e where event='website_click'),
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
create or replace function public.export_my_data() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := auth.uid(); begin if u is null then raise exception 'Sign in first'; end if;
  return jsonb_build_object('exported_at',now(),'profile',(select to_jsonb(x) from public.profiles x where id=u),'private',(select to_jsonb(x) from public.profile_private x where user_id=u),'owner',(select to_jsonb(x) from public.campsite_owners x where user_id=u),
   'bookings',(select jsonb_agg(to_jsonb(x)) from public.booking_requests x where user_id=u),'inquiries',(select jsonb_agg(to_jsonb(x)) from public.inquiries x where user_id=u),'saved',(select jsonb_agg(to_jsonb(x)) from public.favourites x where user_id=u),'recently_viewed',(select jsonb_agg(to_jsonb(x)) from public.recently_viewed x where user_id=u),
   'reviews',(select jsonb_agg(to_jsonb(x)) from public.reviews x where user_id=u),'trips',(select jsonb_agg(to_jsonb(x)) from public.trips x where user_id=u),
   'campsites',(select jsonb_agg(to_jsonb(x) - 'location') from public.campsites x where owner_id=u),'claims',(select jsonb_agg(to_jsonb(x)) from public.listing_claims x where user_id=u)); end $$;
create function public.popular_places() returns jsonb language sql stable security definer set search_path='' as $$
with v as (select distinct e.visitor,c.id,c.name,c.slug from public.analytics_events e join public.campsites c on e.campsite_id=c.id where c.status='published' and e.event='campsite_view' and e.created_at>=now()-interval '30 days')
select jsonb_build_object('camps',(select coalesce(jsonb_agg(x),'[]') from (select name,slug from v group by name,slug having count(*)>=3 order by count(*) desc,name limit 5)x),
'destinations',(select coalesce(jsonb_agg(x),'[]') from (select d.name,d.slug from v join public.campsite_destinations cd on v.id=cd.campsite_id join public.destinations d on cd.destination_id=d.id where d.published group by d.name,d.slug having count(distinct v.visitor)>=3 order by count(distinct v.visitor) desc,d.name limit 5)x))
$$;
grant execute on function public.popular_places() to anon,authenticated;

alter table public.profiles alter column is_public set default false;
