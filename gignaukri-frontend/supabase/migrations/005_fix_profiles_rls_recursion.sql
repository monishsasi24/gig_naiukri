-- Fix infinite recursion in profiles RLS policy.
--
-- The policy added in 003 contained a self-referencing subquery:
--   exists (select 1 from public.profiles er where er.id = auth.uid() ...)
-- When Postgres evaluates a policy on `profiles`, the subquery queries `profiles`
-- again, re-evaluating the same policy → infinite loop.
--
-- Fix: replace the subquery with a SECURITY DEFINER function that reads the
-- caller's role from profiles while bypassing RLS (runs as the owner, not the
-- calling user), eliminating the recursive policy evaluation.

-- 1. Helper function – runs as the DB owner so it bypasses RLS
create or replace function public.get_auth_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

-- 2. Re-create the employer policy using the function instead of a subquery
drop policy if exists "profiles_select_public_workers_for_employers" on public.profiles;

create policy "profiles_select_public_workers_for_employers"
  on public.profiles for select
  using (
    role = 'worker'
    and coalesce(resume_public, false) = true
    and worker_profile is not null
    and public.get_auth_user_role() = 'employer'
  );
