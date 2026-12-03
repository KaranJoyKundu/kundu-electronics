-- Remove direct anon grants left by earlier role-helper grants.
revoke execute on function public.is_store_admin() from anon;
revoke execute on function public.is_store_staff() from anon;
