create table public.products (
  id text primary key,
  name text not null,
  description text,
  image_url text not null,
  external_link text not null,
  score boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Matches the keyset pagination of GET /api/v1/products
-- (order by created_at desc, id desc).
create index products_created_at_id_idx
  on public.products (created_at desc, id desc);

-- RLS on with no policies: the anon/publishable key cannot read or write this
-- table through the Data API. The server uses the service role key, which
-- bypasses RLS.
alter table public.products enable row level security;

-- The Data API only reaches tables the role has been granted. Only the
-- server role gets access; anon and authenticated get none.
grant select, insert, update, delete on table public.products to service_role;
