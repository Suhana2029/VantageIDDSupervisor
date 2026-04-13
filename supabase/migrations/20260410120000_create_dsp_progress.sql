-- Progress rows per DSP (and optional module / program context).
-- Matches supervisor UI queries in SupervisorDashboard, DSPRoster, DSPDetail.

create table if not exists public.dsp_progress (
  id uuid primary key default gen_random_uuid(),
  dsp_id uuid not null references public.dsp (id) on delete cascade,
  module_id uuid,
  program_id uuid references public.program (id) on delete set null,
  status text not null default 'in_progress',
  score numeric,
  progress_stage integer default 1,
  attempt integer default 1,
  module text,
  started_at timestamptz default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists dsp_progress_dsp_id_idx on public.dsp_progress (dsp_id);
create index if not exists dsp_progress_updated_at_idx on public.dsp_progress (updated_at desc);
create index if not exists dsp_progress_module_id_idx on public.dsp_progress (module_id);

comment on table public.dsp_progress is 'DSP learning progress; module_id optional FK when a modules table exists.';
comment on column public.dsp_progress.module is 'Display label for module (used when not joining on module_id).';

-- Keep updated_at in sync on change
create or replace function public.dsp_progress_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists dsp_progress_set_updated_at on public.dsp_progress;
create trigger dsp_progress_set_updated_at
  before update on public.dsp_progress
  for each row
  execute function public.dsp_progress_set_updated_at();

alter table public.dsp_progress enable row level security;

-- This app uses the Supabase anon key without auth sessions today; allow anon + authenticated.
-- Tighten these policies (e.g. per-user or service role only) before production.
drop policy if exists "dsp_progress_select" on public.dsp_progress;
drop policy if exists "dsp_progress_insert" on public.dsp_progress;
drop policy if exists "dsp_progress_update" on public.dsp_progress;
drop policy if exists "dsp_progress_delete" on public.dsp_progress;

create policy "dsp_progress_select"
  on public.dsp_progress
  for select
  to anon, authenticated
  using (true);

create policy "dsp_progress_insert"
  on public.dsp_progress
  for insert
  to anon, authenticated
  with check (true);

create policy "dsp_progress_update"
  on public.dsp_progress
  for update
  to anon, authenticated
  using (true)
  with check (true);

create policy "dsp_progress_delete"
  on public.dsp_progress
  for delete
  to anon, authenticated
  using (true);
