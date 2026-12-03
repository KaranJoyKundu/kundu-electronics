update public.delivery_zones
set name = case
      when code = 'urgent-30m-1h' then 'Fast delivery · 1–2 hours'
      when code = 'standard-12h-1d' then 'Standard delivery · 12–24 hours'
      else name
    end,
    coverage_description = case
      when code = 'urgent-30m-1h' then 'Expected delivery: 1–2 hours. Fast delivery charge ৳50. The shop confirms address and availability.'
      when code = 'standard-12h-1d' then 'Expected delivery: 12–24 hours. Free delivery (৳0). The shop confirms address and availability.'
      else coverage_description
    end,
    updated_at = now()
where code in ('urgent-30m-1h', 'standard-12h-1d');