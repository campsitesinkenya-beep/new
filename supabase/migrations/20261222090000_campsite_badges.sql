-- Badges the team awards to camps. Names and artwork live in lib/badges.js.
create table public.campsite_badges (
  campsite_id uuid not null references public.campsites(id) on delete cascade,
  badge text not null check (badge ~ '^[a-z][a-z-]{2,40}$'),
  note text check (length(note) <= 160),
  awarded_by uuid default auth.uid() references auth.users(id) on delete set null,
  awarded_at timestamptz not null default now(),
  primary key (campsite_id, badge)
);
alter table public.campsite_badges enable row level security;
revoke all on public.campsite_badges from public, anon, authenticated;
-- The person who awarded a badge stays private.
grant select (campsite_id, badge, note, awarded_at) on public.campsite_badges to anon, authenticated;
grant insert (campsite_id, badge, note), update (note), delete on public.campsite_badges to authenticated;
create policy read on public.campsite_badges for select
  using (private.is_live(campsite_id) or private.owns(campsite_id) or (select private.is_staff()));
create policy ins on public.campsite_badges for insert to authenticated with check ((select private.is_admin()));
create policy edit on public.campsite_badges for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy del on public.campsite_badges for delete to authenticated using ((select private.is_admin()));
