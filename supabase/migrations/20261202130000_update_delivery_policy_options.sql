-- Owner-approved delivery policy: Fast ৳50 (1–2 hours), Standard free (12–24 hours).
-- Keep existing zone codes so saved addresses and historical orders remain valid.
UPDATE public.delivery_zones
SET name='Fast delivery · 1–2 hours',
    coverage_description='৳50. Estimated delivery within 1–2 hours after order confirmation in eligible areas; subject to address, stock and delivery-capacity confirmation.',
    delivery_charge_bdt=50,
    is_enabled=true,
    updated_at=now()
WHERE code='urgent-30m-1h';

UPDATE public.delivery_zones
SET name='Standard delivery · 12–24 hours',
    coverage_description='Free delivery (৳0). Estimated delivery within 12–24 hours after order confirmation in eligible areas; subject to address and stock confirmation.',
    delivery_charge_bdt=0,
    is_enabled=true,
    updated_at=now()
WHERE code='standard-12h-1d';
