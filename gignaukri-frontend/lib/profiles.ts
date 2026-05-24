import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { normalizeEmployerJob, type EmployerJobProfile } from "@/lib/employerMatch";

export type UserRole = "worker" | "employer";

export interface PublicWorkerRow {
  id: string;
  full_name: string | null;
  worker_profile: Record<string, unknown> | null;
}

/** Upsert basic auth profile (called on every sign-in / Google OAuth callback). */
export async function upsertAuthProfile(user: User, role: UserRole) {
  const full_name =
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined) ??
    user.email?.split("@")[0] ??
    "User";

  const { error } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      email: user.email ?? "",
      full_name,
      role,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (error) throw error;
}

/** Persist AI-extracted worker profile JSON into `profiles.worker_profile`. */
export async function saveWorkerInterviewProfile(
  userId: string,
  workerProfile: Record<string, unknown>
) {
  const { error } = await supabase.from("profiles").upsert(
    {
      id: userId,
      worker_profile: workerProfile,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (error) throw error;
}

/** Save a single interview Q&A answer to the `interview_answers` table. */
export async function saveInterviewAnswer({
  userId,
  sessionId,
  topic,
  question,
  answer,
}: {
  userId: string;
  sessionId: string;
  topic: string;
  question: string;
  answer: string;
}) {
  const { error } = await supabase.from("interview_answers").insert({
    user_id: userId,
    session_id: sessionId,
    topic,
    question,
    answer,
  });

  if (error) throw error;
}

/** Mark the worker's resume as public so recruiters can view it. */
export async function publishResume(userId: string) {
  // Use upsert so this works even if the row was somehow never created.
  const { error } = await supabase.from("profiles").upsert(
    { id: userId, resume_public: true, updated_at: new Date().toISOString() },
    { onConflict: "id" }
  );

  if (error) throw error;
}

/** Fetch a public resume (profile + answers) for recruiter view. */
export async function fetchPublicResume(userId: string) {
  const [{ data: profile }, { data: answers }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, email, role, worker_profile, resume_public")
      .eq("id", userId)
      .single(),
    supabase
      .from("interview_answers")
      .select("topic, answer, answered_at")
      .eq("user_id", userId)
      .order("answered_at", { ascending: true }),
  ]);

  return { profile, answers: answers ?? [] };
}

export async function fetchEmployerJobProfile(userId: string): Promise<EmployerJobProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("employer_job_profile")
    .eq("id", userId)
    .maybeSingle();

  if (error || data?.employer_job_profile == null) return null;
  return normalizeEmployerJob(data.employer_job_profile);
}

/** Persist employer hiring criteria (JSON). Does not overwrite worker_profile. */
export async function saveEmployerJobProfile(userId: string, job: EmployerJobProfile) {
  const { error } = await supabase
    .from("profiles")
    .update({
      employer_job_profile: job as unknown as Record<string, unknown>,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) throw error;
}

/** Workers with public resumes — readable by employers via RLS policy. */
export async function fetchPublicWorkersForEmployers(): Promise<PublicWorkerRow[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, worker_profile")
    .eq("role", "worker")
    .eq("resume_public", true)
    .not("worker_profile", "is", null);

  if (error) throw error;
  return (data ?? []) as PublicWorkerRow[];
}
