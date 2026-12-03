-- Role lookup is only needed by signed-in RLS and server authorization.
revoke execute on function public.has_store_role(public.admin_role[]) from anon;
grant execute on function public.has_store_role(public.admin_role[]) to authenticated, service_role;
