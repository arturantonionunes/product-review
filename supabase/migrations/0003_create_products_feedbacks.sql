-- Depends on 0001_create_accounts.sql and 0002_create_products.sql.
-- A person may leave several feedbacks on the same product, so there is no
-- unique (product_id, created_by) constraint.
create table public.products_feedbacks (
  id text primary key,
  score integer not null check (score between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now(),
  -- Constraint names are spelled out because the API embeds the author with
  -- the PostgREST hint `accounts!products_feedbacks_created_by_fkey`.
  created_by text not null
    constraint products_feedbacks_created_by_fkey
    references public.accounts (id),
  product_id text not null
    constraint products_feedbacks_product_id_fkey
    references public.products (id) on delete cascade
);

-- Serves "all feedbacks of a product, newest first".
create index products_feedbacks_product_created_idx
  on public.products_feedbacks (product_id, created_at desc);

-- RLS on with no policies: the anon/publishable key cannot read or write this
-- table through the Data API. The server uses the service role key, which
-- bypasses RLS.
alter table public.products_feedbacks enable row level security;

-- Only the server role gets access; anon and authenticated get none.
grant select, insert, update, delete on table public.products_feedbacks to service_role;
