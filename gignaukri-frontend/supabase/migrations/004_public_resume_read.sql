-- Allow anyone (including unauthenticated visitors) to read worker profiles
-- that have been explicitly published (resume_public = true).
-- This is required for the /resume/[userId] public page to work for recruiters.

drop policy if exists "profiles_select_public_resumes" on public.profiles;

create policy "profiles_select_public_resumes"
  on public.profiles for select
  using (
    coalesce(resume_public, false) = true
    and role = 'worker'
    and worker_profile is not null
  );
