-- Depends on 0002_create_products.sql and 0003_create_products_feedbacks.sql.
-- One AI-written summary per product, made by the Mastra agent in
-- src/mastra/agents/feedback-summary-agent.ts from the product's feedbacks.
--
-- feedback_count and last_feedback_at record which feedbacks the summary was
-- written from: when the product's current values differ, the summary is out
-- of date and is written again on the next read.
create table public.products_ai_summaries (
  product_id text primary key
    constraint products_ai_summaries_product_id_fkey
    references public.products (id) on delete cascade,
  summary text not null,
  positives text[] not null default '{}',
  negatives text[] not null default '{}',
  feedback_count integer not null check (feedback_count > 0),
  last_feedback_at timestamptz not null,
  model text not null,
  generated_at timestamptz not null default now()
);

-- RLS on with no policies, like the other tables: only the server, with the
-- service role key, reads and writes it.
alter table public.products_ai_summaries enable row level security;

grant select, insert, update, delete on table public.products_ai_summaries to service_role;
