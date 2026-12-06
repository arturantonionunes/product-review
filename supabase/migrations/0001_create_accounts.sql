create table public.accounts (
  id text primary key,
  first_name text not null,
  last_name text not null,
  email text not null unique,
  password_hash text not null,
  salt text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS on with no policies: the anon/publishable key cannot read or write this
-- table through the Data API. The server uses the service role key, which
-- bypasses RLS.
alter table public.accounts enable row level security;

-- The Data API only reaches tables the role has been granted. Only the
-- server role gets access; anon and authenticated get none.
grant select, insert, update, delete on table public.accounts to service_role;
