-- Enforce allocation at the database boundary, including direct owner updates.
create index if not exists accepted_stays on public.booking_requests(campsite_id,check_in,check_out) where status='accepted';
create function private.check_stay() returns trigger language plpgsql security definer set search_path='' as $$
declare camp public.campsites; room public.accommodation_types; local_day date:=(now() at time zone 'Africa/Nairobi')::date;
begin
 if tg_op='UPDATE' then
   if new.status=old.status then return new; end if;
   if new.status='completed' and new.check_out>local_day then raise exception 'Complete a stay only after checkout'; end if;
   if new.status='cancelled' and old.status='accepted' and old.check_out<=local_day then raise exception 'This stay has already ended'; end if;
   if new.status<>'accepted' then return new; end if;
   if old.status<>'requested' then raise exception 'Only pending requests can be accepted'; end if;
 end if;
 if new.check_in<local_day or new.check_out<=new.check_in or new.check_out-new.check_in>60 then raise exception 'Choose a future stay of 1 to 60 nights, starting today or later'; end if;
 select * into camp from public.campsites where id=new.campsite_id for update;
 if camp.status is distinct from 'published' then raise exception 'Camp is unavailable'; end if;
 if new.user_id=camp.owner_id then raise exception 'Owners cannot book their own campsite'; end if;
 if new.adults+new.children>camp.max_guests then raise exception 'Guest count exceeds camp capacity'; end if;
 if new.accommodation_type_id is not null then
   select * into room from public.accommodation_types where id=new.accommodation_type_id and campsite_id=camp.id;
   if not found then raise exception 'Choose an accommodation at this camp'; end if;
   if new.adults+new.children>room.capacity then raise exception 'Guest count exceeds capacity for this accommodation'; end if;
 elsif exists(select from public.accommodation_types where campsite_id=camp.id) then raise exception 'Choose an accommodation type'; end if;
 if exists(select from public.availability where campsite_id=camp.id and status='blocked' and day>=new.check_in and day<new.check_out) then raise exception 'The camp has blocked at least one of these nights'; end if;
 if exists(
   select 1 from generate_series(0,new.check_out-new.check_in-1) d
   join public.booking_requests b on b.campsite_id=camp.id and b.status='accepted' and b.id<>new.id
     and b.check_in<=new.check_in+d and b.check_out>new.check_in+d
   group by d having
   bool_or(new.accommodation_type_id is null or b.accommodation_type_id is null)
   or count(*) filter(where b.accommodation_type_id=new.accommodation_type_id)>=coalesce(room.units,1)
   or sum(b.adults+b.children)+new.adults+new.children>camp.max_guests
 ) then raise exception 'There is no remaining capacity for these dates'; end if;
 return new;
end $$;
revoke all on function private.check_stay() from public, anon, authenticated;
create trigger d_check_stay before insert or update on public.booking_requests for each row execute function private.check_stay();

create function private.check_calendar() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='blocked' then
 perform 1 from public.campsites where id=new.campsite_id for update;
 if exists(select from public.booking_requests where campsite_id=new.campsite_id and status='accepted' and check_in<=new.day and check_out>new.day) then raise exception 'An accepted stay overlaps these nights. Resolve that booking first.'; end if;
 end if; return new;
end $$;
revoke all on function private.check_calendar() from public,anon,authenticated;
create trigger d_calendar before insert or update on public.availability for each row execute function private.check_calendar();

-- Receipt keys stay out of public booking rows. Only the submitting client gets a key.
create table private.booking_receipts(booking_id uuid primary key references public.booking_requests(id) on delete cascade, receipt uuid not null unique default gen_random_uuid(), guest boolean not null);
alter table private.booking_receipts enable row level security;
revoke all on private.booking_receipts from public,anon,authenticated;
create function public.submit_stay(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare ref text; token uuid;
begin
 if nullif(p->>'accommodation_type_id','') is not null and not exists(select from public.accommodation_types where id=(p->>'accommodation_type_id')::uuid and campsite_id=(p->>'campsite_id')::uuid) then raise exception 'Invalid accommodation';end if;
 ref:=public.request_booking(p);
 insert into private.booking_receipts(booking_id,guest) select id,auth.uid() is null from public.booking_requests where reference=ref returning receipt into token;
 return jsonb_build_object('reference',ref,'receipt',token);
end $$;
create function public.stay_status(ref text, token uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('reference',b.reference,'camp',c.name,'status',b.status,'check_in',b.check_in,'check_out',b.check_out,'guest',r.guest,'note',b.owner_note)
 from private.booking_receipts r join public.booking_requests b on b.id=r.booking_id join public.campsites c on c.id=b.campsite_id where r.receipt=token and b.reference=upper(trim(ref))
$$;
create function public.cancel_guest_stay(ref text,token uuid) returns void language plpgsql security definer set search_path='' as $$
declare cid uuid;
begin
 update public.booking_requests b set status='cancelled' from private.booking_receipts r where r.booking_id=b.id and r.guest and b.user_id is null and b.reference=upper(trim(ref)) and r.receipt=token and b.status in ('requested','accepted') returning b.campsite_id into cid;
 if not found then raise exception 'Cannot cancel this request';end if;
 perform private.notify((select owner_id from public.campsites where id=cid),'Guest cancelled a stay',ref,'/account');
end $$;
revoke all on function public.submit_stay(jsonb),public.stay_status(text,uuid),public.cancel_guest_stay(text,uuid) from public;
grant execute on function public.submit_stay(jsonb),public.stay_status(text,uuid),public.cancel_guest_stay(text,uuid) to anon,authenticated;

create function private.check_verification() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' and new.document_path is not null and (split_part(new.document_path,'/',1)<>new.user_id::text or not exists(select from storage.objects where bucket_id='documents' and name=new.document_path)) then raise exception 'Upload a private document under your own account';end if;
 if new.status='approved' and not exists(select from public.campsites where id=new.campsite_id and owner_id=new.user_id for update) then raise exception 'This listing has changed owners';end if;
 return new;
end $$;
revoke all on function private.check_verification() from public,anon,authenticated;
create trigger d_verify before insert or update on public.verification_requests for each row execute function private.check_verification();
create function private.clear_verified() returns trigger language plpgsql set search_path='' as $$
begin if new.owner_id is distinct from old.owner_id then new.verified:=false;new.verified_at:=null;end if;return new;end $$;
create trigger d_transfer before update of owner_id on public.campsites for each row execute function private.clear_verified();
