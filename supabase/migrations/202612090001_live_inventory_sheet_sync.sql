-- Reconcile published, tracked physical products from the owner's maintained Google Sheet.
-- Only service_role may execute this function. Quantity reservations remain untouched.
CREATE OR REPLACE FUNCTION public.sync_inventory_from_sheet(p_rows jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_row jsonb;
  v_sku text;
  v_qty_text text;
  v_price_text text;
  v_qty integer;
  v_price bigint;
  v_product_id uuid;
  v_current_price bigint;
  v_tracking_mode text;
  v_threshold integer;
  v_reserved integer;
  v_available integer;
  v_availability public.public_availability_status;
  v_synced integer := 0;
  v_skipped integer := 0;
  v_price_updates integer := 0;
BEGIN
  IF jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) > 250 THEN
    RAISE EXCEPTION 'Inventory feed must be an array with at most 250 rows';
  END IF;

  FOR v_row IN SELECT value FROM jsonb_array_elements(p_rows)
  LOOP
    v_sku := upper(trim(coalesce(v_row->>'sku','')));
    v_qty_text := trim(coalesce(v_row->>'quantity',''));
    v_price_text := trim(coalesce(v_row->>'priceBdt',''));

    IF v_sku !~ '^P[0-9]{3}$' OR v_qty_text !~ '^[0-9]{1,9}$'
      OR (v_price_text <> '' AND v_price_text !~ '^[0-9]{1,10}$') THEN
      v_skipped := v_skipped + 1;
      CONTINUE;
    END IF;

    v_qty := v_qty_text::integer;
    v_price := CASE WHEN v_price_text = '' THEN NULL ELSE v_price_text::bigint END;
    IF v_price IS NOT NULL AND (v_price < 1 OR v_price > 1000000000) THEN
      v_skipped := v_skipped + 1;
      CONTINUE;
    END IF;

    SELECT p.id, p.price_bdt, i.tracking_mode::text, i.low_stock_threshold,
           i.quantity_reserved
      INTO v_product_id, v_current_price, v_tracking_mode, v_threshold, v_reserved
      FROM public.products p
      JOIN public.product_inventory i ON i.product_id = p.id
     WHERE p.sku = v_sku AND p.status = 'published'
     FOR UPDATE OF p, i;

    IF NOT FOUND OR v_tracking_mode <> 'tracked' THEN
      v_skipped := v_skipped + 1;
      CONTINUE;
    END IF;

    UPDATE public.product_inventory
       SET quantity_on_hand = v_qty, updated_at = now()
     WHERE product_id = v_product_id;

    v_available := greatest(0, v_qty - coalesce(v_reserved,0));
    v_availability := CASE
      WHEN v_available = 0 THEN 'out_of_stock'::public.public_availability_status
      WHEN v_available <= greatest(1,coalesce(v_threshold,4)) THEN 'low_stock'::public.public_availability_status
      ELSE 'in_stock'::public.public_availability_status
    END;

    UPDATE public.products
       SET price_bdt = coalesce(v_price, v_current_price),
           compare_at_price_bdt = CASE
             WHEN compare_at_price_bdt IS NOT NULL
              AND compare_at_price_bdt <= coalesce(v_price, v_current_price)
             THEN NULL ELSE compare_at_price_bdt END,
           public_availability = v_availability,
           orderable = coalesce(v_price, v_current_price) IS NOT NULL
             AND coalesce(v_price, v_current_price) > 0,
           updated_at = now()
     WHERE id = v_product_id;

    v_synced := v_synced + 1;
    IF v_price IS NOT NULL THEN v_price_updates := v_price_updates + 1; END IF;
  END LOOP;

  RETURN jsonb_build_object('synced',v_synced,'skipped',v_skipped,'priceUpdates',v_price_updates);
END;
$$;

REVOKE ALL ON FUNCTION public.sync_inventory_from_sheet(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_inventory_from_sheet(jsonb) TO service_role;
