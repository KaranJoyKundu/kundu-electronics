alter table public.order_telegram_notifications
  add column if not exists telegram_message_id bigint;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.order_telegram_notifications'::regclass
      and conname = 'order_telegram_notifications_message_id_positive'
  ) then
    alter table public.order_telegram_notifications
      add constraint order_telegram_notifications_message_id_positive
      check (telegram_message_id is null or telegram_message_id > 0);
  end if;
end;
$$;
