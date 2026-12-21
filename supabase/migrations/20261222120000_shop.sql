-- Camping gear shop: products, delivery areas, orders and payments.
-- Prices are whole Kenya shillings. Customers never write to these tables
-- directly: orders only change through the functions below.
create table public.shop_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z][a-z0-9-]{1,60}$'),
  name text not null check (length(trim(name)) between 2 and 60),
  intro text check (length(intro) <= 400),
  sort int not null default 100,
  created_at timestamptz not null default now()
);
create table public.shop_products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (
    slug ~ '^[a-z][a-z0-9-]{1,80}$'
    and slug not in ('basket','checkout','order','delivery','returns','category')
  ),
  name text not null check (length(trim(name)) between 2 and 120),
  category_id uuid references public.shop_categories(id) on delete set null,
  summary text not null check (length(trim(summary)) between 5 and 200),
  body text check (length(body) <= 6000),
  care text check (length(care) <= 1000),
  -- Without a price the page says "Ask for the price" and cannot be bought.
  price int check (price between 1 and 5000000),
  was_price int check (was_price between 1 and 5000000),
  stock int not null default 0 check (stock between 0 and 100000),
  images jsonb not null default '[]' check (jsonb_typeof(images) = 'array' and jsonb_array_length(images) <= 8),
  specs jsonb not null default '[]' check (jsonb_typeof(specs) = 'array' and jsonb_array_length(specs) <= 20),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  featured boolean not null default false,
  sort int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (was_price is null or (price is not null and was_price > price))
);
create index on public.shop_products (status, sort);
create index on public.shop_products (category_id);
create table public.shop_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 80),
  fee int not null check (fee between 0 and 100000),
  time text check (length(time) <= 80),
  active boolean not null default true,
  sort int not null default 100,
  created_at timestamptz not null default now()
);
create table public.shop_orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  token uuid not null default gen_random_uuid(),
  request_id uuid not null unique,
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'new' check (status in ('new','packed','sent','delivered','cancelled','returned')),
  method text not null check (method in ('online','delivery')),
  payment text not null default 'unpaid' check (payment in ('unpaid','paid','part_refunded','refunded')),
  name text not null,
  phone text not null,
  email text,
  area_id uuid references public.shop_areas(id) on delete set null,
  area_name text not null,
  pickup boolean not null default false,
  address text,
  note text,
  subtotal int not null check (subtotal > 0),
  delivery_fee int not null check (delivery_fee >= 0),
  total int not null check (total = subtotal + delivery_fee),
  stock_held boolean not null default true,
  -- Unpaid online orders give their stock back after this time.
  held_until timestamptz,
  expired boolean not null default false,
  mode text check (mode in ('test','live')),
  pay_ref text unique check (pay_ref ~ '^CKS-[0-9a-f-]{36}$'),
  checkout text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.shop_orders (created_at desc);
create index on public.shop_orders (user_id);
create index on public.shop_orders (area_id);
create index on public.shop_orders (held_until) where payment = 'unpaid' and status = 'new' and method = 'online';
create table public.shop_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.shop_orders(id) on delete cascade,
  product_id uuid references public.shop_products(id) on delete set null,
  name text not null,
  price int not null check (price > 0),
  qty int not null check (qty between 1 and 20)
);
create index on public.shop_order_items (order_id);
create index on public.shop_order_items (product_id);
create table public.shop_order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.shop_orders(id) on delete cascade,
  status text not null,
  note text check (length(note) <= 500),
  -- Team notes are never shown to the customer.
  team_only boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.shop_order_events (order_id);
create table private.shop_refunds (
  refund_id text primary key,
  order_id uuid not null references public.shop_orders(id) on delete cascade,
  minor int not null check (minor > 0),
  created_at timestamptz not null default now()
);
create index on private.shop_refunds (order_id);

-- Who can see and change what ------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['shop_categories','shop_products','shop_areas','shop_orders','shop_order_items','shop_order_events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  foreach t in array array['shop_categories','shop_products','shop_areas'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy ins on public.%I for insert to authenticated with check ((select private.is_admin()))', t);
    execute format('create policy edit on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    execute format('create policy del on public.%I for delete to authenticated using ((select private.is_admin()))', t);
    execute format('create trigger zzz_audit after insert or update or delete on public.%I for each row execute function private.audit()', t);
  end loop;
  foreach t in array array['shop_orders','shop_order_items','shop_order_events'] loop
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;
alter table private.shop_refunds enable row level security;
revoke all on private.shop_refunds from public, anon, authenticated;
create policy read on public.shop_categories for select using (true);
create policy read on public.shop_products for select using (status = 'published' or (select private.is_admin()));
create policy read on public.shop_areas for select using (active or (select private.is_admin()));
create policy read on public.shop_orders for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy read on public.shop_order_items for select to authenticated
  using (exists (select 1 from public.shop_orders o where o.id = order_id));
create policy read on public.shop_order_events for select to authenticated
  using ((not team_only or (select private.is_admin())) and exists (select 1 from public.shop_orders o where o.id = order_id));
create trigger a_touch before update on public.shop_products for each row execute function private.touch();
create trigger a_touch before update on public.shop_orders for each row execute function private.touch();
create trigger zzz_audit after update on public.shop_orders for each row execute function private.audit();

-- Orders ---------------------------------------------------------------------------
create function private.shop_event(oid uuid, s text, n text, hidden boolean default false) returns void
language sql security definer set search_path = '' as $$
  insert into public.shop_order_events(order_id, status, note, team_only) values (oid, s, left(n, 500), hidden) $$;

-- Puts the items of one order back on the shelf, once.
create function private.shop_restock(oid uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.shop_orders set stock_held = false where id = oid and stock_held;
  if not found then return; end if;
  update public.shop_products p set stock = least(100000, p.stock + i.qty)
    from (select product_id, sum(qty)::int qty from public.shop_order_items where order_id = oid group by 1) i
    where p.id = i.product_id;
end $$;

create function private.shop_release() returns void language plpgsql security definer set search_path = '' as $$
declare o record; begin
  for o in select id from public.shop_orders
    where method = 'online' and payment = 'unpaid' and status = 'new' and held_until < now()
    order by id for update skip locked
  loop
    perform private.shop_restock(o.id);
    update public.shop_orders set status = 'cancelled', expired = true where id = o.id;
    perform private.shop_event(o.id, 'cancelled', 'No payment came in time, so the items went back on sale.');
  end loop;
end $$;

create function private.shop_mail(o public.shop_orders, title text, words text) returns void
language plpgsql security definer set search_path = '' as $$
declare path text := '/shop/order#' || o.reference || '/' || o.token; begin
  if o.email is not null then
    insert into public.email_outbox(to_email, subject, body, link) values (o.email, title, words, path);
  end if;
  if o.user_id is not null then
    insert into public.notifications(user_id, title, body, link) values (o.user_id, title, words, path);
  end if;
end $$;

create function private.shop_json(o public.shop_orders) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'reference', o.reference, 'token', o.token, 'status', o.status, 'method', o.method, 'payment', o.payment,
    'name', o.name, 'area', o.area_name, 'pickup', o.pickup, 'address', o.address,
    'subtotal', o.subtotal, 'delivery_fee', o.delivery_fee, 'total', o.total,
    'held_until', o.held_until, 'created_at', o.created_at, 'mode', o.mode,
    'can_cancel', o.status = 'new' and o.payment = 'unpaid',
    'items', (select jsonb_agg(jsonb_build_object('name', i.name, 'price', i.price, 'qty', i.qty, 'slug', p.slug, 'image', p.images->0->>'url') order by i.name)
      from public.shop_order_items i left join public.shop_products p on p.id = i.product_id and p.status = 'published' where i.order_id = o.id),
    'events', (select jsonb_agg(jsonb_build_object('status', e.status, 'note', e.note, 'at', e.created_at) order by e.id)
      from public.shop_order_events e where e.order_id = o.id and not e.team_only)) $$;

create function public.shop_place_order(p jsonb, request uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cfg jsonb;
  o public.shop_orders%rowtype;
  who text := trim(coalesce(p->>'name', ''));
  tel text := regexp_replace(coalesce(p->>'phone', ''), '[ ()-]', '', 'g');
  mail text := nullif(lower(trim(coalesce(p->>'email', ''))), '');
  place text := nullif(trim(coalesce(p->>'address', '')), '');
  how text := p->>'method';
  collect boolean := coalesce(p->>'area', '') = 'pickup';
  zone public.shop_areas%rowtype;
  line record;
  item public.shop_products%rowtype;
  sum_items bigint := 0;
  fee int := 0;
  free_over int;
begin
  if request is null or length(p::text) > 8000 or jsonb_typeof(p->'items') is distinct from 'array' then
    raise exception 'Please check your order.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('shop-order:' || request::text));
  select * into o from public.shop_orders where request_id = request;
  if found then return private.shop_json(o); end if;
  select value into cfg from public.site_settings where key = 'shop';
  if coalesce((cfg->>'open')::boolean, false) is not true then
    raise exception 'The shop is closed right now.';
  end if;
  if length(who) not between 2 and 80 then raise exception 'Enter your name.'; end if;
  if tel !~ '^([+]?254|0)[17][0-9]{8}$' then raise exception 'Enter a Kenyan phone number, like 0712 345 678.'; end if;
  tel := '+254' || right(tel, 9);
  if mail is not null and (length(mail) > 254 or mail !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+[.][a-z]{2,}$') then
    raise exception 'Check your email address.';
  end if;
  if how = 'online' then
    if mail is null then raise exception 'Enter your email. Paystack sends your receipt there.'; end if;
  elsif how = 'delivery' then
    if coalesce((cfg->>'pay_on_delivery')::boolean, false) is not true then raise exception 'Choose another way to pay.'; end if;
  else raise exception 'Choose how you want to pay.';
  end if;
  if collect then
    if coalesce(trim(cfg->>'pickup'), '') = '' then raise exception 'Choose where to deliver your order.'; end if;
    place := null;
  else
    select * into zone from public.shop_areas where active and id::text = p->>'area';
    if not found then raise exception 'Choose where to deliver your order.'; end if;
    if place is null or length(place) not between 5 and 300 then
      raise exception 'Tell us the street, building or stage to deliver to.';
    end if;
  end if;
  if jsonb_array_length(p->'items') not between 1 and 20 then raise exception 'Your basket is empty.'; end if;
  if not private.rate_ok('shop-phone:' || tel, 6, '1 hour') or not private.rate_ok('shop-orders', 300, '1 hour') then
    raise exception 'Too many orders at once. Please try again later.';
  end if;
  perform private.shop_release();

  insert into public.shop_orders(reference, request_id, user_id, method, name, phone, email, area_id, area_name, pickup, address, note,
    subtotal, delivery_fee, total, held_until)
  values ('CKS-' || upper(encode(extensions.gen_random_bytes(4), 'hex')), request, auth.uid(), how, who, tel, mail, zone.id,
    case when collect then 'Collect it yourself' else zone.name end, collect, place, nullif(left(trim(p->>'note'), 500), ''),
    1, 0, 1, case when how = 'online' then now() + interval '2 hours' end)
  returning * into o;
  -- Always locked in the same order, so two shoppers cannot block each other.
  for line in
    select x->>'id' id, sum(case when x->>'qty' ~ '^[0-9]{1,2}$' then (x->>'qty')::int else 0 end)::int qty,
      bool_or(coalesce(x->>'qty', '') !~ '^[1-9][0-9]?$') bad
    from jsonb_array_elements(p->'items') x group by 1 order by 1
  loop
    select * into item from public.shop_products where id::text = line.id and status = 'published' for update;
    if not found or item.price is null then raise exception 'Something in your basket is no longer for sale. Please check it.'; end if;
    if line.bad or line.qty not between 1 and 20 then raise exception 'You can buy up to 20 of each item.'; end if;
    if item.stock < line.qty then
      raise exception '%', case when item.stock = 0 then item.name || ' is sold out.' else 'Only ' || item.stock || ' left of ' || item.name || '.' end;
    end if;
    update public.shop_products set stock = stock - line.qty where id = item.id;
    insert into public.shop_order_items(order_id, product_id, name, price, qty) values (o.id, item.id, item.name, item.price, line.qty);
    sum_items := sum_items + item.price::bigint * line.qty;
  end loop;
  if sum_items > 5000000 then raise exception 'This order is too large to place online. Please contact us.'; end if;
  free_over := case when cfg->>'free_over' ~ '^[1-9][0-9]{0,6}$' then (cfg->>'free_over')::int end;
  fee := case when collect or sum_items >= free_over then 0 else zone.fee end;
  if p->>'total' is distinct from (sum_items + fee)::text then
    raise exception 'A price has changed. Please check your basket again.';
  end if;
  update public.shop_orders set subtotal = sum_items, delivery_fee = fee, total = sum_items + fee where id = o.id returning * into o;
  perform private.shop_event(o.id, 'new', case when how = 'online' then 'Order placed. Waiting for payment.' else 'Order placed.' end);
  if how = 'delivery' then
    perform private.shop_mail(o, 'We got your order ' || o.reference,
      'Thank you, ' || who || '. Your order comes to KSh ' || to_char(o.total, 'FM9,999,999') || '. You pay when you get it. Keep this link to follow it.');
    perform private.notify_staff('New shop order ' || o.reference, who || ' · KSh ' || to_char(o.total, 'FM9,999,999') || ' · pay on delivery', '/account?shop=1');
  end if;
  return private.shop_json(o);
end $$;

create function public.shop_track(ref text, receipt uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.shop_orders%rowtype; begin
  perform private.shop_release();
  select * into o from public.shop_orders where reference = upper(ref) and token = receipt;
  if not found then return null; end if;
  return private.shop_json(o);
end $$;

-- For people who lost their link: the order number and the phone number together.
create function public.shop_find(ref text, tel text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.shop_orders%rowtype; digits text := right(regexp_replace(coalesce(tel, ''), '[^0-9]', '', 'g'), 9); begin
  if upper(coalesce(ref, '')) !~ '^CKS-[0-9A-F]{8}$' or length(digits) <> 9 then return null; end if;
  if not private.rate_ok('shop-find:' || upper(ref), 10, '1 hour') or not private.rate_ok('shop-find', 600, '1 hour') then
    raise exception 'Too many tries. Please wait an hour.';
  end if;
  select * into o from public.shop_orders where reference = upper(ref) and right(phone, 9) = digits;
  if not found then return null; end if;
  return private.shop_json(o);
end $$;

create function public.shop_cancel(ref text, receipt uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.shop_orders%rowtype; begin
  select * into o from public.shop_orders where reference = upper(ref) and token = receipt for update;
  if not found then return null; end if;
  if o.status <> 'new' or o.payment <> 'unpaid' then raise exception 'It is too late to cancel this order here. Please contact us.'; end if;
  perform private.shop_restock(o.id);
  update public.shop_orders set status = 'cancelled' where id = o.id returning * into o;
  perform private.shop_event(o.id, 'cancelled', 'You cancelled this order.');
  if o.method = 'delivery' then
    perform private.notify_staff('Shop order ' || o.reference || ' cancelled', o.name || ' cancelled the order.', '/account?shop=1');
  end if;
  return private.shop_json(o);
end $$;

-- The team ---------------------------------------------------------------------------
create function public.shop_set_order(oid uuid, next text, words text default null, hidden boolean default false, restock boolean default false)
returns boolean language plpgsql security definer set search_path = '' as $$
declare o public.shop_orders%rowtype; allowed boolean; begin
  if not private.is_admin() then raise exception 'Only the team can do this.'; end if;
  select * into o from public.shop_orders where id = oid for update;
  if not found then raise exception 'We could not find that order.'; end if;
  words := nullif(trim(coalesce(words, '')), '');
  if next = 'note' then
    if words is null then raise exception 'Write a note first.'; end if;
    perform private.shop_event(oid, 'note', words, hidden);
    if not hidden then perform private.shop_mail(o, 'News about your order ' || o.reference, words); end if;
    return true;
  elsif next = 'paid' then
    if o.method <> 'delivery' or o.payment <> 'unpaid' or o.status not in ('new','packed','sent','delivered') then
      raise exception 'Only pay-on-delivery orders can be marked as paid.'; end if;
    update public.shop_orders set payment = 'paid', paid_at = now() where id = oid;
    perform private.shop_event(oid, 'paid', coalesce(words, 'Payment received.'));
    return true;
  elsif next = 'refunded' then
    if o.method <> 'delivery' or o.payment <> 'paid' then raise exception 'Refund online payments in Paystack. They show here by themselves.'; end if;
    update public.shop_orders set payment = 'refunded' where id = oid;
    perform private.shop_event(oid, 'refunded', coalesce(words, 'Money returned.'));
    perform private.shop_mail(o, 'Your money for order ' || o.reference || ' was returned', coalesce(words, 'We returned your money.'));
    return true;
  end if;
  allowed := case next
    when 'packed' then o.status = 'new'
    when 'sent' then o.status in ('new','packed')
    when 'delivered' then o.status in ('new','packed','sent')
    when 'cancelled' then o.status in ('new','packed','sent')
    when 'returned' then o.status = 'delivered'
    else false end;
  if not coalesce(allowed, false) then raise exception 'This order cannot be changed that way.'; end if;
  if o.method = 'online' and o.payment = 'unpaid' and next in ('packed','sent','delivered') then
    raise exception 'This order is not paid yet.'; end if;
  if next = 'cancelled' or (next = 'returned' and restock) then perform private.shop_restock(oid); end if;
  update public.shop_orders set status = next where id = oid;
  perform private.shop_event(oid, next, words);
  perform private.shop_mail(o, case next
      when 'packed' then 'Your order ' || o.reference || ' is packed'
      when 'sent' then case when o.pickup then 'Your order ' || o.reference || ' is ready to collect' else 'Your order ' || o.reference || ' is on the way' end
      when 'delivered' then 'Your order ' || o.reference || ' has arrived'
      when 'cancelled' then 'Your order ' || o.reference || ' was cancelled'
      else 'We got your return for order ' || o.reference end,
    coalesce(words, 'Open the link to see your order.'));
  return true;
end $$;

-- Paystack: only the server can call these --------------------------------------------
create function public.shop_settle(ref text, environment text, minor int, paid timestamptz) returns boolean
language plpgsql security definer set search_path = '' as $$
declare o public.shop_orders%rowtype; short boolean := false; line record; begin
  select * into o from public.shop_orders where pay_ref = ref and mode = environment for update;
  if not found or minor <> o.total * 100 or paid is null then return false; end if;
  if o.payment <> 'unpaid' then return true; end if;
  if o.status = 'cancelled' and o.expired then
    -- The money came after the items went back on sale, so take them again.
    for line in select product_id, sum(qty)::int qty from public.shop_order_items where order_id = o.id group by 1 order by 1 loop
      update public.shop_products set stock = stock - line.qty where id = line.product_id and stock >= line.qty;
      if not found then short := true; update public.shop_products set stock = 0 where id = line.product_id; end if;
    end loop;
    update public.shop_orders set status = 'new', expired = false, stock_held = not short where id = o.id;
  end if;
  update public.shop_orders set payment = 'paid', paid_at = paid, held_until = null where id = o.id returning * into o;
  perform private.shop_event(o.id, 'paid', 'Payment received. Thank you.');
  if short then perform private.shop_event(o.id, 'note', 'The payment came late and some items had sold out. Check the stock before you pack.', true); end if;
  if o.status = 'cancelled' then
    perform private.shop_event(o.id, 'note', 'This order was cancelled before the payment came. Refund it in Paystack.', true);
    perform private.notify_staff('Refund needed: ' || o.reference, o.name || ' paid for a cancelled order.', '/account?shop=1');
  else
    perform private.shop_mail(o, 'We got your payment for order ' || o.reference,
      'Thank you, ' || o.name || '. We got KSh ' || to_char(o.total, 'FM9,999,999') || ' and will pack your order. Keep this link to follow it.');
    perform private.notify_staff('New paid shop order ' || o.reference, o.name || ' · KSh ' || to_char(o.total, 'FM9,999,999'), '/account?shop=1');
  end if;
  return true;
end $$;
create function public.shop_refund(ref text, refund_id text, environment text, minor int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare o public.shop_orders%rowtype; back bigint; begin
  select * into o from public.shop_orders where pay_ref = ref and mode = environment for update;
  if not found or o.payment = 'unpaid' or minor < 1 then return false; end if;
  insert into private.shop_refunds(refund_id, order_id, minor) values (shop_refund.refund_id, o.id, shop_refund.minor) on conflict do nothing;
  if not found then return true; end if;
  select sum(r.minor) into back from private.shop_refunds r where r.order_id = o.id;
  update public.shop_orders set payment = case when back >= o.total::bigint * 100 then 'refunded' else 'part_refunded' end where id = o.id returning * into o;
  perform private.shop_event(o.id, 'refunded', 'KSh ' || to_char(shop_refund.minor / 100.0, 'FM9,999,990.00') || ' was refunded.');
  perform private.shop_mail(o, 'Refund for order ' || o.reference, 'We refunded KSh ' || to_char(shop_refund.minor / 100.0, 'FM9,999,990.00') || '. Your bank or M-PESA may take a few days to show it.');
  return true;
end $$;

revoke all on function private.shop_event(uuid,text,text,boolean), private.shop_restock(uuid), private.shop_release(),
  private.shop_mail(public.shop_orders,text,text), private.shop_json(public.shop_orders) from public, anon, authenticated;
revoke all on function public.shop_place_order(jsonb,uuid), public.shop_track(text,uuid), public.shop_find(text,text), public.shop_cancel(text,uuid),
  public.shop_set_order(uuid,text,text,boolean,boolean), public.shop_settle(text,text,int,timestamptz), public.shop_refund(text,text,text,int)
  from public, anon, authenticated;
grant execute on function public.shop_place_order(jsonb,uuid), public.shop_track(text,uuid), public.shop_find(text,text), public.shop_cancel(text,uuid) to anon, authenticated;
grant execute on function public.shop_set_order(uuid,text,text,boolean,boolean) to authenticated;
grant execute on function public.shop_settle(text,text,int,timestamptz), public.shop_refund(text,text,text,int) to service_role;

-- The shop starts closed, with the four items already shown on the site and no prices.
insert into public.site_settings(key, label, value) values ('shop', 'Shop',
  '{"open":false,"pay_on_delivery":false,"pickup":"","free_over":null,"returns_days":null,"phone":""}') on conflict (key) do nothing;
insert into public.shop_categories(slug, name, intro, sort) values
  ('tents', 'Tents', 'Tents for one night away or a long trip.', 10),
  ('bags', 'Bags', 'Bags to carry your gear and keep it dry.', 20),
  ('camp-kitchen', 'Camp kitchen', 'What you need to cook and make tea outdoors.', 30),
  ('sleeping', 'Sleeping', 'Sleeping bags, mats and pillows.', 40),
  ('lights', 'Lights', 'Torches and lamps for after dark.', 50);
insert into public.shop_products(slug, name, category_id, summary, care, images, status, sort)
select v.slug, v.name, c.id, v.summary, v.care, jsonb_build_array(jsonb_build_object('url', v.image, 'alt', v.name)), 'published', v.sort
from (values
  ('two-person-tent', 'Two-person tent', 'tents', 'A small tent for two people on a weekend trip.', 'Air out the tent and dry the rain cover before you pack it away. Brush grit from the zips.', '/kit-0.webp', 10),
  ('hiking-backpack', 'Hiking backpack', 'bags', 'A hiking bag with room for water, warm clothes and a weekend kit.', 'Empty the pockets and loosen the straps. Wipe off mud with a damp cloth and dry it in the shade.', '/kit-1.webp', 20),
  ('dry-bag', 'Dry bag', 'bags', 'A bag that rolls shut and keeps your spare clothes dry.', 'Rinse off sand and grit. Leave the bag open until the inside is dry.', '/kit-2.webp', 30),
  ('camp-kettle', 'Camp kettle', 'camp-kitchen', 'A kettle to boil water and make tea outdoors.', 'Let the kettle cool, then wash and dry it. Leave the lid a little open when you store it.', '/kit-3.webp', 40)
) v(slug, name, cat, summary, care, image, sort) join public.shop_categories c on c.slug = v.cat;
