-- Badges become data the team can create, edit, reorder and delete.
create table public.badges (
  slug text primary key check (slug ~ '^[a-z][a-z0-9-]{1,40}$'),
  name text not null check (length(trim(name)) between 2 and 40),
  about text not null check (length(trim(about)) between 5 and 120),
  shape text not null default 'circle' check (shape in ('shield','circle','hexagon','arch')),
  art text not null check (art ~ '^[a-z][a-z-]{1,40}$'),
  back text not null check (back ~ '^#[0-9a-f]{6}$'),
  front text not null check (front ~ '^#[0-9a-f]{6}$'),
  sort int not null default 100,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.badges (slug, name, about, shape, art, back, front, sort) values
  ('top-pick','Top pick','One of our team’s favourite camps in Kenya.','shield','top-pick','#173f28','#ffca53',10),
  ('warm-welcome','Warm welcome','Hosts who look after their guests.','circle','warm-welcome','#a94114','#ffd9a0',20),
  ('stargazer','Stargazer','Dark skies and open views at night.','hexagon','stargazer','#1d2f52','#ffe2a3',30),
  ('sunrise-view','Sunrise view','Worth setting an alarm for.','arch','sunrise-view','#c9471b','#fff0c9',40),
  ('wild-neighbour','Wild neighbours','Wildlife is part of the stay.','shield','wild-neighbour','#7a4a1c','#ffdf9e',50),
  ('family-favourite','Family favourite','Easy and fun with children.','circle','family-favourite','#186746','#ffca53',60),
  ('green-camp','Green camp','Goes further to care for nature.','hexagon','green-camp','#3f7a3a','#e7f3c8',70),
  ('hidden-gem','Hidden gem','Few people know it yet.','arch','hidden-gem','#5a2f5e','#ffd2e0',80),
  ('waterside','By the water','A lake, river or beach at your feet.','circle','waterside','#176a80','#d8f3f2',90),
  ('trailhead','Trailhead','Good walks start right here.','arch','trailhead','#4b5a2a','#f3e6b8',100);
-- The link to badges replaces the older, stricter spelling rule.
alter table public.campsite_badges
  drop constraint campsite_badges_badge_check,
  add constraint campsite_badges_badge_fkey foreign key (badge)
  references public.badges(slug) on update cascade on delete cascade;
create index campsite_badges_badge_idx on public.campsite_badges (badge);

alter table public.badges enable row level security;
revoke all on public.badges from public, anon, authenticated;
grant select on public.badges to anon, authenticated;
grant insert, update, delete on public.badges to authenticated;
create policy read on public.badges for select using (active or (select private.is_staff()));
create policy ins on public.badges for insert to authenticated with check ((select private.is_admin()));
create policy edit on public.badges for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy del on public.badges for delete to authenticated using ((select private.is_admin()));

-- At most four badges per camp, also when many are awarded at once.
create function private.badge_limit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.campsite_badges b
    where b.campsite_id in (select n.campsite_id from new_rows n)
    group by b.campsite_id having count(*) > 4
  ) then
    raise exception 'A camp can have up to 4 badges.';
  end if;
  return null;
end $$;
create trigger badge_limit after insert on public.campsite_badges
  referencing new table as new_rows for each statement execute function private.badge_limit();
create trigger zzz_audit after insert or update or delete on public.campsite_badges
  for each row execute function private.audit();
create trigger zzz_audit after insert or update or delete on public.badges
  for each row execute function private.audit();
