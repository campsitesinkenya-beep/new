-- Roles, triggers and Row Level Security
grant usage on schema private to anon, authenticated;

create or replace function private.role_of(uid uuid) returns text language sql stable security definer set search_path='' as $$
  select coalesce((select r.role from public.user_roles r join public.profiles p on p.id = r.user_id where r.user_id = uid and not p.suspended), 'none') $$;
create or replace function private.is_staff() returns boolean language sql stable security definer set search_path='' as $$ select private.role_of(auth.uid()) in ('moderator','admin','super_admin') $$;
create or replace function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$ select private.role_of(auth.uid()) in ('admin','super_admin') $$;
create or replace function private.is_super() returns boolean language sql stable security definer set search_path='' as $$ select private.role_of(auth.uid()) = 'super_admin' $$;
create or replace function private.is_active() returns boolean language sql stable security definer set search_path='' as $$ select private.role_of(auth.uid()) <> 'none' $$;
create or replace function private.owns(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.campsites c where c.id = cid and c.owner_id = auth.uid()) and private.is_active() $$;
create or replace function private.is_live(cid uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.campsites c where c.id = cid and c.status = 'published') $$;
create or replace function private.rate_ok(k text, max_hits int, win interval) returns boolean language plpgsql security definer set search_path='' as $$
declare n int; begin
  perform pg_advisory_xact_lock(hashtext(k));
  delete from private.rate_limits where key = k and hit_at < now() - win;
  select count(*) into n from private.rate_limits where key = k;
  if n >= max_hits then return false; end if;
  insert into private.rate_limits(key) values (k); return true; end $$;
create or replace function private.notify(uid uuid, t text, b text, l text) returns void language plpgsql security definer set search_path='' as $$
declare e text; begin
  if uid is null then return; end if;
  insert into public.notifications(user_id,title,body,link) values (uid,t,b,l);
  select pp.email into e from public.profile_private pp where pp.user_id = uid and pp.email_notifications;
  if e is not null then insert into public.email_outbox(to_email,subject,body,link) values (e,t,coalesce(b,''),l); end if; end $$;
create or replace function private.notify_staff(t text, b text, l text) returns void language plpgsql security definer set search_path='' as $$
declare r record; begin for r in select user_id from public.user_roles where role in ('admin','super_admin') loop perform private.notify(r.user_id,t,b,l); end loop; end $$;
revoke execute on all functions in schema private from public;
grant execute on function private.is_staff(), private.is_admin(), private.is_super(), private.is_active(), private.owns(uuid), private.is_live(uuid) to anon, authenticated;

-- New accounts ----------------------------------------------------------------
create or replace function private.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
declare nm text := left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'),''), 'Camper'),80); u text;
begin
  u := nullif(left(private.slugify(nm),28),''); 
  insert into public.profiles(id, display_name, username) values (new.id, nm, coalesce(u,'camper') || '-' || substr(replace(new.id::text,'-',''),1,6));
  insert into public.profile_private(user_id, email, marketing_opt_in) values (new.id, new.email, coalesce((new.raw_user_meta_data->>'marketing')::boolean,false));
  insert into public.user_roles(user_id, role) values (new.id, case when new.raw_user_meta_data->>'account_type' = 'owner' then 'owner' else 'camper' end);
  return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();
-- The address in private.bootstrap_admins becomes super admin only once its email is confirmed.
create or replace function private.handle_confirmed_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
  update public.profile_private set email = new.email where user_id = new.id and email is distinct from new.email;
  if new.email_confirmed_at is not null and exists(select 1 from private.bootstrap_admins b where b.email = lower(new.email)) then
    update public.user_roles set role = 'super_admin' where user_id = new.id;
    delete from private.bootstrap_admins where email = lower(new.email);
  end if; return new; end $$;
create trigger on_auth_user_confirmed after insert or update of email_confirmed_at, email on auth.users for each row execute function private.handle_confirmed_user();

-- Guards: these run as the caller, so only direct API writes are restricted ------
create or replace function private.guard_campsite() returns trigger language plpgsql set search_path='' as $$
begin
  if current_user not in ('anon','authenticated') then return new; end if;
  if private.is_admin() then
    if new.status = 'published' and (tg_op='INSERT' or old.status <> 'published') then new.published_at := coalesce(new.published_at, now()); end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid(); new.status := case when new.status='pending' then 'pending' else 'draft' end;
    new.verified := false; new.featured := false; new.rating_avg := null; new.rating_count := 0; new.save_count := 0; new.source := 'owner'; new.is_demo := false;
    new.google_rating := null; new.google_reviews := null; new.google_place_id := null; new.google_url := null; new.published_at := null; new.price_from := null; new.price_unit := null; new.slug := ''; return new;
  end if;
  if new.status is distinct from old.status and not (
     (old.status in ('draft','rejected') and new.status = 'pending') or (old.status in ('draft','pending','published','rejected') and new.status = 'archived') or (old.status in ('pending','archived','rejected') and new.status = 'draft')) then
    raise exception 'You cannot change the listing to that status'; end if;
  new.owner_id := old.owner_id; new.slug := old.slug; new.verified := old.verified; new.verified_at := old.verified_at; new.featured := old.featured; new.featured_until := old.featured_until;
  new.rating_avg := old.rating_avg; new.rating_count := old.rating_count; new.save_count := old.save_count; new.google_rating := old.google_rating; new.google_reviews := old.google_reviews;
  new.google_place_id := old.google_place_id; new.google_url := old.google_url; new.source := old.source; new.is_demo := old.is_demo; new.published_at := old.published_at; new.price_from := old.price_from; new.price_unit := old.price_unit;
  new.rejection_reason := old.rejection_reason;
  return new; end $$;
create trigger b_guard before insert or update on public.campsites for each row execute function private.guard_campsite();

create or replace function private.guard_misc() returns trigger language plpgsql set search_path='' as $$
begin
  if current_user not in ('anon','authenticated') or private.is_staff() then return new; end if;
  if tg_table_name = 'profiles' then new.suspended := old.suspended; new.created_at := old.created_at;
  elsif tg_table_name = 'campsite_owners' then if tg_op='INSERT' then new.verified := false; new.verified_at := null; else new.verified := old.verified; new.verified_at := old.verified_at; end if;
  elsif tg_table_name = 'profile_private' then new.email := old.email;
  elsif tg_table_name = 'reviews' then new.status := 'pending'; if tg_op='UPDATE' then new.campsite_id := old.campsite_id; end if;
  elsif tg_table_name = 'community_posts' then
    if tg_op='INSERT' then new.like_count := 0; new.comment_count := 0; new.status := 'published'; else new.like_count := old.like_count; new.comment_count := old.comment_count; new.status := old.status; end if;
    if (length(new.body) - length(replace(lower(new.body),'http',''))) / 4 > 1 then new.status := 'pending'; end if;
  elsif tg_table_name = 'community_comments' then new.status := case when new.body ~* 'https?://' then 'pending' else 'published' end;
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
create trigger b_guard before update on public.profiles for each row execute function private.guard_misc();
create trigger b_guard before update on public.profile_private for each row execute function private.guard_misc();
create trigger b_guard before update on public.booking_requests for each row execute function private.guard_misc();
create trigger b_guard before update on public.inquiries for each row execute function private.guard_misc();
do $$ declare t text; begin for t in select unnest(array['campsite_owners','reviews','community_posts','community_comments','listing_claims','verification_requests']) loop
  execute format('create trigger b_guard before insert or update on public.%I for each row execute function private.guard_misc()', t); end loop; end $$;

-- Posting limits (spam protection)
create or replace function private.limit_posting() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or private.is_staff() then return new; end if;
  if not private.rate_ok(tg_table_name || ':' || auth.uid()::text, tg_argv[0]::int, '1 hour') then raise exception 'You are doing that too often. Please try again in a while.'; end if;
  return new; end $$;
create trigger c_limit before insert on public.community_posts for each row execute function private.limit_posting('6');
create trigger c_limit before insert on public.community_comments for each row execute function private.limit_posting('30');
create trigger c_limit before insert on public.reviews for each row execute function private.limit_posting('8');
create trigger c_limit before insert on public.listing_claims for each row execute function private.limit_posting('5');
create trigger c_limit before insert on public.campsites for each row execute function private.limit_posting('15');

-- Keep counts, ratings, price and nearby destinations in step ---------------------
create or replace function private.sync_rating() returns trigger language plpgsql security definer set search_path='' as $$
declare cid uuid := case when tg_op='DELETE' then old.campsite_id else new.campsite_id end; begin
  update public.campsites c set rating_avg = s.a, rating_count = s.n from (select round(avg(rating),2) a, count(*) n from public.reviews where campsite_id = cid and status='approved') s where c.id = cid; return null; end $$;
create trigger z_rating after insert or update or delete on public.reviews for each row execute function private.sync_rating();
create or replace function private.sync_saves() returns trigger language plpgsql security definer set search_path='' as $$
declare cid uuid := case when tg_op='DELETE' then old.campsite_id else new.campsite_id end; begin update public.campsites set save_count = (select count(*) from public.favourites where campsite_id = cid) where id = cid; return null; end $$;
create trigger z_saves after insert or delete on public.favourites for each row execute function private.sync_saves();
create or replace function private.sync_price() returns trigger language plpgsql security definer set search_path='' as $$
declare cid uuid := case when tg_op='DELETE' then old.campsite_id else new.campsite_id end; begin
  update public.campsites set price_from = null, price_unit = null where id = cid;
  update public.campsites c set price_from = p.amount, price_unit = p.unit from (select amount, unit from public.campsite_prices where campsite_id = cid and kind in ('camping','accommodation') and guest <> 'child' and audience <> 'non_resident' and currency='KES' and amount > 0 order by amount limit 1) p where c.id = cid; return null; end $$;
create trigger z_price after insert or update or delete on public.campsite_prices for each row execute function private.sync_price();
create or replace function private.sync_availability() returns trigger language plpgsql security definer set search_path='' as $$
begin update public.campsites set availability_updated_at = now() where id = case when tg_op='DELETE' then old.campsite_id else new.campsite_id end; return null; end $$;
create trigger z_avail after insert or update or delete on public.availability for each row execute function private.sync_availability();
create or replace function private.sync_post_counts() returns trigger language plpgsql security definer set search_path='' as $$
declare pid uuid := case when tg_op='DELETE' then old.post_id else new.post_id end; begin
  update public.community_posts set like_count = (select count(*) from public.community_likes where post_id=pid), comment_count = (select count(*) from public.community_comments where post_id=pid and status='published') where id = pid; return null; end $$;
create trigger z_count after insert or delete on public.community_likes for each row execute function private.sync_post_counts();
create trigger z_count after insert or update or delete on public.community_comments for each row execute function private.sync_post_counts();
create or replace function private.map_campsite() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op = 'UPDATE' and new.lat is not distinct from old.lat and new.lng is not distinct from old.lng then return null; end if;
  delete from public.campsite_destinations where campsite_id = new.id;
  insert into public.campsite_destinations(campsite_id,destination_id,distance_km) select new.id, d.id, round((extensions.st_distance(d.location,new.location)/1000)::numeric,1) from public.destinations d where extensions.st_dwithin(d.location,new.location,d.radius_km*1000); return null; end $$;
create trigger z_map after insert or update on public.campsites for each row execute function private.map_campsite();
create or replace function private.map_destination() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op = 'UPDATE' and new.lat = old.lat and new.lng = old.lng and new.radius_km = old.radius_km then return null; end if;
  delete from public.campsite_destinations where destination_id = new.id;
  insert into public.campsite_destinations(campsite_id,destination_id,distance_km) select c.id, new.id, round((extensions.st_distance(c.location,new.location)/1000)::numeric,1) from public.campsites c where extensions.st_dwithin(c.location,new.location,new.radius_km*1000); return null; end $$;
create trigger z_map after insert or update on public.destinations for each row execute function private.map_destination();

-- Notifications -------------------------------------------------------------------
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
  elsif tg_table_name = 'community_comments' then insert into public.notifications(user_id,title,body,link) select p.user_id, 'New reply to your post', left(new.body,140), '/community/' || p.id from public.community_posts p where p.id = new.post_id and p.user_id <> new.user_id;
  end if; return null; end $$;
create trigger zz_event after insert or update on public.booking_requests for each row execute function private.on_event();
create trigger zz_event after insert or update on public.reviews for each row execute function private.on_event();
create trigger zz_event after insert or update of status on public.campsites for each row execute function private.on_event();
do $$ declare t text; begin for t in select unnest(array['inquiries','listing_claims','verification_requests','reports','community_comments']) loop execute format('create trigger zz_event after insert on public.%I for each row execute function private.on_event()', t); end loop; end $$;

-- Audit trail for staff changes ---------------------------------------------------
create or replace function private.audit() returns trigger language plpgsql security definer set search_path='' as $$
declare n jsonb := case when tg_op='DELETE' then null else to_jsonb(new) end; o jsonb := case when tg_op='INSERT' then null else to_jsonb(old) end; d jsonb; begin
  if not private.is_staff() then return null; end if;
  select jsonb_object_agg(k, jsonb_build_object('from', left(o->>k,300), 'to', left(n->>k,300))) into d from jsonb_object_keys(coalesce(n,o)) k where tg_op='UPDATE' and k not in ('updated_at','location') and n->k is distinct from o->k;
  if tg_op='UPDATE' and d is null then return null; end if;
  insert into public.audit_logs(actor_id,action,table_name,record_id,summary,changes) values (auth.uid(), lower(tg_op), tg_table_name, coalesce(n,o)->>'id', coalesce(coalesce(n,o)->>'name', coalesce(n,o)->>'title', coalesce(n,o)->>'question', coalesce(n,o)->>'label', coalesce(n,o)->>'key', coalesce(n,o)->>'role'), d); return null; end $$;
do $$ declare t text; begin for t in select unnest(array['campsites','destinations','counties','camping_categories','amenities','activities','articles','article_categories','faqs','pages','nav_items','site_settings','user_roles','profiles','reviews','community_posts','community_comments','reports','booking_requests','listing_claims','verification_requests','newsletter_subscribers','media','inquiries']) loop
  execute format('create trigger zzz_audit after insert or update or delete on public.%I for each row execute function private.audit()', t); end loop; end $$;

-- Row Level Security --------------------------------------------------------------
do $$ declare t text; begin for t in select tablename from pg_tables where schemaname='public' loop
  execute format('alter table public.%I enable row level security', t);
  execute format('revoke all on public.%I from anon, authenticated', t);
  execute format('grant select on public.%I to anon', t);
  execute format('grant select, insert, update, delete on public.%I to authenticated', t);
end loop; end $$;
revoke all on public.email_outbox from anon, authenticated;
revoke insert, update, delete on public.audit_logs, public.analytics_events from authenticated;
grant all on all tables in schema public to service_role; grant usage, select on all sequences in schema public to service_role;

-- Reference content: everyone reads published rows, admins manage
do $$ declare t text; begin
  foreach t in array array['destinations','camping_categories','amenities','activities','pages'] loop execute format('create policy read on public.%I for select using (published or (select private.is_staff()))', t); end loop;
  foreach t in array array['counties','article_categories','site_settings'] loop execute format('create policy read on public.%I for select using (true)', t); end loop;
  foreach t in array array['destinations','camping_categories','amenities','activities','pages','counties','article_categories','site_settings','articles','nav_items','campsite_private'] loop
    execute format('create policy admin_insert on public.%I for insert to authenticated with check ((select private.is_admin()))', t);
    execute format('create policy admin_update on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    execute format('create policy admin_delete on public.%I for delete to authenticated using ((select private.is_admin()))', t); end loop;
end $$;
create policy read on public.nav_items for select using (visible or (select private.is_staff()));
create policy read on public.articles for select using ((status='published' and published_at <= now()) or (select private.is_staff()));
create policy read on public.campsite_private for select to authenticated using ((select private.is_admin()));

-- People
create policy read on public.profiles for select using ((is_public and not suspended) or id = (select auth.uid()) or (select private.is_staff()));
create policy edit on public.profiles for update to authenticated using (id = (select auth.uid()) or (select private.is_admin())) with check (id = (select auth.uid()) or (select private.is_admin()));
create policy read on public.profile_private for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy edit on public.profile_private for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy read on public.user_roles for select to authenticated using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy read on public.campsite_owners for select to authenticated using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy ins on public.campsite_owners for insert to authenticated with check (user_id = (select auth.uid()));
create policy edit on public.campsite_owners for update to authenticated using (user_id = (select auth.uid()) or (select private.is_admin())) with check (user_id = (select auth.uid()) or (select private.is_admin()));

-- Campsites and everything attached to them
create policy read on public.campsites for select using (status='published' or owner_id = (select auth.uid()) or (select private.is_staff()));
create policy ins on public.campsites for insert to authenticated with check ((select private.is_admin()) or (owner_id = (select auth.uid()) and (select private.is_active())));
create policy edit on public.campsites for update to authenticated using ((select private.is_admin()) or (owner_id = (select auth.uid()) and status <> 'suspended' and (select private.is_active()))) with check ((select private.is_admin()) or owner_id = (select auth.uid()));
create policy del on public.campsites for delete to authenticated using ((select private.is_admin()) or (owner_id = (select auth.uid()) and status = 'draft'));
do $$ declare t text; begin foreach t in array array['campsite_images','accommodation_types','campsite_prices','availability','campsite_categories','campsite_amenities','campsite_activities'] loop
  execute format('create policy read on public.%I for select using (private.is_live(campsite_id) or private.owns(campsite_id) or (select private.is_staff()))', t);
  execute format('create policy ins on public.%I for insert to authenticated with check (private.owns(campsite_id) or (select private.is_admin()))', t);
  execute format('create policy edit on public.%I for update to authenticated using (private.owns(campsite_id) or (select private.is_admin())) with check (private.owns(campsite_id) or (select private.is_admin()))', t);
  execute format('create policy del on public.%I for delete to authenticated using (private.owns(campsite_id) or (select private.is_admin()))', t); end loop; end $$;
create policy read on public.campsite_destinations for select using (private.is_live(campsite_id) or (select private.is_staff()));
create policy read on public.faqs for select using (published or (select private.is_staff()) or (campsite_id is not null and private.owns(campsite_id)));
create policy ins on public.faqs for insert to authenticated with check ((select private.is_admin()) or (campsite_id is not null and private.owns(campsite_id)));
create policy edit on public.faqs for update to authenticated using ((select private.is_admin()) or (campsite_id is not null and private.owns(campsite_id))) with check ((select private.is_admin()) or (campsite_id is not null and private.owns(campsite_id)));
create policy del on public.faqs for delete to authenticated using ((select private.is_admin()) or (campsite_id is not null and private.owns(campsite_id)));

-- Bookings and questions are created through functions; the parties can read them
create policy read on public.booking_requests for select to authenticated using (user_id = (select auth.uid()) or private.owns(campsite_id) or (select private.is_admin()));
create policy edit on public.booking_requests for update to authenticated using (private.owns(campsite_id) or (select private.is_admin())) with check (private.owns(campsite_id) or (select private.is_admin()));
create policy read on public.booking_guests for select to authenticated using (exists(select 1 from public.booking_requests b where b.id = booking_id));
create policy ins on public.booking_guests for insert to authenticated with check (exists(select 1 from public.booking_requests b where b.id = booking_id and b.user_id = (select auth.uid())));
create policy del on public.booking_guests for delete to authenticated using (exists(select 1 from public.booking_requests b where b.id = booking_id and b.user_id = (select auth.uid())));
create policy read on public.inquiries for select to authenticated using (user_id = (select auth.uid()) or (campsite_id is not null and private.owns(campsite_id)) or (select private.is_admin()));
create policy edit on public.inquiries for update to authenticated using ((campsite_id is not null and private.owns(campsite_id)) or (select private.is_admin())) with check ((campsite_id is not null and private.owns(campsite_id)) or (select private.is_admin()));

-- A camper's own things
create policy own on public.favourites for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and private.is_live(campsite_id));
create policy own on public.recently_viewed for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and private.is_live(campsite_id));
create policy read on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy edit on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy read on public.trips for select using (visibility = 'public' or user_id = (select auth.uid()));
create policy ins on public.trips for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_active()));
create policy edit on public.trips for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy del on public.trips for delete to authenticated using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy read on public.trip_campsites for select using (exists(select 1 from public.trips t where t.id = trip_id));
create policy ins on public.trip_campsites for insert to authenticated with check (exists(select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid())) and private.is_live(campsite_id));
create policy edit on public.trip_campsites for update to authenticated using (exists(select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid()))) with check (exists(select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid())));
create policy del on public.trip_campsites for delete to authenticated using (exists(select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid())));

-- Reviews
create policy read on public.reviews for select using (status='approved' or user_id = (select auth.uid()) or (select private.is_staff()));
create policy ins on public.reviews for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_active()) and private.is_live(campsite_id) and not private.owns(campsite_id));
create policy edit on public.reviews for update to authenticated using (user_id = (select auth.uid()) or (select private.is_staff())) with check (user_id = (select auth.uid()) or (select private.is_staff()));
create policy del on public.reviews for delete to authenticated using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy read on public.review_images for select using (exists(select 1 from public.reviews r where r.id = review_id));
create policy ins on public.review_images for insert to authenticated with check (exists(select 1 from public.reviews r where r.id = review_id and r.user_id = (select auth.uid())));
create policy del on public.review_images for delete to authenticated using (exists(select 1 from public.reviews r where r.id = review_id and (r.user_id = (select auth.uid()) or (select private.is_staff()))));
create policy read on public.review_responses for select using (exists(select 1 from public.reviews r where r.id = review_id));
create policy ins on public.review_responses for insert to authenticated with check (responder_id = (select auth.uid()) and exists(select 1 from public.reviews r where r.id = review_id and r.status='approved' and private.owns(r.campsite_id)));
create policy edit on public.review_responses for update to authenticated using (responder_id = (select auth.uid())) with check (responder_id = (select auth.uid()));
create policy del on public.review_responses for delete to authenticated using (responder_id = (select auth.uid()) or (select private.is_staff()));

-- Claims and verification
create policy read on public.listing_claims for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy ins on public.listing_claims for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_active()) and exists(select 1 from public.campsites c where c.id = campsite_id and c.owner_id is null));
create policy read on public.verification_requests for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy ins on public.verification_requests for insert to authenticated with check (user_id = (select auth.uid()) and private.owns(campsite_id));

-- Community
create policy read on public.community_posts for select using (status='published' or user_id = (select auth.uid()) or (select private.is_staff()));
create policy ins on public.community_posts for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_active()));
create policy edit on public.community_posts for update to authenticated using (user_id = (select auth.uid()) or (select private.is_staff())) with check (user_id = (select auth.uid()) or (select private.is_staff()));
create policy del on public.community_posts for delete to authenticated using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy read on public.community_comments for select using ((status='published' and exists(select 1 from public.community_posts p where p.id = post_id)) or user_id = (select auth.uid()) or (select private.is_staff()));
create policy ins on public.community_comments for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_active()) and exists(select 1 from public.community_posts p where p.id = post_id and p.status='published'));
create policy edit on public.community_comments for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy del on public.community_comments for delete to authenticated using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy own on public.community_likes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and (select private.is_active()));
create policy own on public.user_follows for all to authenticated using (follower_id = (select auth.uid())) with check (follower_id = (select auth.uid()) and (select private.is_active()));
create policy followed on public.user_follows for select to authenticated using (following_id = (select auth.uid()));

-- Staff queues
create policy read on public.reports for select to authenticated using (reporter_id = (select auth.uid()) or (select private.is_staff()));
create policy edit on public.reports for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy read on public.newsletter_subscribers for select to authenticated using ((select private.is_admin()));
create policy edit on public.newsletter_subscribers for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy del on public.newsletter_subscribers for delete to authenticated using ((select private.is_admin()));
create policy read on public.analytics_events for select to authenticated using ((select private.is_admin()));
create policy read on public.audit_logs for select to authenticated using ((select private.is_admin()));
create policy read on public.media for select to authenticated using ((select private.is_staff()) or uploaded_by = (select auth.uid()));
create policy ins on public.media for insert to authenticated with check (uploaded_by = (select auth.uid()) and (select private.is_active()));
create policy edit on public.media for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy del on public.media for delete to authenticated using ((select private.is_admin()) or uploaded_by = (select auth.uid()));

-- File storage: photos are public, verification papers are private. Everyone writes only inside their own folder.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('photos','photos',true,3145728,array['image/webp']), ('documents','documents',false,5242880,array['image/webp','application/pdf']) on conflict (id) do nothing;
create policy "own folder upload" on storage.objects for insert to authenticated with check (bucket_id in ('photos','documents') and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.is_active()));
create policy "own folder delete" on storage.objects for delete to authenticated using (bucket_id in ('photos','documents') and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin())));
create policy "own or admin read" on storage.objects for select to authenticated using (bucket_id in ('photos','documents') and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin())));
