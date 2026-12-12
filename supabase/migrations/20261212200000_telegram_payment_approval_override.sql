-- Owner-only Telegram payment approval override.
-- Only the server-side service role may call this; the webhook separately verifies
-- Telegram's secret token and exact owner chat ID before reaching this RPC.
create or replace function public.verify_manual_payment_from_telegram_override(
  p_submission_id uuid,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_submission public.payment_submissions%rowtype;
  v_order public.orders%rowtype;
begin
  if (select auth.role()) <> 'service_role' then
    raise exception using errcode = '42501', message = 'Service role required';
  end if;
  if p_note is not null and length(p_note) > 500 then
    raise exception using errcode = '22023', message = 'Verification note is too long';
  end if;

  select o.* into v_order
    from public.orders o
    join public.payment_submissions ps on ps.order_id = o.id
   where ps.id = p_submission_id
   for update of o;
  if not found or v_order.order_status not in ('awaiting_payment', 'confirmed')
     or v_order.stock_status not in ('reserved', 'confirmed_untracked') then
    raise exception using errcode = '55000', message = 'Order is not eligible for Telegram payment override';
  end if;

  select * into v_submission from public.payment_submissions ps
   where ps.id = p_submission_id for update;
  if not found or v_submission.status <> 'pending_verification' then
    raise exception using errcode = '55000', message = 'Payment is missing or is no longer pending verification';
  end if;

  update public.payment_submissions
     set status = 'verified',
         verified_by = null,
         verified_at = now(),
         rejection_reason = null
   where id = p_submission_id;

  update public.orders
     set payment_status = 'verified',
         order_status = 'confirmed'
   where id = v_submission.order_id;

  insert into public.payment_events(payment_submission_id, event_type, actor_user_id, note)
  values (p_submission_id, 'verified', null,
    left(coalesce(p_note, 'Payment approved by owner using Telegram override.'), 500));
  insert into public.order_events(order_id, event_type, from_status, to_status, actor_user_id, note)
  values (v_submission.order_id, 'payment_verified',
    v_submission.status::text, 'verified', null,
    left(coalesce(p_note, 'Payment approved by owner using Telegram override.'), 500));
  insert into public.audit_events(actor_user_id, action, resource_type, resource_id, metadata)
  values (null, 'payment_verified_telegram_override', 'payment_submission', p_submission_id,
    jsonb_build_object('order_id', v_submission.order_id, 'amount_bdt', v_submission.amount_bdt, 'method', v_submission.method));
end;
$$;

revoke all on function public.verify_manual_payment_from_telegram_override(uuid, text) from public, anon, authenticated;
grant execute on function public.verify_manual_payment_from_telegram_override(uuid, text) to service_role;
