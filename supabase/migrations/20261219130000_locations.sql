-- Constituencies and wards (IEBC codes, the same list KITI.CO.KE uses) and county flags
create table public.constituencies (id smallint primary key, county_id smallint not null references public.counties(id) on delete cascade, name text not null, slug text not null unique);
create index on public.constituencies(county_id);
create table public.wards (id smallint primary key, constituency_id smallint not null references public.constituencies(id) on delete cascade, name text not null);
create index on public.wards(constituency_id);
alter table public.constituencies enable row level security; alter table public.wards enable row level security;
revoke all on public.constituencies, public.wards from anon, authenticated;
grant select on public.constituencies, public.wards to anon, authenticated; grant all on public.constituencies, public.wards to service_role;
create policy read on public.constituencies for select using (true); create policy read on public.wards for select using (true);
alter table public.counties add column flag_url text;
update public.counties set flag_url = '/counties/' || lpad(id::text,3,'0') || '.webp';
alter table public.campsites add column constituency_id smallint references public.constituencies(id) on delete set null, add column ward_id smallint references public.wards(id) on delete set null;
create index on public.campsites(constituency_id); create index on public.campsites(ward_id);
-- County always follows the constituency, and the constituency follows the ward
create or replace function private.align_location() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.ward_id is not null then select constituency_id into new.constituency_id from public.wards where id = new.ward_id; end if;
  if new.constituency_id is not null then select county_id into new.county_id from public.constituencies where id = new.constituency_id; end if; return new; end $$;
revoke execute on function private.align_location() from public, anon, authenticated;
create trigger a_align before insert or update of ward_id, constituency_id, county_id on public.campsites for each row execute function private.align_location();

create or replace view public.campsite_cards with (security_invoker = true) as
select c.id, c.slug, c.name, c.status, c.summary, c.town, c.lat, c.lng, c.price_from, c.price_unit, c.rating_avg, c.rating_count, c.google_rating, c.google_reviews, c.save_count,
  c.verified, c.featured, c.is_demo, c.max_guests, c.pets_allowed, c.family_friendly, c.accessible, c.requires_4x4, c.road_access, c.published_at, c.updated_at, c.availability_updated_at, c.owner_id, c.location, c.county_id,
  co.name as county, co.slug as county_slug,
  (select jsonb_build_object('url',i.url,'alt',i.alt,'credit',i.credit,'area',i.is_area_photo) from public.campsite_images i where i.campsite_id=c.id order by i.is_area_photo, i.sort limit 1) as image,
  (select coalesce(jsonb_agg(jsonb_build_object('slug',k.slug,'name',coalesce(k.short_name,k.name),'icon',k.icon,'color',k.color) order by k.sort),'[]') from public.campsite_categories x join public.camping_categories k on k.id=x.category_id where x.campsite_id=c.id) as categories,
  (select coalesce(jsonb_agg(jsonb_build_object('slug',a.slug,'name',a.name,'icon',a.icon) order by a.sort),'[]') from public.campsite_amenities x join public.amenities a on a.id=x.amenity_id where x.campsite_id=c.id) as amenities,
  (select coalesce(jsonb_agg(jsonb_build_object('slug',a.slug,'name',a.name,'icon',a.icon) order by a.sort),'[]') from public.campsite_activities x join public.activities a on a.id=x.activity_id where x.campsite_id=c.id) as activities,
  (select jsonb_build_object('slug',d.slug,'name',d.name) from public.campsite_destinations x join public.destinations d on d.id=x.destination_id where x.campsite_id=c.id and d.published order by x.distance_km / d.radius_km limit 1) as destination,
  cs.name as constituency, cs.slug as constituency_slug, w.name as ward, c.ward_id, co.flag_url as county_flag
from public.campsites c left join public.counties co on co.id=c.county_id left join public.constituencies cs on cs.id=c.constituency_id left join public.wards w on w.id=c.ward_id;

-- Search learns constituencies and wards
do $do$ declare s text := pg_get_functiondef('public.search_campsites(jsonb,integer,integer)'::regprocedure); begin
  s := replace(s, $x$or c.county ilike '%'||q||'%'$x$, $x$or c.county ilike '%'||q||'%' or c.constituency ilike '%'||q||'%' or c.ward ilike '%'||q||'%'$x$);
  s := replace(s, $x$and (nullif(p->>'town','') is null$x$, $x$and (nullif(p->>'constituency','') is null or c.constituency_slug = p->>'constituency') and (nullif(p->>'ward','') is null or c.ward_id = (p->>'ward')::int) and (nullif(p->>'town','') is null$x$);
  execute s; end $do$;
do $do$ declare s text := pg_get_functiondef('public.facet_counts()'::regprocedure); begin
  s := replace(s, $x$'total',(select$x$, $x$'constituencies',(select jsonb_object_agg(slug,n) from (select k.slug, count(*) n from public.campsites c join public.constituencies k on k.id=c.constituency_id where c.status='published' group by 1) a), 'total',(select$x$); execute s; end $do$;

create or replace function private.load_locations(j jsonb) returns text language plpgsql security definer set search_path='' as $$
begin
  insert into public.constituencies(id,county_id,name,slug) select id,county_id,name,slug from jsonb_populate_recordset(null::public.constituencies, j->'constituencies') on conflict do nothing;
  insert into public.wards(id,constituency_id,name) select id,constituency_id,name from jsonb_populate_recordset(null::public.wards, j->'wards') on conflict do nothing;
  update public.campsites c set ward_id=(m->>'ward_id')::smallint, summary = case when m ? 'old' then replace(c.summary,m->>'old',m->>'new') else c.summary end, description = case when m ? 'old' then replace(c.description,m->>'old',m->>'new') else c.description end
    from jsonb_array_elements(j->'campsites') m where c.google_place_id = m->>'pid' and c.ward_id is null;
  return (select count(*) from public.campsites where ward_id is not null)::text; end $$;
revoke execute on function private.load_locations(jsonb) from public, anon, authenticated;
do $$ begin if to_regprocedure('public.rls_auto_enable()') is not null then revoke execute on function public.rls_auto_enable() from public, anon, authenticated; end if; end $$;
