create table public.ck_plans(
 code text primary key check(code in ('free','standard','premium','lifetime')),
 photos integer not null check(photos between 1 and 20),
 videos integer not null check(videos between 0 and 5),
 monthly integer, annual integer
);
insert into public.ck_plans values ('free',3,0,null,null),('standard',6,0,499,4990),('premium',10,2,999,9990),('lifetime',15,3,null,null);
alter table public.ck_plans enable row level security;
revoke all on public.ck_plans from public,anon,authenticated;
grant select on public.ck_plans to anon,authenticated;
create policy plans_read on public.ck_plans for select using(true);
create table public.ck_memberships(
 campsite_id uuid primary key references public.campsites(id) on delete cascade,
 plan text not null references public.ck_plans(code),
 slot smallint unique check(slot between 1 and 15),
 expires date,
 check((plan='lifetime' and expires is null) or (plan in ('standard','premium') and expires is not null and slot is null))
);
alter table public.ck_memberships enable row level security;
revoke all on public.ck_memberships from public,anon,authenticated;
grant select on public.ck_memberships to anon,authenticated;
create policy membership_read on public.ck_memberships for select using(private.is_live(campsite_id) or private.owns(campsite_id) or private.is_admin());
create function public.ck_slots() returns int language sql stable security definer set search_path='' as $$
select 15-count(slot)::int from public.ck_memberships $$;
create function private.ck_award() returns trigger language plpgsql security definer set search_path='' as $$
declare next_slot int;
begin
 if new.mode='live' and old.paid_at is null and new.paid_at is not null then
 if new.amount_minor<>49900 then raise exception 'Incorrect lifetime fee';end if;
 perform pg_advisory_xact_lock(62090109);
 if not exists(select from public.ck_listing_payments where payer=new.payer and mode='live' and paid_at is not null and reference<>new.reference) then select min(n) into next_slot from generate_series(1,15) n where not exists(select 1 from public.ck_memberships m where m.slot=n); end if;
 insert into public.ck_memberships(campsite_id,plan,slot) values(new.campsite_id,'lifetime',next_slot)
 on conflict(campsite_id) do update set plan='lifetime',expires=null,slot=excluded.slot;
 end if;
 return new;
end $$;
create trigger ck_award after update of paid_at on public.ck_listing_payments for each row execute function private.ck_award();
create function public.ck_grant_plan(camp uuid,tier text,until_day date) returns void language plpgsql security definer set search_path='' as $$
begin
 if private.is_admin() is not true or tier not in ('standard','premium') or until_day<=(now() at time zone 'Africa/Nairobi')::date then raise exception 'Invalid grant';end if;
 insert into public.ck_memberships(campsite_id,plan,expires) values(camp,tier,until_day)
 on conflict(campsite_id) do update set plan=tier,expires=until_day where ck_memberships.plan<>'lifetime';
 if not found then raise exception 'Lifetime memberships cannot expire';end if;
end $$;
revoke all on function public.ck_grant_plan(uuid,text,date) from public,anon;
grant execute on function public.ck_grant_plan(uuid,text,date) to authenticated;
create table public.ck_videos(
 campsite_id uuid references public.campsites(id) on delete cascade,
 video_id text check(video_id ~ '^[A-Za-z0-9_-]{11}$'),
 primary key(campsite_id,video_id)
);
alter table public.ck_videos enable row level security;
revoke all on public.ck_videos from public,anon,authenticated;
grant select on public.ck_videos to anon,authenticated;
grant insert,delete on public.ck_videos to authenticated;
create policy video_view on public.ck_videos for select using(private.is_live(campsite_id) or private.owns(campsite_id) or private.is_admin());
create policy video_manage on public.ck_videos for all to authenticated using(private.owns(campsite_id) or private.is_admin()) with check(private.owns(campsite_id) or private.is_admin());
create function public.ck_benefits(camp uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('plan',p.code,'photos',p.photos,'videos',p.videos,'slot',m.slot,'expires',m.expires)
 from (select 1) s left join public.ck_memberships m on m.campsite_id=camp and (m.expires is null or m.expires>(now() at time zone 'Africa/Nairobi')::date)
 join public.ck_plans p on p.code=coalesce(m.plan,'free') where private.is_live(camp) or private.owns(camp) or private.is_admin()
$$;
create function private.ck_media_limit() returns trigger language plpgsql security definer set search_path='' as $$
declare benefits jsonb;
begin
 if tg_op='UPDATE' and old.campsite_id=new.campsite_id then return new; end if;
 perform 1 from public.campsites where id=new.campsite_id for update;
 benefits:=public.ck_benefits(new.campsite_id);
 if benefits is null then raise exception 'Listing unavailable';end if;
 if tg_table_name='ck_videos' then
 if (select count(*) from public.ck_videos where campsite_id=new.campsite_id)>=(benefits->>'videos')::int then raise exception 'Video limit reached';end if;
 elsif (select count(*) from public.campsite_images where campsite_id=new.campsite_id)>=(benefits->>'photos')::int then raise exception 'Photo limit reached';end if;
 return new;
end $$;
create trigger ck_photo_limit before insert or update of campsite_id on public.campsite_images for each row execute function private.ck_media_limit();
create trigger ck_video_limit before insert on public.ck_videos for each row execute function private.ck_media_limit();
create function public.ck_calendar(camp uuid,room uuid,party int) returns jsonb language sql stable security definer set search_path='' as $$
with nights as (select (now() at time zone 'Africa/Nairobi')::date + i as day from generate_series(0,365) i),
counts as (
select n.day,coalesce(sum(b.adults+b.children),0) guests,count(b.id) filter(where b.accommodation_type_id=room) booked,
count(b.id) filter(where room is null or b.accommodation_type_id is null) exclusive_count
from nights n left join public.booking_requests b on b.campsite_id=camp and b.status='accepted' and n.day>=b.check_in and n.day<b.check_out group by n.day)
select jsonb_object_agg(n.day,case
when a.status='blocked' or n.exclusive_count>0 or n.guests+party>c.max_guests or party>u.capacity or n.booked>=coalesce(u.units,1) then 'blocked'
when a.status is null then 'unconfirmed'
when c.max_guests-n.guests-party<=1 or (room is not null and u.units-n.booked<=2) then 'limited'
else 'available' end)
from counts n join public.campsites c on c.id=camp and c.status='published'
left join public.availability a on a.campsite_id=c.id and a.day=n.day
left join public.accommodation_types u on u.campsite_id=c.id and u.id=room
where party between 1 and 400 and (room is null or u.id is not null)
$$;
grant execute on function public.ck_slots(),public.ck_benefits(uuid),public.ck_calendar(uuid,uuid,int) to anon,authenticated;
