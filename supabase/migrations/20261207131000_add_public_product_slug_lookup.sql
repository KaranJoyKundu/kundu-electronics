create or replace function public.get_public_product_by_slug(p_slug text)
returns table (
  id uuid,
  category_id uuid,
  sku text,
  slug text,
  name text,
  brand text,
  short_description text,
  description text,
  price_bdt bigint,
  compare_at_price_bdt bigint,
  public_availability public.public_availability_status,
  orderable boolean,
  published_at timestamptz,
  category_slug text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    p.id, p.category_id, p.sku, p.slug, p.name, p.brand,
    p.short_description, p.description, p.price_bdt, p.compare_at_price_bdt,
    p.public_availability, p.orderable, p.published_at, c.slug
  from public.products p
  join public.categories c on c.id = p.category_id and c.status = 'published'
  where p.slug = p_slug and p.status = 'published'
  limit 1;
$function$;

revoke all on function public.get_public_product_by_slug(text) from public;
grant execute on function public.get_public_product_by_slug(text) to anon, authenticated;
