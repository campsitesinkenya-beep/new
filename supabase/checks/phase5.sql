-- Use in a test project with the owner role. All data is rolled back.
begin;
do $$ declare cid uuid; rid uuid; p jsonb; a jsonb; b jsonb; g jsonb; begin
insert into public.campsites(name,slug,status) values('Test phase five','phase-five-check','published') returning id into cid;
insert into public.accommodation_types(campsite_id,name,capacity,units) values(cid,'Test tent',3,1) returning id into rid;
p:=jsonb_build_object('campsite_id',cid,'accommodation_type_id',rid,'check_in',current_date+20,'check_out',current_date+22,'contact_name','Test Client','contact_phone','0700000000','adults',2);
a:=public.submit_stay(p); b:=public.submit_stay(p);
update public.booking_requests set status='accepted' where reference=a->>'reference';
if public.stay_status(a->>'reference',(a->>'receipt')::uuid)->>'status' is distinct from 'accepted' then raise exception 'Tracking failed';end if;
if public.stay_status(a->>'reference',gen_random_uuid()) is not null then raise exception 'Wrong key accepted';end if;
begin update public.booking_requests set status='accepted' where reference=b->>'reference'; raise exception 'Overlap allowed';exception when others then if sqlerrm not like 'There is no remaining%' then raise;end if;end;
begin insert into public.availability values(cid,current_date+20,'blocked');raise exception 'Block allowed';exception when others then if sqlerrm not like 'An accepted stay%' then raise;end if;end;
g:=public.submit_stay(p||jsonb_build_object('check_in',current_date+22,'check_out',current_date+23));
perform public.cancel_guest_stay(a->>'reference',(a->>'receipt')::uuid);
update public.booking_requests set status='accepted' where reference=b->>'reference';
if public.stay_status(b->>'reference',(b->>'receipt')::uuid)->>'status' is distinct from 'accepted' then raise exception 'Rebooking failed';end if;
end $$; select 'passed' booking_checks;
rollback;
begin;
insert into auth.users(id,email,raw_user_meta_data)
select (i||'1eaad34-49f9-4d6f-b0bb-6b9edabd510'||i)::uuid, 'phase5-'||i||'@example.invalid','{}' from generate_series(1,3) i;
update public.user_roles set role='admin' where user_id='31eaad34-49f9-4d6f-b0bb-6b9edabd5103';
insert into public.campsites(id,name,slug,status,owner_id) values('9fccee00-2121-49ba-aa11-000000000001','Temporary phase five','temp-phase5','published','11eaad34-49f9-4d6f-b0bb-6b9edabd5101');
set local role authenticated;
set local request.jwt.claim.sub='11eaad34-49f9-4d6f-b0bb-6b9edabd5101';
select public.become_owner();
insert into public.campsite_owners(user_id,business_name) values(auth.uid(),'Temporary camp');
insert into public.verification_requests(campsite_id,user_id,business_name,details) values('9fccee00-2121-49ba-aa11-000000000001',auth.uid(),'Temporary camp','This record will roll back.');
set local request.jwt.claim.sub='31eaad34-49f9-4d6f-b0bb-6b9edabd5103';
select public.decide_verification((select id from public.verification_requests where campsite_id='9fccee00-2121-49ba-aa11-000000000001'),true);
set local request.jwt.claim.sub='21eaad34-49f9-4d6f-b0bb-6b9edabd5102';
select public.submit_stay(jsonb_build_object('campsite_id','9fccee00-2121-49ba-aa11-000000000001','check_in',current_date+15,'check_out',current_date+17,'adults',2,'contact_name','Guest check','contact_phone','0700000000'));
set local request.jwt.claim.sub='11eaad34-49f9-4d6f-b0bb-6b9edabd5101';
update public.booking_requests set status='accepted',owner_note='Confirmed in rollback test' where campsite_id='9fccee00-2121-49ba-aa11-000000000001';
set local request.jwt.claim.sub='21eaad34-49f9-4d6f-b0bb-6b9edabd5102';
select public.cancel_booking((select id from public.booking_requests where campsite_id='9fccee00-2121-49ba-aa11-000000000001' and status='accepted'));
select b.status,c.verified,(select count(*) from public.notifications where user_id=auth.uid()) alerts from public.booking_requests b join public.campsites c on c.id=b.campsite_id where c.id='9fccee00-2121-49ba-aa11-000000000001';rollback;
