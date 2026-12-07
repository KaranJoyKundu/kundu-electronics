alter table public.products
  add column if not exists compare_at_price_bdt bigint
  check (compare_at_price_bdt is null or compare_at_price_bdt between 1 and 1000000000);

alter table public.products
  add constraint products_compare_price_above_selling_price
  check (compare_at_price_bdt is null or price_bdt is not null and compare_at_price_bdt > price_bdt);

create or replace view public.catalog_products with (security_invoker = true) as
select
  p.id, p.category_id, p.sku, p.slug, p.name, p.brand,
  p.short_description, p.description, p.price_bdt,
  p.public_availability, p.orderable, p.sort_order, p.published_at,
  p.compare_at_price_bdt
from public.products p
join public.categories c on c.id = p.category_id and c.status = 'published'
where p.status = 'published';
