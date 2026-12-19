-- Loads the JSON files in supabase/seed. Safe to run more than once: existing rows are left alone.
create or replace function private.load_seed(ref jsonb, content jsonb, camps jsonb) returns text language plpgsql security definer set search_path='' as $$
declare c jsonb; cid uuid; n int := 0; begin
  insert into public.counties(id,name,slug,region,lat,lng) select id,name,slug,region,lat,lng from jsonb_populate_recordset(null::public.counties, ref->'counties') on conflict do nothing;
  insert into public.destinations(name,slug,kind,county_id,lat,lng,radius_km,is_popular,weekend_friendly,intro,getting_there,best_time,entry_info,sort) select name,slug,kind,county_id,lat,lng,radius_km,is_popular,weekend_friendly,intro,getting_there,best_time,entry_info,sort from jsonb_populate_recordset(null::public.destinations, ref->'destinations') r where not exists(select 1 from public.destinations d where d.slug=r.slug);
  insert into public.camping_categories(name,short_name,slug,icon,color,on_home,intro,tips,sort) select name,short_name,slug,icon,color,on_home,intro,tips,sort from jsonb_populate_recordset(null::public.camping_categories, ref->'categories') r where not exists(select 1 from public.camping_categories d where d.slug=r.slug);
  insert into public.amenities(name,slug,icon,group_name,sort) select name,slug,icon,group_name,sort from jsonb_populate_recordset(null::public.amenities, ref->'amenities') r where not exists(select 1 from public.amenities d where d.slug=r.slug);
  insert into public.activities(name,slug,icon,group_name,sort) select name,slug,icon,group_name,sort from jsonb_populate_recordset(null::public.activities, ref->'activities') r where not exists(select 1 from public.activities d where d.slug=r.slug);
  insert into public.article_categories(name,slug,sort) select name,slug,sort from jsonb_populate_recordset(null::public.article_categories, content->'article_categories') r where not exists(select 1 from public.article_categories d where d.slug=r.slug);
  insert into public.articles(title,slug,excerpt,body,listing_filter,seo_title,seo_description,category_id,status,published_at) select a->>'title',a->>'slug',a->>'excerpt',a->>'body',a->'listing_filter',a->>'seo_title',a->>'seo_description',(select id from public.article_categories where name=a->>'category'),'published',now() from jsonb_array_elements(content->'articles') a where not exists(select 1 from public.articles d where d.slug=a->>'slug');
  insert into public.pages(title,slug,body,seo_description,needs_legal_review) select title,slug,body,seo_description,needs_legal_review from jsonb_populate_recordset(null::public.pages, content->'pages') r where not exists(select 1 from public.pages d where d.slug=r.slug);
  if not exists(select 1 from public.faqs) then insert into public.faqs(topic,question,answer,sort) select topic,question,answer,sort from jsonb_populate_recordset(null::public.faqs, content->'faqs'); end if;
  if not exists(select 1 from public.nav_items) then insert into public.nav_items(placement,label,href,sort) select placement,label,href,sort from jsonb_populate_recordset(null::public.nav_items, content->'nav_items'); end if;
  insert into public.site_settings(key,label,value) select key,label,value from jsonb_populate_recordset(null::public.site_settings, content->'site_settings') on conflict do nothing;
  for c in select * from jsonb_array_elements(camps) loop
    continue when exists(select 1 from public.campsites where google_place_id = c->>'google_place_id');
    insert into public.campsites(name,slug,status,source,county_id,town,address,lat,lng,phone,website,summary,description,google_rating,google_reviews,google_url,google_place_id,pets_allowed,family_friendly,accessible,published_at)
    select name,'',status,'import',county_id,town,address,lat,lng,phone,website,summary,description,google_rating,google_reviews,google_url,google_place_id,pets_allowed,family_friendly,accessible,case when status='published' then now() end from jsonb_populate_record(null::public.campsites,c) returning id into cid;
    insert into public.campsite_categories select cid,id from public.camping_categories where slug in (select jsonb_array_elements_text(c->'categories'));
    insert into public.campsite_amenities select cid,id from public.amenities where slug in (select jsonb_array_elements_text(c->'amenities'));
    insert into public.campsite_activities select cid,id from public.activities where slug in (select jsonb_array_elements_text(c->'activities'));
    n := n+1;
  end loop; return n || ' campsites added'; end $$;
revoke execute on function private.load_seed(jsonb,jsonb,jsonb) from public, anon, authenticated;
