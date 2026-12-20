create table public.ck_revenue (
 id uuid primary key default gen_random_uuid(),
 entry_ref text unique not null check (length(trim(entry_ref)) between 1 and 90),
 kind text not null check(kind in ('monthly','annual','receipt','refund')),
 amount numeric(12,2) not null check(amount>0 and amount<'Infinity'::numeric),
 starts date not null, ends date check(ends>starts),
 source text check(length(source)<=120),
 booking_ref text references public.booking_requests(reference),
 created_at timestamptz not null default now()
);
create table public.ck_redirects (
 old_path text primary key check(old_path ~ '^/[a-z0-9_-]+(/[a-z0-9_-]+)?$' and old_path !~ '^/(account|track|trips|admin|dashboard|api|saved|reset|host|map|_next)(/|$)'),
 new_path text not null check(new_path ~ '^/(campsites|guides|counties|destinations|constituencies|camping-types)(/[a-z0-9_-]+)?$' and old_path<>new_path)
);
create table private.ck_attribution(
 booking_id uuid primary key references public.booking_requests(id) on delete cascade, source text not null
);
alter table private.ck_attribution enable row level security;
revoke all on private.ck_attribution from public,anon,authenticated;
alter table public.ck_revenue enable row level security;
alter table public.ck_redirects enable row level security;
revoke all on public.ck_revenue,public.ck_redirects from public,anon,authenticated;
grant select,insert,update on public.ck_revenue to authenticated;
grant select on public.ck_redirects to anon,authenticated;
grant insert,delete on public.ck_redirects to authenticated;
create policy manage_revenue on public.ck_revenue for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy read_redirects on public.ck_redirects for select using (true);
create policy manage_redirects on public.ck_redirects for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create function public.ck_submit(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; tag text:=p->>'source';
begin
result:=public.submit_stay(p-'source');
if tag ~ '^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$' then
insert into private.ck_attribution select b.id,lower(tag) from public.booking_requests b where b.reference=result->>'reference';
end if;
return result;
end $$;
create function public.ck_growth(days integer) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare d date:=(now() at time zone 'Africa/Nairobi')::date; since_day date;
begin
if private.is_admin() is not true or days is null or days not in (7,30,90) then raise exception 'Access denied'; end if;
since_day:=d-days+1;
return (
with first_touch as (
select distinct on(visitor) visitor,lower(coalesce(nullif(referrer,'Internal'),'direct')) src from public.analytics_events
where event='page_view' and created_at>=since_day::timestamp at time zone 'Africa/Nairobi' order by visitor,created_at,id
), activity as (
select src,count(*) visits,0 bookings,0 paid,0 monthly from first_touch group by src
union all
select coalesce(a.source,'unattributed'),0,count(*),0,0 from public.booking_requests b left join private.ck_attribution a on a.booking_id=b.id where b.created_at>=since_day::timestamp at time zone 'Africa/Nairobi' group by 1
union all
select coalesce(a.source,lower(nullif(trim(r.source),'')),'unattributed'),0,0,
case when r.starts>=since_day and r.kind in ('receipt','refund') then r.amount*(case when r.kind='refund' then -1 else 1 end) else 0 end,
case when (r.ends is null or d<r.ends) then case r.kind when 'annual' then r.amount/12 when 'monthly' then r.amount else 0 end else 0 end
from public.ck_revenue r left join public.booking_requests b on r.booking_ref=b.reference left join private.ck_attribution a on a.booking_id=b.id where r.starts<=d
), totals as (select src,sum(visits) visits,sum(bookings) bookings,sum(paid) paid,sum(monthly) mrr from activity group by src)
select jsonb_build_object('mrr',coalesce(sum(mrr),0),'arr',coalesce(sum(mrr)*12,0),'net',coalesce(sum(paid),0),'rows',coalesce(jsonb_agg(totals order by paid desc,visits desc),'[]'::jsonb)) from totals where visits<>0 or bookings<>0 or paid<>0 or mrr<>0);
end $$;
revoke all on function public.ck_submit(jsonb),public.ck_growth(integer) from public,anon,authenticated;
grant execute on function public.ck_submit(jsonb) to anon,authenticated;
grant execute on function public.ck_growth(integer) to authenticated;
