-- Run this in Supabase SQL Editor after 001_profiles.sql

-- 1. Add resume_public flag to profiles
alter table public.profiles
  add column if not exists resume_public boolean default false;

-- 2. Answers table — one row per Q&A pair per session
create table if not exists public.interview_answers (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  session_id   text not null,
  topic        text not null,
  question     text not null,
  answer       text not null,
  answered_at  timestamptz default now()
);

alter table public.interview_answers enable row level security;

-- Owner can read/write their own answers
create policy "answers_select_own" on public.interview_answers
  for select using (auth.uid() = user_id);

create policy "answers_insert_own" on public.interview_answers
  for insert with check (auth.uid() = user_id);

-- Anyone can read answers for profiles that the worker has made public
create policy "answers_select_public" on public.interview_answers
  for select using (
    exists (
      select 1 from public.profiles
      where profiles.id = interview_answers.user_id
        and profiles.resume_public = true
    )
  );

-- Index for fast per-user lookups
create index if not exists interview_answers_user_id_idx on public.interview_answers (user_id);
