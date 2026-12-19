grant insert,update on public.constituencies, public.wards to authenticated;
create policy admin_locations on public.constituencies for insert to authenticated with check ((select private.is_admin()));
create policy admin_locations_edit on public.constituencies for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy admin_locations on public.wards for insert to authenticated with check ((select private.is_admin()));
create policy admin_locations_edit on public.wards for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
