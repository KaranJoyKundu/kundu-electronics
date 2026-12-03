-- Owner-only administration and secure Telegram order controls.
-- Only the repository owner's existing email accounts can use the interactive admin role.
create or replace function public.is_store_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.role()) = 'service_role'
    or (
      lower(coalesce((select auth.jwt() ->> 'email'), '')) in (
        'kundu2409056@stud.kuet.ac.bd',
        'kjkundu2006@gmail.com'
      )
      and public.has_store_role(array['admin']::public.admin_role[])
    );
$$;

create or replace function public.is_store_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.role()) = 'service_role'
    or (
      lower(coalesce((select auth.jwt() ->> 'email'), '')) in (
        'kundu2409056@stud.kuet.ac.bd',
        'kjkundu2006@gmail.com'
      )
      and public.has_store_role(array['admin']::public.admin_role[])
    );
$$;

revoke all on function public.is_store_staff() from public;
revoke all on function public.is_store_admin() from public;
grant execute on function public.is_store_staff() to anon, authenticated, service_role;
grant execute on function public.is_store_admin() to anon, authenticated, service_role;

-- The webhook checks Telegram's secret header and the exact owner private chat before
-- invoking these existing transactional functions through the server-only service role.
grant execute on function public.confirm_order_stock(uuid, boolean, text) to service_role;
grant execute on function public.cancel_order_and_release_reservations(uuid, text) to service_role;
grant execute on function public.confirm_cash_on_delivery_order(uuid, text) to service_role;
grant execute on function public.mark_cash_on_delivery_collected(uuid, text) to service_role;
grant execute on function public.update_order_fulfilment_status(uuid, public.fulfilment_status, text) to service_role;
grant execute on function public.verify_manual_payment(uuid, public.payment_event_type, text, text) to service_role;

create table if not exists public.payment_telegram_notifications (
  submission_id uuid primary key references public.payment_submissions(id) on delete cascade,
  status text not null default 'sending' check (status in ('sending', 'sent', 'failed')),
  failure_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.payment_telegram_notifications enable row level security;
revoke all on table public.payment_telegram_notifications from public, anon, authenticated;
grant all on table public.payment_telegram_notifications to service_role;
