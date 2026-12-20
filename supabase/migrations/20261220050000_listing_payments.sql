create table public.ck_listing_payments (
 reference text primary key check(reference ~ '^CKL-[0-9a-f-]{36}$'),
 campsite_id uuid not null references public.campsites(id) on delete restrict,
 payer uuid not null,
 mode text not null check(mode in ('test','live')),
 amount_minor bigint not null check(amount_minor between 1 and 999999999999),
 checkout text not null,
 source text check(length(source)<=120),
 created_at timestamptz not null default now(),
 paid_at timestamptz,
 unique(campsite_id,mode)
);
alter table public.ck_listing_payments enable row level security;
revoke all on public.ck_listing_payments from public,anon,authenticated;
grant select,insert on public.ck_listing_payments to service_role;
create function public.ck_settle_listing(ref text,environment text,minor bigint,paid timestamptz)
returns boolean language plpgsql security definer set search_path='' as $$
declare item public.ck_listing_payments%rowtype;
begin
 select * into item from public.ck_listing_payments where reference=ref for update;
 if not found or item.mode is distinct from environment or item.amount_minor is distinct from minor or paid is null then return false;end if;
 if item.paid_at is not null then return true;end if;
 if item.mode='live' then
 insert into public.ck_revenue(entry_ref,kind,amount,starts,source)
 values ('paystack:'||ref,'receipt',item.amount_minor/100.0,(paid at time zone 'Africa/Nairobi')::date,item.source);
 end if;
 update public.ck_listing_payments set paid_at=paid where reference=ref;
 return true;
end $$;
revoke all on function public.ck_settle_listing(text,text,bigint,timestamptz) from public,anon,authenticated;
grant execute on function public.ck_settle_listing(text,text,bigint,timestamptz) to service_role;
