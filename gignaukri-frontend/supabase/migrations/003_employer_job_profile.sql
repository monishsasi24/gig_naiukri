-- Employer hiring criteria + discovery access for public worker resumes

alter table public.profiles
  add column if not exists employer_job_profile jsonb;

drop policy if exists "profiles_select_public_workers_for_employers" on public.profiles;

-- Authenticated employers may read worker rows that opted into public resume discovery
create policy "profiles_select_public_workers_for_employers"
  on public.profiles for select
  using (
    role = 'worker'
    and coalesce(resume_public, false) = true
    and worker_profile is not null
    and exists (
      select 1 from public.profiles er
      where er.id = auth.uid()
        and er.role = 'employer'
    )
  );
