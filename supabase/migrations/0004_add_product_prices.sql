-- Products imported from the Amazon deals page (scripts/sync-amazon-deals.ts).
-- Products created through POST /api/v1/products keep these columns null.

-- Amazon's product code. Unique so each product is stored once and every sync
-- updates its price instead of inserting it again. Nulls do not collide, so
-- products without an ASIN are unaffected.
alter table public.products
  add column asin text,
  add column price numeric(12, 2),
  add column original_price numeric(12, 2),
  add column price_updated_at timestamptz,
  add constraint products_asin_key unique (asin),
  add constraint products_price_check check (price is null or price >= 0),
  add constraint products_original_price_check
    check (original_price is null or original_price >= 0);
