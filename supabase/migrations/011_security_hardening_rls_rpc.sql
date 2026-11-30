-- ============================================================================
-- 011: Comprehensive Security Hardening (Auth-Required Checkout, Rate Limit
--      Store for AI Chat, & Lockdown of Legacy Anonymous Surfaces)
-- ============================================================================

-- 1. Harden place_order RPC: require authenticated user & limit active pending orders
CREATE OR REPLACE FUNCTION public.place_order(
  p_full_name text,
  p_email text,
  p_whatsapp text,
  p_province text,
  p_city text,
  p_district text,
  p_address text,
  p_postal_code text,
  p_delivery_notes text,
  p_courier public.courier_type,
  p_payment_method text,
  p_promo_code text,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_active_pending_count integer := 0;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_variant public.product_variants%ROWTYPE;
  v_qty integer;
  v_size text;
  v_color text;
  v_subtotal integer := 0;
  v_discount integer := 0;
  v_shipping integer := 0;
  v_total integer := 0;
  v_promo public.promos%ROWTYPE;
  v_applied_code text := NULL;
  v_order_id uuid;
  v_order_number text;
  v_total_items integer := 0;
  v_expires_at timestamptz := now() + interval '1 hour';
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Silakan masuk dengan akun Google terlebih dahulu untuk membuat pesanan.';
  END IF;

  SELECT count(*) INTO v_active_pending_count
  FROM public.orders
  WHERE user_id = v_user_id
    AND status IN ('pending', 'waiting_verification')
    AND payment_expires_at > now();

  IF v_active_pending_count >= 5 THEN
    RAISE EXCEPTION 'Kamu masih memiliki 5 pesanan yang menunggu pembayaran. Selesaikan atau tunggu batas waktunya habis sebelum membuat pesanan baru.';
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Keranjang belanja masih kosong.';
  END IF;

  IF length(trim(COALESCE(p_full_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Nama penerima wajib diisi.';
  END IF;

  -- First pass: lock variants, verify stock, compute authoritative subtotal
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item ->> 'quantity')::integer, 0);
    v_size := COALESCE(v_item ->> 'size', '');
    v_color := COALESCE(v_item ->> 'color', '');

    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Jumlah item harus lebih dari 0.';
    END IF;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item ->> 'product_id')
      AND is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk % tidak ditemukan atau tidak aktif.', (v_item ->> 'product_id');
    END IF;

    SELECT * INTO v_variant
    FROM public.product_variants
    WHERE product_id = v_product.id
      AND size = v_size
      AND (color_name = v_color OR v_color = 'Default')
    ORDER BY (color_name = v_color) DESC
    LIMIT 1
    FOR UPDATE;

    IF FOUND THEN
      IF NOT v_variant.is_available OR v_variant.stock_qty < v_qty THEN
        RAISE EXCEPTION 'Yah keduluan, % (Size % / %) stoknya tidak cukup.', v_product.name, v_size, v_color;
      END IF;

      UPDATE public.product_variants
      SET stock_qty = stock_qty - v_qty,
          is_available = (stock_qty - v_qty) > 0
      WHERE id = v_variant.id;
    ELSIF NOT v_product.in_stock THEN
      RAISE EXCEPTION 'Yah keduluan, % sedang habis.', v_product.name;
    END IF;

    v_subtotal := v_subtotal + (v_product.price * v_qty);
    v_total_items := v_total_items + v_qty;
  END LOOP;

  -- Authoritative promo validation
  IF p_promo_code IS NOT NULL AND trim(p_promo_code) <> '' THEN
    SELECT * INTO v_promo
    FROM public.promos
    WHERE code = upper(trim(p_promo_code))
      AND is_active = true
      AND (expires_at IS NULL OR expires_at > now())
      AND v_subtotal >= min_subtotal;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Kode promo tidak valid atau belum memenuhi syarat minimal belanja.';
    END IF;

    v_discount := v_promo.discount_amount;
    v_applied_code := v_promo.code;
  END IF;

  -- Authoritative shipping calculation
  IF p_courier = 'free' THEN
    v_shipping := 0;
  ELSIF p_courier = 'instant' THEN
    v_shipping := 35000;
  ELSIF p_courier = 'sameday' THEN
    v_shipping := 20000;
  ELSIF v_subtotal >= 500000 THEN
    v_shipping := 0;
  ELSE
    v_shipping := 18000;
  END IF;

  v_total := GREATEST(0, v_subtotal - v_discount + v_shipping);
  v_order_number := 'US-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 6));

  INSERT INTO public.orders (
    order_number,
    user_id,
    full_name,
    email,
    whatsapp,
    province,
    city,
    district,
    address,
    postal_code,
    delivery_notes,
    courier,
    payment_method,
    promo_code,
    subtotal,
    discount,
    shipping_cost,
    total,
    status,
    payment_expires_at
  )
  VALUES (
    v_order_number,
    v_user_id,
    trim(p_full_name),
    trim(p_email),
    trim(p_whatsapp),
    trim(COALESCE(p_province, '')),
    trim(p_city),
    trim(COALESCE(p_district, '')),
    trim(p_address),
    trim(p_postal_code),
    trim(COALESCE(p_delivery_notes, '')),
    p_courier,
    p_payment_method,
    v_applied_code,
    v_subtotal,
    v_discount,
    v_shipping,
    v_total,
    'pending',
    v_expires_at
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item ->> 'quantity')::integer;
    v_size := COALESCE(v_item ->> 'size', '');
    v_color := COALESCE(v_item ->> 'color', '');

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item ->> 'product_id');

    INSERT INTO public.order_items (
      order_id,
      product_id,
      product_name,
      product_sku,
      size,
      color,
      unit_price,
      quantity,
      line_total
    )
    VALUES (
      v_order_id,
      v_product.id,
      v_product.name,
      v_product.sku,
      v_size,
      v_color,
      v_product.price,
      v_qty,
      v_product.price * v_qty
    );
  END LOOP;

  DELETE FROM public.cart_items WHERE user_id = v_user_id;

  RETURN jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'discount', v_discount,
    'shipping_cost', v_shipping,
    'total', v_total,
    'items_count', v_total_items,
    'status', 'pending',
    'created_at', now(),
    'payment_expires_at', v_expires_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(
  text, text, text, text, text, text, text, text, text, public.courier_type, text, text, jsonb
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.place_order(
  text, text, text, text, text, text, text, text, text, public.courier_type, text, text, jsonb
) TO authenticated, service_role;

-- 2. Lock down legacy submit_payment_proof RPC (replaced by Mayar.id automatic verification)
REVOKE ALL ON FUNCTION public.submit_payment_proof(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_payment_proof(uuid, text) TO service_role;

-- 3. Lock down removed newsletter_subscribers surface
DROP POLICY IF EXISTS "Anyone can subscribe newsletter" ON public.newsletter_subscribers;
REVOKE INSERT, SELECT, UPDATE, DELETE ON public.newsletter_subscribers FROM PUBLIC, anon, authenticated;

-- 4. Persistent cross-instance rate limit & quota store for serverless AI endpoints
CREATE TABLE IF NOT EXISTS public.ai_rate_limits (
  bucket_key text PRIMARY KEY,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_rate_limits FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.consume_ai_rate_limit(
  p_bucket_key text,
  p_max_requests integer,
  p_window_seconds integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_row public.ai_rate_limits%ROWTYPE;
  v_elapsed_sec numeric;
  v_retry_after integer;
BEGIN
  IF p_bucket_key IS NULL OR trim(p_bucket_key) = '' THEN
    RAISE EXCEPTION 'Bucket key wajib diisi.';
  END IF;

  INSERT INTO public.ai_rate_limits (bucket_key, window_started_at, request_count, updated_at)
  VALUES (p_bucket_key, v_now, 0, v_now)
  ON CONFLICT (bucket_key) DO NOTHING;

  SELECT * INTO v_row
  FROM public.ai_rate_limits
  WHERE bucket_key = p_bucket_key
  FOR UPDATE;

  v_elapsed_sec := EXTRACT(EPOCH FROM (v_now - v_row.window_started_at));

  IF v_elapsed_sec >= p_window_seconds THEN
    UPDATE public.ai_rate_limits
    SET window_started_at = v_now,
        request_count = 1,
        updated_at = v_now
    WHERE bucket_key = p_bucket_key
    RETURNING * INTO v_row;

    RETURN jsonb_build_object(
      'allowed', true,
      'remaining', GREATEST(0, p_max_requests - 1),
      'retry_after_sec', 0
    );
  END IF;

  IF v_row.request_count >= p_max_requests THEN
    v_retry_after := GREATEST(1, CEIL(p_window_seconds - v_elapsed_sec)::integer);
    RETURN jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'retry_after_sec', v_retry_after
    );
  END IF;

  UPDATE public.ai_rate_limits
  SET request_count = request_count + 1,
      updated_at = v_now
  WHERE bucket_key = p_bucket_key
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'allowed', true,
    'remaining', GREATEST(0, p_max_requests - v_row.request_count),
    'retry_after_sec', 0
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_ai_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_rate_limit(text, integer, integer) TO service_role;
