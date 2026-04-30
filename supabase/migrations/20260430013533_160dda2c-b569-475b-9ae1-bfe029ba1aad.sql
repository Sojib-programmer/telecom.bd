
-- ============================================================
-- ENUMS
-- ============================================================
create type public.app_role as enum ('admin', 'supplier', 'buyer');
create type public.urgency_level as enum ('normal', 'urgent', 'emergency');
create type public.quality_tier as enum ('oem', 'high_copy', 'copy');
create type public.request_status as enum ('open', 'quoted', 'accepted', 'closed', 'cancelled');
create type public.quote_status as enum ('pending', 'accepted', 'rejected', 'withdrawn');
create type public.order_status as enum ('accepted', 'paid', 'processing', 'dispatched', 'delivered', 'cancelled');
create type public.supplier_approval_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type public.message_channel as enum ('telegram', 'whatsapp', 'in_app');

-- ============================================================
-- PROFILES
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone text,
  shop_name text,
  district text,
  is_vip boolean not null default false,
  telegram_chat_id bigint,
  whatsapp_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- ============================================================
-- USER ROLES (separate table — never store role on profile)
-- ============================================================
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
alter table public.user_roles enable row level security;

-- Security-definer function to check roles without recursion
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP + DEFAULT BUYER ROLE
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'phone'
  );
  -- Default: every new signup is a buyer. Supplier/admin roles granted explicitly.
  insert into public.user_roles (user_id, role) values (new.id, 'buyer');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ============================================================
-- SUPPLIERS
-- ============================================================
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text not null,
  contact_phone text not null,
  whatsapp_number text,
  telegram_chat_id bigint,
  district text not null,
  address text,
  categories_supplied text[] not null default '{}',
  nid_url text,
  trade_license_url text,
  approval_status public.supplier_approval_status not null default 'pending',
  is_verified boolean not null default false,
  reliability_score numeric(4,2) not null default 0,
  avg_response_time_minutes integer not null default 0,
  total_orders integer not null default 0,
  completed_orders integer not null default 0,
  on_time_orders integer not null default 0,
  availability_active boolean not null default true,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.suppliers enable row level security;
create trigger suppliers_updated_at before update on public.suppliers
  for each row execute function public.set_updated_at();
create index idx_suppliers_status on public.suppliers(approval_status);
create index idx_suppliers_district on public.suppliers(district);

-- ============================================================
-- CATALOG
-- ============================================================
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.categories enable row level security;

create table public.device_models (
  id uuid primary key default gen_random_uuid(),
  brand text not null,
  model_name text not null,
  release_year integer,
  created_at timestamptz not null default now(),
  unique (brand, model_name)
);
alter table public.device_models enable row level security;
create index idx_device_models_brand on public.device_models(brand);

create table public.parts (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null,
  description text,
  quality_tier public.quality_tier not null default 'oem',
  price_min numeric(10,2),
  price_max numeric(10,2),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.parts enable row level security;
create trigger parts_updated_at before update on public.parts
  for each row execute function public.set_updated_at();
create index idx_parts_category on public.parts(category_id);

create table public.part_compatibility (
  id uuid primary key default gen_random_uuid(),
  part_id uuid not null references public.parts(id) on delete cascade,
  device_model_id uuid not null references public.device_models(id) on delete cascade,
  unique (part_id, device_model_id)
);
alter table public.part_compatibility enable row level security;

-- ============================================================
-- REQUESTS
-- ============================================================
create table public.requests (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users(id) on delete cascade,
  device_model_id uuid references public.device_models(id) on delete set null,
  device_model_text text,
  category_id uuid references public.categories(id) on delete set null,
  part_id uuid references public.parts(id) on delete set null,
  part_description text not null,
  preferred_quality public.quality_tier,
  urgency public.urgency_level not null default 'normal',
  district text,
  photo_url text,
  notes text,
  status public.request_status not null default 'open',
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.requests enable row level security;
create trigger requests_updated_at before update on public.requests
  for each row execute function public.set_updated_at();
create index idx_requests_buyer on public.requests(buyer_id);
create index idx_requests_status on public.requests(status);
create index idx_requests_category on public.requests(category_id);

-- Match assignments (which suppliers were notified for which request)
create table public.request_matches (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  match_score numeric(6,2) not null default 0,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (request_id, supplier_id)
);
alter table public.request_matches enable row level security;
create index idx_matches_request on public.request_matches(request_id);
create index idx_matches_supplier on public.request_matches(supplier_id);

-- ============================================================
-- QUOTES
-- ============================================================
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  supplier_price numeric(10,2) not null,
  buyer_price numeric(10,2) not null,
  margin_amount numeric(10,2) not null default 0,
  eta_hours integer not null,
  quality_tier public.quality_tier not null,
  notes text,
  status public.quote_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, supplier_id)
);
alter table public.quotes enable row level security;
create trigger quotes_updated_at before update on public.quotes
  for each row execute function public.set_updated_at();
create index idx_quotes_request on public.quotes(request_id);
create index idx_quotes_supplier on public.quotes(supplier_id);

-- ============================================================
-- ORDERS
-- ============================================================
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  request_id uuid not null references public.requests(id) on delete restrict,
  quote_id uuid not null unique references public.quotes(id) on delete restrict,
  buyer_id uuid not null references auth.users(id) on delete restrict,
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  buyer_price numeric(10,2) not null,
  supplier_price numeric(10,2) not null,
  margin_amount numeric(10,2) not null,
  status public.order_status not null default 'accepted',
  payment_method text,
  payment_reference text,
  payment_confirmed_at timestamptz,
  courier_info text,
  delivered_at timestamptz,
  promised_delivery_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orders enable row level security;
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();
create index idx_orders_buyer on public.orders(buyer_id);
create index idx_orders_supplier on public.orders(supplier_id);
create index idx_orders_status on public.orders(status);

-- order number generator
create or replace function public.gen_order_number()
returns trigger language plpgsql as $$
begin
  if new.order_number is null or new.order_number = '' then
    new.order_number := 'TBD-' || to_char(now(),'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text,'-',''), 1, 6));
  end if;
  return new;
end;
$$;
create trigger orders_set_number before insert on public.orders
  for each row execute function public.gen_order_number();

create table public.order_status_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  changed_by uuid references auth.users(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
alter table public.order_status_events enable row level security;
create index idx_status_events_order on public.order_status_events(order_id);

-- ============================================================
-- RATINGS
-- ============================================================
create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  stars integer not null,
  comment text,
  created_at timestamptz not null default now()
);
alter table public.ratings enable row level security;

create or replace function public.validate_rating()
returns trigger language plpgsql as $$
begin
  if new.stars < 1 or new.stars > 5 then
    raise exception 'stars must be between 1 and 5';
  end if;
  return new;
end;
$$;
create trigger ratings_validate before insert or update on public.ratings
  for each row execute function public.validate_rating();

-- ============================================================
-- COMMISSION RULES
-- ============================================================
create table public.commission_rules (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete cascade,
  urgency public.urgency_level,
  margin_percent numeric(5,2) not null default 10,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.commission_rules enable row level security;
create trigger commission_rules_updated_at before update on public.commission_rules
  for each row execute function public.set_updated_at();

-- ============================================================
-- MESSAGES (Telegram/WhatsApp thread log)
-- ============================================================
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.requests(id) on delete cascade,
  order_id uuid references public.orders(id) on delete cascade,
  channel public.message_channel not null,
  direction text not null check (direction in ('inbound','outbound')),
  from_label text,
  to_label text,
  body text not null,
  raw jsonb,
  created_at timestamptz not null default now()
);
alter table public.messages enable row level security;
create index idx_messages_request on public.messages(request_id);
create index idx_messages_order on public.messages(order_id);

-- ============================================================
-- TELEGRAM POLLING INFRASTRUCTURE
-- ============================================================
create table public.telegram_bot_state (
  id int primary key check (id = 1),
  update_offset bigint not null default 0,
  updated_at timestamptz not null default now()
);
insert into public.telegram_bot_state (id, update_offset) values (1, 0);
alter table public.telegram_bot_state enable row level security;

create table public.telegram_messages (
  update_id bigint primary key,
  chat_id bigint not null,
  text text,
  raw_update jsonb not null,
  processed boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.telegram_messages enable row level security;
create index idx_tg_messages_chat on public.telegram_messages(chat_id);

-- ============================================================
-- RLS POLICIES
-- ============================================================

-- profiles: owner + admin
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (auth.uid() = id or public.has_role(auth.uid(), 'admin'));
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_admin_update" on public.profiles
  for update to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- user_roles: user can read own; only admin writes
create policy "user_roles_select_own_or_admin" on public.user_roles
  for select to authenticated
  using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));
create policy "user_roles_admin_insert" on public.user_roles
  for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin'));
create policy "user_roles_admin_update" on public.user_roles
  for update to authenticated
  using (public.has_role(auth.uid(), 'admin'));
create policy "user_roles_admin_delete" on public.user_roles
  for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- suppliers: owner sees own; approved suppliers visible to authenticated buyers (basic info); admin all
create policy "suppliers_select_authenticated" on public.suppliers
  for select to authenticated
  using (
    auth.uid() = user_id
    or public.has_role(auth.uid(), 'admin')
    or approval_status = 'approved'
  );
create policy "suppliers_insert_self" on public.suppliers
  for insert to authenticated
  with check (auth.uid() = user_id);
create policy "suppliers_update_own_or_admin" on public.suppliers
  for update to authenticated
  using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));
create policy "suppliers_admin_delete" on public.suppliers
  for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- categories: public read for authenticated; admin writes
create policy "categories_select_all" on public.categories
  for select to authenticated using (true);
create policy "categories_admin_write" on public.categories
  for all to authenticated using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));

create policy "device_models_select_all" on public.device_models
  for select to authenticated using (true);
create policy "device_models_admin_write" on public.device_models
  for all to authenticated using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));

create policy "parts_select_all" on public.parts
  for select to authenticated using (true);
create policy "parts_admin_write" on public.parts
  for all to authenticated using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));

create policy "compatibility_select_all" on public.part_compatibility
  for select to authenticated using (true);
create policy "compatibility_admin_write" on public.part_compatibility
  for all to authenticated using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));

-- requests: buyer owns; matched supplier sees; admin sees
create policy "requests_select_visible" on public.requests
  for select to authenticated
  using (
    auth.uid() = buyer_id
    or public.has_role(auth.uid(),'admin')
    or exists (
      select 1 from public.request_matches rm
      join public.suppliers s on s.id = rm.supplier_id
      where rm.request_id = requests.id and s.user_id = auth.uid()
    )
  );
create policy "requests_insert_buyer" on public.requests
  for insert to authenticated
  with check (auth.uid() = buyer_id);
create policy "requests_update_owner_or_admin" on public.requests
  for update to authenticated
  using (auth.uid() = buyer_id or public.has_role(auth.uid(),'admin'));

-- request_matches: supplier owner + admin
create policy "matches_select_relevant" on public.request_matches
  for select to authenticated
  using (
    public.has_role(auth.uid(),'admin')
    or exists (select 1 from public.suppliers s where s.id = request_matches.supplier_id and s.user_id = auth.uid())
    or exists (select 1 from public.requests r where r.id = request_matches.request_id and r.buyer_id = auth.uid())
  );
create policy "matches_admin_write" on public.request_matches
  for all to authenticated using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));

-- quotes: buyer of the request, the quoting supplier, admin
create policy "quotes_select_visible" on public.quotes
  for select to authenticated
  using (
    public.has_role(auth.uid(),'admin')
    or exists (select 1 from public.requests r where r.id = quotes.request_id and r.buyer_id = auth.uid())
    or exists (select 1 from public.suppliers s where s.id = quotes.supplier_id and s.user_id = auth.uid())
  );
create policy "quotes_insert_supplier" on public.quotes
  for insert to authenticated
  with check (
    exists (select 1 from public.suppliers s where s.id = quotes.supplier_id and s.user_id = auth.uid() and s.approval_status = 'approved')
  );
create policy "quotes_update_supplier_or_admin" on public.quotes
  for update to authenticated
  using (
    public.has_role(auth.uid(),'admin')
    or exists (select 1 from public.suppliers s where s.id = quotes.supplier_id and s.user_id = auth.uid())
    or exists (select 1 from public.requests r where r.id = quotes.request_id and r.buyer_id = auth.uid())
  );

-- orders: buyer, supplier, admin
create policy "orders_select_parties" on public.orders
  for select to authenticated
  using (
    auth.uid() = buyer_id
    or public.has_role(auth.uid(),'admin')
    or exists (select 1 from public.suppliers s where s.id = orders.supplier_id and s.user_id = auth.uid())
  );
create policy "orders_insert_buyer" on public.orders
  for insert to authenticated
  with check (auth.uid() = buyer_id);
create policy "orders_update_parties" on public.orders
  for update to authenticated
  using (
    auth.uid() = buyer_id
    or public.has_role(auth.uid(),'admin')
    or exists (select 1 from public.suppliers s where s.id = orders.supplier_id and s.user_id = auth.uid())
  );

-- order_status_events
create policy "status_events_select_parties" on public.order_status_events
  for select to authenticated
  using (
    public.has_role(auth.uid(),'admin')
    or exists (
      select 1 from public.orders o
      where o.id = order_status_events.order_id
      and (o.buyer_id = auth.uid() or exists (select 1 from public.suppliers s where s.id = o.supplier_id and s.user_id = auth.uid()))
    )
  );
create policy "status_events_insert_parties" on public.order_status_events
  for insert to authenticated
  with check (
    public.has_role(auth.uid(),'admin')
    or exists (
      select 1 from public.orders o
      where o.id = order_status_events.order_id
      and (o.buyer_id = auth.uid() or exists (select 1 from public.suppliers s where s.id = o.supplier_id and s.user_id = auth.uid()))
    )
  );

-- ratings: buyer creates; everyone authenticated reads
create policy "ratings_select_all" on public.ratings
  for select to authenticated using (true);
create policy "ratings_insert_buyer" on public.ratings
  for insert to authenticated
  with check (
    auth.uid() = buyer_id
    and exists (select 1 from public.orders o where o.id = ratings.order_id and o.buyer_id = auth.uid() and o.status = 'delivered')
  );

-- commission rules: read for authenticated, admin writes
create policy "commission_select_all" on public.commission_rules
  for select to authenticated using (true);
create policy "commission_admin_write" on public.commission_rules
  for all to authenticated using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));

-- messages: parties of the order/request + admin
create policy "messages_select_parties" on public.messages
  for select to authenticated
  using (
    public.has_role(auth.uid(),'admin')
    or (request_id is not null and exists (
      select 1 from public.requests r where r.id = messages.request_id and (
        r.buyer_id = auth.uid()
        or exists (select 1 from public.request_matches rm join public.suppliers s on s.id=rm.supplier_id where rm.request_id=r.id and s.user_id=auth.uid())
      )
    ))
    or (order_id is not null and exists (
      select 1 from public.orders o where o.id = messages.order_id and (
        o.buyer_id = auth.uid()
        or exists (select 1 from public.suppliers s where s.id = o.supplier_id and s.user_id = auth.uid())
      )
    ))
  );
create policy "messages_admin_write" on public.messages
  for all to authenticated using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));

-- telegram tables: admin only via UI; service role always bypasses
create policy "tg_state_admin" on public.telegram_bot_state
  for all to authenticated using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));
create policy "tg_messages_admin" on public.telegram_messages
  for all to authenticated using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));
