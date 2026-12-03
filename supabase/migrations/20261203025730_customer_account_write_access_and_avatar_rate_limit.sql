-- Allow customers to save the profile/address fields used by the account UI.
-- Row ownership remains enforced by the existing customer_profiles and customer_addresses RLS policies.
grant insert (user_id, full_name, phone, avatar_path)
  on public.customer_profiles to authenticated;
grant update (full_name, phone, avatar_path)
  on public.customer_profiles to authenticated;

grant insert (
  user_id, label, recipient_name, phone, address_line_1, address_line_2,
  area, city, postal_code, delivery_zone_id
) on public.customer_addresses to authenticated;
grant update (
  label, recipient_name, phone, address_line_1, address_line_2,
  area, city, postal_code, delivery_zone_id
) on public.customer_addresses to authenticated;

-- Avatar uploads use a user-scoped rate limit. The caller cannot choose the
-- identifier or scope: this function derives the identifier from auth.uid().
create or replace function public.consume_customer_avatar_rate_limit(
  p_window_seconds integer,
  p_max_requests integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_identifier_hash text;
  v_now timestamptz := now();
  v_count integer;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Sign in required';
  end if;

  if p_window_seconds not between 1 and 86400
     or p_max_requests not between 1 and 100 then
    raise exception using errcode = '22023', message = 'Invalid rate-limit parameters';
  end if;

  v_identifier_hash := encode(
    extensions.digest(convert_to(v_user_id::text, 'UTF8'), 'sha256'),
    'hex'
  );

  insert into public.rate_limit_windows(scope, identifier_hash, window_started_at, request_count)
  values ('customer-avatar-upload', v_identifier_hash, v_now, 1)
  on conflict (scope, identifier_hash) do update
    set window_started_at = case
          when public.rate_limit_windows.window_started_at
               + make_interval(secs => p_window_seconds) <= v_now
          then v_now else public.rate_limit_windows.window_started_at end,
        request_count = case
          when public.rate_limit_windows.window_started_at
               + make_interval(secs => p_window_seconds) <= v_now
          then 1 else public.rate_limit_windows.request_count + 1 end,
        updated_at = v_now
  returning request_count into v_count;

  return v_count <= p_max_requests;
end;
$$;

revoke all on function public.consume_customer_avatar_rate_limit(integer, integer)
  from public, anon, service_role;
grant execute on function public.consume_customer_avatar_rate_limit(integer, integer)
  to authenticated;

comment on function public.consume_customer_avatar_rate_limit(integer, integer)
  is 'Rate limits customer avatar uploads using a SHA-256 hash of the authenticated user id.';
