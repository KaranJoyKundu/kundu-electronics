-- Repair authenticated admin table grants, add private feedback intake,
-- and allow verified customers to claim guest checkouts by their confirmed email.

grant select, insert, update on table public.store_settings to authenticated;
grant select, update on table public.payment_method_settings to authenticated;
grant select, insert, update on table public.delivery_zones to authenticated;

create table public.customer_feedback (
  id uuid primary key default gen_random_uuid(),
  customer_user_id uuid references auth.users(id) on delete set null,
  display_name text check (display_name is null or char_length(btrim(display_name)) between 1 and 120),
  email text check (email is null or char_length(btrim(email)) <= 254),
  category text not null check (category in ('website', 'products', 'orders', 'delivery', 'other')),
  order_number text check (order_number is null or char_length(btrim(order_number)) <= 48),
  message text not null check (char_length(btrim(message)) between 12 and 3000),
  status text not null default 'new' check (status in ('new', 'in_progress', 'closed')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index customer_feedback_status_created_idx
  on public.customer_feedback (status, created_at desc);
create index customer_feedback_user_created_idx
  on public.customer_feedback (customer_user_id, created_at desc);

alter table public.customer_feedback enable row level security;
grant select, update on table public.customer_feedback to authenticated;
grant insert on table public.customer_feedback to service_role;

create policy customer_feedback_admin_read
  on public.customer_feedback for select to authenticated
  using (public.is_store_admin());

create policy customer_feedback_admin_update
  on public.customer_feedback for update to authenticated
  using (public.is_store_admin())
  with check (public.is_store_admin());

create or replace function public.claim_orders_for_verified_email()
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_email text;
  v_claimed_count integer := 0;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;

  select lower(btrim(u.email))
    into v_email
    from auth.users u
   where u.id = v_user_id
     and u.email_confirmed_at is not null
     and u.email is not null;

  if v_email is null then
    return 0;
  end if;

  with claimed_orders as (
    update public.orders o
       set customer_user_id = v_user_id,
           updated_at = now()
     where o.customer_user_id is null
       and lower(btrim(coalesce(o.customer_email, ''))) = v_email
    returning o.id
  ),
  linked_reviews as (
    update public.customer_reviews r
       set customer_user_id = v_user_id,
           updated_at = now()
     where r.customer_user_id is null
       and r.order_id in (select id from claimed_orders)
    returning r.id
  ),
  audit_rows as (
    insert into public.audit_events(actor_user_id, action, resource_type, resource_id, metadata)
    select v_user_id, 'guest_order_claimed_by_verified_email', 'order', c.id,
           jsonb_build_object('linked_to_account', true, 'method', 'verified_email')
      from claimed_orders c
    returning id
  )
  select count(*)::integer into v_claimed_count from claimed_orders;

  return coalesce(v_claimed_count, 0);
end;
$function$;

revoke all on function public.claim_orders_for_verified_email() from public, anon;
grant execute on function public.claim_orders_for_verified_email() to authenticated;
