-- Storefront catalogue quality, public-safe stock counts and Agent Feed reconciliation.
-- This migration deliberately preserves product/order IDs and does not merge records.

update public.products
set status = 'archived', orderable = false, updated_at = now()
where sku = 'P121' and status = 'published';

update public.products
set name = 'Common Cathode 7-Segment Display',
    slug = 'common-cathode-7-segment-display-p131',
    updated_at = now()
where sku = 'P131';

update public.products
set name = '7809 Voltage Regulator IC',
    slug = '7809-voltage-regulator-ic-p117',
    updated_at = now()
where sku = 'P117';

update public.products
set slug = '10uf-electrolytic-capacitor-p104', updated_at = now()
where sku = 'P104';

update public.products
set slug = '10uf-25v-electrolytic-capacitor-p108', updated_at = now()
where sku = 'P108';

-- The Agent Feed says P190 is sold out. No reservations exist above the feed
-- quantity, so synchronize the authoritative on-hand count to zero.
update public.product_inventory i
set quantity_on_hand = 0, tracking_mode = 'tracked', updated_at = now()
from public.products p
where p.id = i.product_id and p.sku = 'P190' and i.quantity_reserved = 0;

update public.products
set public_availability = 'out_of_stock', orderable = false, updated_at = now()
where sku = 'P190';

-- P009's feed name ("65mm Blue Standard Plastic Wheel") does not match the
-- live catalogue name ("Yellow BO Motor (Good)"). Do not trust the SKU match
-- until the owner reconciles the physical product. Suppress numeric stock.
-- Disable ordering before the inventory trigger sets public_availability to unknown,
-- because the products constraint requires orderable products to have valid availability.
update public.products
set orderable = false, updated_at = now()
where sku = 'P009' and status = 'published';

update public.product_inventory i
set tracking_mode = 'unknown', quantity_on_hand = null, updated_at = now()
from public.products p
where p.id = i.product_id and p.sku = 'P009' and i.quantity_reserved = 0;

update public.products
set public_availability = 'unknown', orderable = false, updated_at = now()
where sku = 'P009';

create or replace function public.get_public_inventory_quantity(p_product_id uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $function$
  select case
    when i.tracking_mode = 'tracked' and i.quantity_on_hand is not null
      then greatest(i.quantity_on_hand - i.quantity_reserved, 0)
    else null
  end
  from public.products p
  join public.product_inventory i on i.product_id = p.id
  where p.id = p_product_id
    and p.status = 'published'
  limit 1;
$function$;

revoke all on function public.get_public_inventory_quantity(uuid) from public;
grant execute on function public.get_public_inventory_quantity(uuid) to anon, authenticated;
