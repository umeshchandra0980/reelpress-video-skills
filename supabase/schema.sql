-- ReelPress Path A Schema (Supabase Free Tier)
-- Run in Supabase Dashboard -> SQL Editor

create table if not exists public.render_jobs (
  id text primary key,
  email text not null default 'family-guest@local',
  file_name text,
  raw_storage_path text,
  output_storage_path text,
  output_url text,
  footage_url text,
  style_id text not null default 'swiss-grid',
  caption_id text not null default 'cap-chest-clean',
  grade_id text not null default 'bright-lift',
  lift_pct integer not null default 18 check (lift_pct between 0 and 40),
  aspect text not null default '9:16 (1080×1920)',
  fps text not null default '30 fps',
  reference_prompt text,
  language text not null default 'English',
  tier text not null default 'free-preview' check (tier in ('free-preview', 'paid')),
  status text not null default 'queued-family-beta'
    check (status in ('queued-family-beta', 'queued', 'rendering', 'done', 'failed', 'awaiting-payment')),
  progress_note text,
  error_message text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- If you already created render_jobs from the old VERCEL_SETUP.md, run these safe alters:
alter table public.render_jobs add column if not exists file_name text;
alter table public.render_jobs add column if not exists raw_storage_path text;
alter table public.render_jobs add column if not exists output_storage_path text;
alter table public.render_jobs add column if not exists output_url text;
alter table public.render_jobs add column if not exists lift_pct integer not null default 18;
alter table public.render_jobs add column if not exists aspect text not null default '9:16 (1080×1920)';
alter table public.render_jobs add column if not exists fps text not null default '30 fps';
alter table public.render_jobs add column if not exists reference_prompt text;
alter table public.render_jobs add column if not exists progress_note text;
alter table public.render_jobs add column if not exists error_message text;
alter table public.render_jobs add column if not exists updated_at timestamptz not null default now();

-- Remove old 1-per-email unique index so FREE_PREVIEW_LIMIT env var (default 5 in beta, 1 in prod) controls quota.
drop index if exists public.one_free_preview_per_email;

-- Fast polling & quota indexes
create index if not exists idx_render_jobs_status_created
  on public.render_jobs (status, created_at asc);
create index if not exists idx_render_jobs_email_tier
  on public.render_jobs (email, tier);

-- Keep updated_at fresh automatically
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_render_jobs_updated_at on public.render_jobs;
create trigger trg_render_jobs_updated_at
  before update on public.render_jobs
  for each row execute function public.set_updated_at();

-- Lock down direct browser access (only Vercel /api/* and worker.mjs using service_role can read/write)
alter table public.render_jobs enable row level security;

-- Create PRIVATE storage buckets for raw uploads and rendered outputs (safe to re-run)
insert into storage.buckets (id, name, public, file_size_limit)
values
  ('raw-uploads', 'raw-uploads', false, 52428800),
  ('rendered-outputs', 'rendered-outputs', false, 104857600)
on conflict (id) do nothing;
