create or replace function public.get_public_catalogue_products(p_limit integer default 100, p_offset integer default 0)
returns table (
  id uuid, slug text, name text, sku text, brand text, short_description text,
  description text, price_bdt bigint, compare_at_price_bdt bigint,
  public_availability public.public_availability_status, orderable boolean,
  published_at timestamptz, category_id uuid, category_slug text,
  category_name text, sort_order integer
)
language plpgsql stable security definer set search_path = ''
as $function$
begin
  if p_limit is null or p_limit < 1 or p_limit > 250 or p_offset is null or p_offset < 0 or p_offset > 10000 then
    raise exception using errcode = '22023', message = 'Invalid catalogue pagination values';
  end if;
  return query
  select p.id, p.slug, p.name, p.sku, p.brand, p.short_description, p.description,
         p.price_bdt, p.compare_at_price_bdt, p.public_availability, p.orderable,
         p.published_at, c.id, c.slug, c.name, p.sort_order
  from public.products p
  join public.categories c on c.id = p.category_id and c.status = 'published'
  where p.status = 'published'
  order by p.sort_order, p.name
  limit p_limit offset p_offset;
end;
$function$;

revoke all on function public.get_public_catalogue_products(integer, integer) from public;
grant execute on function public.get_public_catalogue_products(integer, integer) to anon, authenticated;
