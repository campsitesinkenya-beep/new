create index if not exists ck_rev_booking on public.ck_revenue(booking_ref);
create index if not exists ck_rev_date on public.ck_revenue(starts);
create index if not exists ck_member_plan on public.ck_memberships(plan);
create index if not exists ck_images_user on public.campsite_images(uploaded_by);
create index if not exists ck_roles_granted on public.user_roles(granted_by);
create index if not exists ck_paid_host on public.ck_listing_payments(payer) where paid_at is not null;
create index if not exists ck_event_visit on public.analytics_events(visitor,created_at) where event='page_view';
alter table public.ck_listing_payments add column reversed_at timestamptz;
create table private.ck_refunds(
 event_id text primary key, reference text not null references public.ck_listing_payments(reference), minor bigint not null check(minor>0)
);
alter table private.ck_refunds enable row level security;
revoke all on private.ck_refunds from public,anon,authenticated;
create index ck_refund_ref on private.ck_refunds(reference);
create function public.ck_refund_listing(ref text,environment text,refund_id text,minor bigint)
returns boolean language plpgsql security definer set search_path='' as $$
declare item public.ck_listing_payments%rowtype;total bigint;
begin
 select * into item from public.ck_listing_payments where reference=ref for update;
 if not found or item.mode is distinct from environment or minor<1 or refund_id is null then return false;end if;
 insert into private.ck_refunds values(environment||':'||refund_id,ref,minor) on conflict do nothing;
 if not found then return exists(select from private.ck_refunds f where f.event_id=environment||':'||refund_id and f.reference=ref and f.minor=ck_refund_listing.minor);end if;
 select sum(f.minor) into total from private.ck_refunds f where f.reference=ref;
 if total>item.amount_minor then raise exception 'Invalid refund total';end if;
 if environment='live' and item.paid_at is not null then
 insert into public.ck_revenue(entry_ref,kind,amount,starts,source) values('ps-refund:'||refund_id,'refund',minor/100.0,(now() at time zone 'Africa/Nairobi')::date,item.source);
 delete from public.ck_memberships where campsite_id=item.campsite_id and plan='lifetime';
 end if;
 update public.ck_listing_payments set reversed_at=coalesce(reversed_at,now()) where reference=ref;
 return true;
end $$;
revoke all on function public.ck_refund_listing(text,text,text,bigint) from public,anon,authenticated;
grant execute on function public.ck_refund_listing(text,text,text,bigint) to service_role;
create or replace function public.ck_settle_listing(ref text,environment text,minor bigint,paid timestamptz)
returns boolean language plpgsql security definer set search_path='' as $$
declare item public.ck_listing_payments%rowtype;
begin
 select * into item from public.ck_listing_payments where reference=ref for update;
 if not found or item.reversed_at is not null or item.mode is distinct from environment or item.amount_minor is distinct from minor or paid is null then return false;end if;
 if item.paid_at is not null then return true;end if;
 if item.mode='live' then
 insert into public.ck_revenue(entry_ref,kind,amount,starts,source)
 values ('paystack:'||ref,'receipt',item.amount_minor/100.0,(paid at time zone 'Africa/Nairobi')::date,item.source);
 end if;
 update public.ck_listing_payments set paid_at=paid where reference=ref;
 return true;
end $$;
create table private.ck_submissions(
 token uuid primary key,account uuid,created_at timestamptz default now(),receipt jsonb not null);
alter table private.ck_submissions enable row level security;
revoke all on private.ck_submissions from public,anon,authenticated;
create index ck_submissions_created on private.ck_submissions(created_at);
create function public.ck_request_once(p jsonb,request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if request_id is null then raise exception 'Missing request ID';end if;
 perform pg_advisory_xact_lock(hashtext(request_id::text));
 delete from private.ck_submissions where created_at<now()-interval '1 day';
 select receipt into result from private.ck_submissions where token=request_id and account is not distinct from auth.uid();
 if found then return result;end if;
 result:=public.ck_submit(p);
 insert into private.ck_submissions(token,account,receipt) values(request_id,auth.uid(),result);
 return result;
end $$;
revoke all on function public.ck_request_once(jsonb,uuid) from public;
grant execute on function public.ck_request_once(jsonb,uuid) to anon,authenticated;
