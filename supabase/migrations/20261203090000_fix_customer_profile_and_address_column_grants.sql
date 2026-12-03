-- Restore customer write privileges for every customer-editable profile/address field.
-- RLS ownership policies remain the row-level authorization boundary.
grant insert (user_id, full_name, phone, avatar_path),
  update (full_name, phone, avatar_path)
  on public.customer_profiles to authenticated;

grant insert (user_id, label, recipient_name, phone, address_line_1, address_line_2, area, city, postal_code, delivery_zone_id),
  update (label, recipient_name, phone, address_line_1, address_line_2, area, city, postal_code, delivery_zone_id)
  on public.customer_addresses to authenticated;
