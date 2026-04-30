
-- Lock down search_path on all functions
alter function public.has_role(uuid, public.app_role) set search_path = public;
alter function public.handle_new_user() set search_path = public;
alter function public.set_updated_at() set search_path = public;
alter function public.gen_order_number() set search_path = public;
alter function public.validate_rating() set search_path = public;

-- Restrict execute on security-definer functions
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
-- handle_new_user only runs as a trigger; service_role is implicit owner

-- ============================================================
-- SEED CATALOG
-- ============================================================
insert into public.categories (slug, name, description, display_order) values
  ('screens',      'Screens (LCD/OLED)',      'Display assemblies — LCD, OLED, incell, hard OLED', 1),
  ('batteries',    'Batteries',                'Phone batteries — original and aftermarket',         2),
  ('charging',     'Charging IC & Ports',      'Charging IC, USB-C / Lightning ports, flex cables',  3),
  ('back-panels',  'Back Panels',              'Back glass, housing, frames',                        4),
  ('cameras',      'Cameras',                  'Front and rear camera modules',                      5),
  ('motherboard',  'Motherboard Components',   'PMIC, audio IC, baseband, small components',         6)
on conflict (slug) do nothing;

insert into public.device_models (brand, model_name, release_year) values
  ('Apple', 'iPhone 11', 2019),
  ('Apple', 'iPhone 12', 2020),
  ('Apple', 'iPhone 13', 2021),
  ('Apple', 'iPhone 14', 2022),
  ('Apple', 'iPhone 15', 2023),
  ('Apple', 'iPhone X', 2017),
  ('Apple', 'iPhone XR', 2018),
  ('Samsung', 'Galaxy A52', 2021),
  ('Samsung', 'Galaxy A54', 2023),
  ('Samsung', 'Galaxy S22', 2022),
  ('Samsung', 'Galaxy S23', 2023),
  ('Samsung', 'Galaxy M32', 2021),
  ('Xiaomi',  'Redmi Note 11', 2022),
  ('Xiaomi',  'Redmi Note 12', 2023),
  ('Xiaomi',  'Redmi 10C', 2022),
  ('Oppo',    'A77', 2022),
  ('Oppo',    'Reno 8', 2022),
  ('Vivo',    'Y22', 2022),
  ('Vivo',    'V25', 2022),
  ('Realme',  'C55', 2023),
  ('Realme',  'Narzo 50', 2022)
on conflict do nothing;

-- Default commission rules
insert into public.commission_rules (urgency, margin_percent) values
  ('normal',    10),
  ('urgent',    15),
  ('emergency', 20)
on conflict do nothing;
