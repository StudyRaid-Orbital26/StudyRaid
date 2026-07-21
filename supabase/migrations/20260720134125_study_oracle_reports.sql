create table if not exists public.study_insight_reports (
  user_id uuid primary key references auth.users(id) on delete cascade,
  report jsonb not null,
  source_signature text not null,
  generated_at timestamptz not null,
  valid_until timestamptz not null,
  model_provider text not null default 'gemini',
  model_name text,
  prompt_version integer not null default 1,
  updated_at timestamptz not null default now(),
  constraint study_insight_reports_report_object_check
    check (jsonb_typeof(report) = 'object'),
  constraint study_insight_reports_validity_check
    check (valid_until >= generated_at),
  constraint study_insight_reports_provider_check
    check (model_provider in ('gemini', 'none')),
  constraint study_insight_reports_prompt_version_check
    check (prompt_version > 0)
);

alter table public.study_insight_reports enable row level security;

revoke all on table public.study_insight_reports from anon;
grant select, insert, update on table public.study_insight_reports to authenticated;

drop policy if exists "Users can view their own insight report" on public.study_insight_reports;
create policy "Users can view their own insight report"
on public.study_insight_reports
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own insight report" on public.study_insight_reports;
create policy "Users can create their own insight report"
on public.study_insight_reports
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own insight report" on public.study_insight_reports;
create policy "Users can update their own insight report"
on public.study_insight_reports
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
