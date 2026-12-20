-- Use only in a disposable test database after applying migrations.
begin;
insert into auth.users(id,email,raw_user_meta_data) values ('3ccbcf12-49f9-4d6f-b0bb-6b9edabd5103','phase6-admin@example.invalid','{}'),('1aaccc12-49f9-4d6f-b0bb-6b9edabd5101','phase6-claim@example.invalid','{}');
update public.user_roles set role='admin' where user_id='3ccbcf12-49f9-4d6f-b0bb-6b9edabd5103';
insert into public.campsites(id,name,slug,status) values('9fccee00-2121-49ba-aa11-000000000001','Temporary phase six','temp-phase6','published');
set local role authenticated;
set local request.jwt.claim.sub='1aaccc12-49f9-4d6f-b0bb-6b9edabd5101';
insert into public.listing_claims(campsite_id,user_id,role_at_camp,phone,evidence) values('9fccee00-2121-49ba-aa11-000000000001',auth.uid(),'Manager','0700000000','Test sample only');
select public.export_my_data();
select public.track_event('{"event":"email_click","campsite_id":"9fccee00-2121-49ba-aa11-000000000001"}','test-phase-six-visitor');
set local request.jwt.claim.sub='3ccbcf12-49f9-4d6f-b0bb-6b9edabd5103';
select public.decide_claim((select id from public.listing_claims where campsite_id='9fccee00-2121-49ba-aa11-000000000001'),true);
insert into public.group_links(label,url,published) values('Example','https://t.me/Example',false),('Example B','https://discord.gg/Example',true);
do $$ begin if (public.admin_overview(current_date-1,current_date+1)->>'email_clicks')::int<1 then raise exception 'Missing click';end if;end $$;
set local request.jwt.claim.sub='';set local role anon;
select (select count(*) from public.group_links where label like 'Example%') visible_links,(select owner_id is not null from public.campsites where slug='temp-phase6') claim_ok;rollback;
