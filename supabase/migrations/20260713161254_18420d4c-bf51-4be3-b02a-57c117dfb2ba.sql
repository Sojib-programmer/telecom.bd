
DO $$ BEGIN CREATE TYPE public.product_status AS ENUM ('draft','active','archived'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.mkt_payment_method AS ENUM ('online','cod'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.mkt_payment_status AS ENUM ('pending','paid','cod_pending','refunded','failed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.fulfilment_status AS ENUM ('pending','packed','shipped','delivered','cancelled','returned'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.ledger_entry_type AS ENUM ('online_split','cod_owed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.ledger_status AS ENUM ('accrued','invoiced','paid','void'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.invoice_status AS ENUM ('open','paid','overdue','void'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.suppliers
  ADD COLUMN IF NOT EXISTS slug text UNIQUE,
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS banner_url text,
  ADD COLUMN IF NOT EXISTS payout_method text,
  ADD COLUMN IF NOT EXISTS payout_details jsonb,
  ADD COLUMN IF NOT EXISTS online_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS cod_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS commission_percent_override numeric(5,2);

-- Products
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  device_model_id uuid REFERENCES public.device_models(id) ON DELETE SET NULL,
  title text NOT NULL,
  slug text UNIQUE,
  description text,
  brand text,
  quality_tier text,
  sku text,
  price_bdt numeric(12,2) NOT NULL CHECK (price_bdt >= 0),
  compare_at_price_bdt numeric(12,2),
  stock_qty integer NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  min_order_qty integer NOT NULL DEFAULT 1 CHECK (min_order_qty >= 1),
  weight_g integer,
  images text[] NOT NULL DEFAULT '{}',
  status public.product_status NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products_public_read_active" ON public.products FOR SELECT USING (status = 'active' OR EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = seller_id AND s.user_id = auth.uid()) OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "products_seller_insert" ON public.products FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = seller_id AND s.user_id = auth.uid() AND s.approval_status = 'approved'));
CREATE POLICY "products_seller_update" ON public.products FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = seller_id AND s.user_id = auth.uid()) OR public.has_role(auth.uid(),'admin')) WITH CHECK (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = seller_id AND s.user_id = auth.uid()) OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "products_seller_delete" ON public.products FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = seller_id AND s.user_id = auth.uid()) OR public.has_role(auth.uid(),'admin'));
CREATE INDEX IF NOT EXISTS products_seller_idx ON public.products(seller_id);
CREATE INDEX IF NOT EXISTS products_category_idx ON public.products(category_id);
CREATE INDEX IF NOT EXISTS products_status_idx ON public.products(status);

CREATE OR REPLACE FUNCTION public.gen_product_slug()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE base text; final text; n int := 0;
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    base := lower(regexp_replace(NEW.title, '[^a-zA-Z0-9]+','-','g'));
    base := trim(both '-' from base);
    IF base = '' THEN base := 'product'; END IF;
    final := base;
    WHILE EXISTS (SELECT 1 FROM public.products WHERE slug = final AND id <> COALESCE(NEW.id, gen_random_uuid())) LOOP
      n := n + 1; final := base || '-' || n;
    END LOOP;
    NEW.slug := final;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_products_slug BEFORE INSERT OR UPDATE OF title ON public.products FOR EACH ROW EXECUTE FUNCTION public.gen_product_slug();
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Cart
CREATE TABLE IF NOT EXISTS public.carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.carts TO authenticated;
GRANT ALL ON public.carts TO service_role;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "carts_owner_all" ON public.carts FOR ALL TO authenticated USING (buyer_id = auth.uid()) WITH CHECK (buyer_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  qty integer NOT NULL CHECK (qty > 0),
  unit_price_snapshot numeric(12,2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cart_id, product_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT ALL ON public.cart_items TO service_role;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cart_items_owner_all" ON public.cart_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.buyer_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.buyer_id = auth.uid()));

-- Marketplace orders (create table + basic policies first)
CREATE TABLE IF NOT EXISTS public.marketplace_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE,
  buyer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  subtotal_bdt numeric(12,2) NOT NULL,
  shipping_fee_bdt numeric(12,2) NOT NULL DEFAULT 0,
  total_bdt numeric(12,2) NOT NULL,
  payment_method public.mkt_payment_method NOT NULL,
  payment_status public.mkt_payment_status NOT NULL DEFAULT 'pending',
  shipping_address jsonb NOT NULL,
  buyer_phone text NOT NULL,
  notes text,
  placed_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketplace_orders TO authenticated;
GRANT ALL ON public.marketplace_orders TO service_role;
ALTER TABLE public.marketplace_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mkt_orders_buyer_read" ON public.marketplace_orders FOR SELECT TO authenticated
  USING (buyer_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.gen_mkt_order_number()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF NEW.order_number IS NULL OR NEW.order_number = '' THEN
    NEW.order_number := 'TB-' || to_char(now(),'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text,'-',''), 1, 6));
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_mkt_orders_number BEFORE INSERT ON public.marketplace_orders FOR EACH ROW EXECUTE FUNCTION public.gen_mkt_order_number();
CREATE TRIGGER trg_mkt_orders_updated_at BEFORE UPDATE ON public.marketplace_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Order items
CREATE TABLE IF NOT EXISTS public.marketplace_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.marketplace_orders(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  title_snapshot text NOT NULL,
  unit_price_bdt numeric(12,2) NOT NULL,
  qty integer NOT NULL CHECK (qty > 0),
  line_total_bdt numeric(12,2) NOT NULL,
  commission_percent numeric(5,2) NOT NULL DEFAULT 0,
  commission_amount_bdt numeric(12,2) NOT NULL DEFAULT 0,
  seller_payout_bdt numeric(12,2) NOT NULL DEFAULT 0,
  fulfilment_status public.fulfilment_status NOT NULL DEFAULT 'pending',
  courier text,
  tracking_code text,
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketplace_order_items TO authenticated;
GRANT ALL ON public.marketplace_order_items TO service_role;
ALTER TABLE public.marketplace_order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mkt_items_read" ON public.marketplace_order_items FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.marketplace_orders o WHERE o.id = order_id AND o.buyer_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = seller_id AND s.user_id = auth.uid())
  OR public.has_role(auth.uid(),'admin')
);
CREATE POLICY "mkt_items_seller_update" ON public.marketplace_order_items FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = seller_id AND s.user_id = auth.uid()) OR public.has_role(auth.uid(),'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = seller_id AND s.user_id = auth.uid()) OR public.has_role(auth.uid(),'admin'));
CREATE INDEX IF NOT EXISTS mkt_items_order_idx ON public.marketplace_order_items(order_id);
CREATE INDEX IF NOT EXISTS mkt_items_seller_idx ON public.marketplace_order_items(seller_id);
CREATE TRIGGER trg_mkt_items_updated_at BEFORE UPDATE ON public.marketplace_order_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Now add the seller-read policy on orders (references order_items — safe now)
CREATE POLICY "mkt_orders_seller_read" ON public.marketplace_orders FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.marketplace_order_items oi
    JOIN public.suppliers s ON s.id = oi.seller_id
    WHERE oi.order_id = marketplace_orders.id AND s.user_id = auth.uid()
  ));

-- Commission ledger + invoices
CREATE TABLE IF NOT EXISTS public.seller_commission_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  order_item_id uuid NOT NULL REFERENCES public.marketplace_order_items(id) ON DELETE CASCADE,
  entry_type public.ledger_entry_type NOT NULL,
  amount_bdt numeric(12,2) NOT NULL,
  status public.ledger_status NOT NULL DEFAULT 'accrued',
  period_month date,
  invoice_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.seller_commission_ledger TO authenticated;
GRANT ALL ON public.seller_commission_ledger TO service_role;
ALTER TABLE public.seller_commission_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ledger_read" ON public.seller_commission_ledger FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = seller_id AND s.user_id = auth.uid()) OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "ledger_admin_write" ON public.seller_commission_ledger FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE IF NOT EXISTS public.seller_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  period_month date NOT NULL,
  total_owed_bdt numeric(12,2) NOT NULL,
  status public.invoice_status NOT NULL DEFAULT 'open',
  due_date date,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (seller_id, period_month)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.seller_invoices TO authenticated;
GRANT ALL ON public.seller_invoices TO service_role;
ALTER TABLE public.seller_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "invoices_read" ON public.seller_invoices FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = seller_id AND s.user_id = auth.uid()) OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "invoices_admin_write" ON public.seller_invoices FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_seller_invoices_updated_at BEFORE UPDATE ON public.seller_invoices FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Storage policies for product-images
CREATE POLICY "product_images_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'product-images');
CREATE POLICY "product_images_seller_write" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'product-images'
  AND EXISTS (SELECT 1 FROM public.suppliers s WHERE s.user_id = auth.uid() AND s.id::text = (storage.foldername(name))[1])
);
CREATE POLICY "product_images_seller_update" ON storage.objects FOR UPDATE TO authenticated USING (
  bucket_id = 'product-images'
  AND EXISTS (SELECT 1 FROM public.suppliers s WHERE s.user_id = auth.uid() AND s.id::text = (storage.foldername(name))[1])
);
CREATE POLICY "product_images_seller_delete" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'product-images'
  AND EXISTS (SELECT 1 FROM public.suppliers s WHERE s.user_id = auth.uid() AND s.id::text = (storage.foldername(name))[1])
);

-- Helper: commission percent lookup
CREATE OR REPLACE FUNCTION public.mkt_commission_percent(_seller uuid, _category uuid)
RETURNS numeric LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v numeric;
BEGIN
  SELECT commission_percent_override INTO v FROM public.suppliers WHERE id = _seller;
  IF v IS NOT NULL THEN RETURN v; END IF;
  SELECT margin_percent INTO v FROM public.commission_rules
    WHERE (category_id = _category OR category_id IS NULL) ORDER BY category_id NULLS LAST LIMIT 1;
  RETURN COALESCE(v, 8.0);
END $$;

-- RPC: add_to_cart
CREATE OR REPLACE FUNCTION public.add_to_cart(_product_id uuid, _qty integer)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_cart uuid; v_price numeric; v_stock integer; v_min integer; v_existing integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _qty IS NULL OR _qty < 1 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
  SELECT price_bdt, stock_qty, min_order_qty INTO v_price, v_stock, v_min FROM public.products WHERE id = _product_id AND status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'Product unavailable'; END IF;
  IF _qty < v_min THEN RAISE EXCEPTION 'Minimum order quantity is %', v_min; END IF;
  INSERT INTO public.carts (buyer_id) VALUES (auth.uid()) ON CONFLICT (buyer_id) DO UPDATE SET updated_at = now() RETURNING id INTO v_cart;
  SELECT qty INTO v_existing FROM public.cart_items WHERE cart_id = v_cart AND product_id = _product_id;
  IF (COALESCE(v_existing,0) + _qty) > v_stock THEN RAISE EXCEPTION 'Not enough stock (available: %)', v_stock; END IF;
  INSERT INTO public.cart_items (cart_id, product_id, qty, unit_price_snapshot)
  VALUES (v_cart, _product_id, _qty, v_price)
  ON CONFLICT (cart_id, product_id) DO UPDATE SET qty = cart_items.qty + EXCLUDED.qty, unit_price_snapshot = EXCLUDED.unit_price_snapshot;
  RETURN v_cart;
END $$;
REVOKE ALL ON FUNCTION public.add_to_cart(uuid,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_to_cart(uuid,integer) TO authenticated;

-- RPC: checkout_cart
CREATE OR REPLACE FUNCTION public.checkout_cart(_payment_method public.mkt_payment_method, _shipping_address jsonb, _buyer_phone text, _notes text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_cart uuid; v_order uuid; v_subtotal numeric := 0; v_shipping numeric := 0;
  r record; v_comm numeric; v_comm_amt numeric; v_line numeric; v_item_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _buyer_phone IS NULL OR length(trim(_buyer_phone)) < 8 THEN RAISE EXCEPTION 'Buyer phone required'; END IF;
  IF _shipping_address IS NULL THEN RAISE EXCEPTION 'Shipping address required'; END IF;
  SELECT id INTO v_cart FROM public.carts WHERE buyer_id = auth.uid();
  IF v_cart IS NULL THEN RAISE EXCEPTION 'Cart is empty'; END IF;
  PERFORM 1 FROM public.products p JOIN public.cart_items ci ON ci.product_id = p.id WHERE ci.cart_id = v_cart FOR UPDATE OF p;
  FOR r IN SELECT ci.product_id, ci.qty, ci.unit_price_snapshot, p.title, p.seller_id, p.category_id, p.stock_qty, p.status
    FROM public.cart_items ci JOIN public.products p ON p.id = ci.product_id WHERE ci.cart_id = v_cart
  LOOP
    IF r.status <> 'active' THEN RAISE EXCEPTION 'Product no longer available: %', r.title; END IF;
    IF r.qty > r.stock_qty THEN RAISE EXCEPTION 'Insufficient stock for %', r.title; END IF;
    v_subtotal := v_subtotal + (r.qty * r.unit_price_snapshot);
  END LOOP;
  IF v_subtotal <= 0 THEN RAISE EXCEPTION 'Cart is empty'; END IF;
  v_shipping := CASE WHEN v_subtotal >= 3000 THEN 0 ELSE 80 END;
  INSERT INTO public.marketplace_orders (buyer_id, subtotal_bdt, shipping_fee_bdt, total_bdt, payment_method, payment_status, shipping_address, buyer_phone, notes)
  VALUES (auth.uid(), v_subtotal, v_shipping, v_subtotal + v_shipping, _payment_method,
    CASE WHEN _payment_method = 'cod' THEN 'cod_pending'::public.mkt_payment_status ELSE 'pending'::public.mkt_payment_status END,
    _shipping_address, _buyer_phone, _notes) RETURNING id INTO v_order;
  FOR r IN SELECT ci.product_id, ci.qty, ci.unit_price_snapshot, p.title, p.seller_id, p.category_id
    FROM public.cart_items ci JOIN public.products p ON p.id = ci.product_id WHERE ci.cart_id = v_cart
  LOOP
    v_comm := public.mkt_commission_percent(r.seller_id, r.category_id);
    v_line := r.qty * r.unit_price_snapshot;
    v_comm_amt := round(v_line * v_comm / 100.0, 2);
    INSERT INTO public.marketplace_order_items (order_id, seller_id, product_id, title_snapshot, unit_price_bdt, qty, line_total_bdt, commission_percent, commission_amount_bdt, seller_payout_bdt)
    VALUES (v_order, r.seller_id, r.product_id, r.title, r.unit_price_snapshot, r.qty, v_line, v_comm, v_comm_amt, v_line - v_comm_amt) RETURNING id INTO v_item_id;
    UPDATE public.products SET stock_qty = stock_qty - r.qty WHERE id = r.product_id;
    IF _payment_method = 'cod' THEN
      INSERT INTO public.seller_commission_ledger (seller_id, order_item_id, entry_type, amount_bdt, status, period_month)
      VALUES (r.seller_id, v_item_id, 'cod_owed', v_comm_amt, 'accrued', date_trunc('month', now())::date);
    END IF;
  END LOOP;
  DELETE FROM public.cart_items WHERE cart_id = v_cart;
  RETURN v_order;
END $$;
REVOKE ALL ON FUNCTION public.checkout_cart(public.mkt_payment_method, jsonb, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.checkout_cart(public.mkt_payment_method, jsonb, text, text) TO authenticated;

-- RPC: mark_item_shipped
CREATE OR REPLACE FUNCTION public.mark_item_shipped(_item_id uuid, _courier text, _tracking text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_seller uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT seller_id INTO v_seller FROM public.marketplace_order_items WHERE id = _item_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item not found'; END IF;
  IF NOT (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = v_seller AND s.user_id = auth.uid()) OR public.has_role(auth.uid(),'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  UPDATE public.marketplace_order_items SET fulfilment_status = 'shipped', courier = _courier, tracking_code = _tracking, shipped_at = now() WHERE id = _item_id;
END $$;
REVOKE ALL ON FUNCTION public.mark_item_shipped(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_item_shipped(uuid,text,text) TO authenticated;

-- RPC: mark_item_delivered
CREATE OR REPLACE FUNCTION public.mark_item_delivered(_item_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_seller uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT seller_id INTO v_seller FROM public.marketplace_order_items WHERE id = _item_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item not found'; END IF;
  IF NOT (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = v_seller AND s.user_id = auth.uid()) OR public.has_role(auth.uid(),'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  UPDATE public.marketplace_order_items SET fulfilment_status = 'delivered', delivered_at = now() WHERE id = _item_id;
END $$;
REVOKE ALL ON FUNCTION public.mark_item_delivered(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_item_delivered(uuid) TO authenticated;

-- RPC: generate_monthly_invoices
CREATE OR REPLACE FUNCTION public.generate_monthly_invoices(_period_month date)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r record; v_inv uuid; v_count integer := 0;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin only'; END IF;
  FOR r IN SELECT seller_id, sum(amount_bdt) AS total FROM public.seller_commission_ledger
    WHERE entry_type = 'cod_owed' AND status = 'accrued' AND date_trunc('month', period_month) = date_trunc('month', _period_month)
    GROUP BY seller_id
  LOOP
    INSERT INTO public.seller_invoices (seller_id, period_month, total_owed_bdt, due_date)
    VALUES (r.seller_id, date_trunc('month', _period_month)::date, r.total, (date_trunc('month', _period_month) + interval '1 month + 6 days')::date)
    ON CONFLICT (seller_id, period_month) DO UPDATE SET total_owed_bdt = EXCLUDED.total_owed_bdt RETURNING id INTO v_inv;
    UPDATE public.seller_commission_ledger SET status = 'invoiced', invoice_id = v_inv
      WHERE seller_id = r.seller_id AND entry_type = 'cod_owed' AND status = 'accrued'
      AND date_trunc('month', period_month) = date_trunc('month', _period_month);
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END $$;
REVOKE ALL ON FUNCTION public.generate_monthly_invoices(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_monthly_invoices(date) TO authenticated;
