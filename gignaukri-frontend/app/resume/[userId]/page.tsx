"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  BriefcaseBusiness,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Star,
  User,
  Wallet,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { publishResume } from "@/lib/profiles";

interface WorkerProfile {
  name: string;
  skills: string[];
  experience_years: number;
  preferred_role: string;
  location: string;
  availability: string;
  education?: string;
  languages?: string[];
  salary_expectation?: string;
  previous_employers?: string;
}

interface ProfileRow {
  full_name: string;
  email: string;
  role: string;
  worker_profile: WorkerProfile | null;
  resume_public?: boolean;
  [key: string]: unknown;
}

interface AnswerRow {
  topic: string;
  answer: string;
  answered_at: string;
}

const TOPIC_ICONS: Record<string, React.ReactNode> = {
  "Personal Info": <User className="h-4 w-4" />,
  "Primary Skills": <Star className="h-4 w-4" />,
  "Years of Experience": <BriefcaseBusiness className="h-4 w-4" />,
  "Previous Employers": <BriefcaseBusiness className="h-4 w-4" />,
  "Education Level": <GraduationCap className="h-4 w-4" />,
  "Preferred Work Type": <CheckCircle2 className="h-4 w-4" />,
  "Location & Commute": <MapPin className="h-4 w-4" />,
  "Availability & Timing": <Clock className="h-4 w-4" />,
  "Languages Spoken": <MessageCircle className="h-4 w-4" />,
  "Salary Expectations": <Wallet className="h-4 w-4" />,
};

type LoadState = "loading" | "not_found" | "private" | "ready";

export default function ResumePublicPage() {
  const { userId } = useParams<{ userId: string }>();
  const [state, setState] = useState<LoadState>("loading");
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [answers, setAnswers] = useState<AnswerRow[]>([]);
  const [isOwner, setIsOwner] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishDone, setPublishDone] = useState(false);

  useEffect(() => {
    if (!userId) return;
    const load = async () => {
      // Determine if the viewer is the profile owner
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      const ownerViewing = currentUser?.id === userId;
      setIsOwner(ownerViewing);

      // select("*") avoids column-not-found errors when migrations aren't applied yet
      const [{ data: profileData, error: profileErr }, { data: answersData }] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("*")
            .eq("id", userId)
            .maybeSingle(),
          supabase
            .from("interview_answers")
            .select("topic, answer, answered_at")
            .eq("user_id", userId)
            .order("answered_at", { ascending: true }),
        ]);

      if (profileErr) {
        console.error("[resume page] profile fetch error:", profileErr.message);
      }

      if (!profileData) { setState("not_found"); return; }

      // Owners can always preview their own resume
      const isPublic = Boolean(profileData.resume_public);
      if (!isPublic && !ownerViewing) { setState("private"); return; }

      setProfile(profileData as unknown as ProfileRow);
      setAnswers((answersData ?? []) as unknown as AnswerRow[]);
      setState("ready");
    };
    void load();
  }, [userId]);

  const handlePublish = async () => {
    if (!userId) return;
    setPublishing(true);
    try {
      await publishResume(userId);
      setPublishDone(true);
      if (profile) setProfile({ ...profile, resume_public: true });
    } finally {
      setPublishing(false);
    }
  };

  if (state === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </main>
    );
  }

  if (state === "not_found") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-700">
        <p className="text-4xl font-bold text-slate-300">404</p>
        <p className="text-lg font-medium">Resume not found.</p>
        <p className="text-sm text-slate-500">This link may be invalid or the worker deleted their profile.</p>
        <a href="/worker/profile" className="mt-2 text-sm font-medium text-blue-600 hover:underline">
          Build your profile →
        </a>
      </main>
    );
  }

  if (state === "private") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-700">
        <Lock className="h-10 w-10 text-slate-300" />
        <p className="text-lg font-medium">This resume is private.</p>
        <p className="text-sm text-slate-500">The worker has not shared their resume publicly yet.</p>
      </main>
    );
  }

  const wp = profile?.worker_profile;
  const name = wp?.name ?? profile?.full_name ?? "Worker";
  const role = wp?.preferred_role ?? "Gig Worker";
  const initials = name.split(" ").slice(0, 2).map((s) => s[0]).join("").toUpperCase();
  const isPublic = Boolean(profile?.resume_public);

  return (
    <main className="min-h-screen bg-gradient-to-b from-sky-50 to-white px-4 py-10 text-slate-900 sm:px-6">
      <div className="mx-auto w-full max-w-3xl space-y-6">

        {/* ── Owner-only visibility banner ── */}
        {isOwner && (
          <div className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
            isPublic
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}>
            <span className="flex items-center gap-2">
              {isPublic
                ? <><Eye className="h-4 w-4" /> Your resume is <strong>public</strong> — recruiters can find you.</>
                : <><EyeOff className="h-4 w-4" /> Your resume is <strong>private</strong>. Publish it so recruiters can see it.</>
              }
            </span>
            {!isPublic && !publishDone && (
              <button
                type="button"
                onClick={() => void handlePublish()}
                disabled={publishing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-60"
              >
                {publishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {publishing ? "Publishing…" : "Publish now"}
              </button>
            )}
            {publishDone && <span className="font-semibold">Published!</span>}
          </div>
        )}

        {/* ── Header card ── */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-24 bg-gradient-to-r from-blue-600 via-blue-500 to-teal-500" />
          <div className="px-6 pb-6">
            <div className="-mt-10 flex items-end justify-between gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white text-2xl font-bold text-blue-700 shadow-lg ring-4 ring-white">
                {initials}
              </div>
              <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified via GigNaukri
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold text-slate-900">{name}</h1>
            <p className="mt-0.5 text-base font-medium text-blue-700">{role}</p>

            <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-600">
              {wp?.location ? (
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {wp.location}
                </span>
              ) : null}
              {wp?.availability ? (
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-slate-400" />
                  {wp.availability}
                </span>
              ) : null}
              {wp?.salary_expectation ? (
                <span className="flex items-center gap-1.5">
                  <Wallet className="h-4 w-4 text-slate-400" />
                  {wp.salary_expectation}
                </span>
              ) : null}
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* ── Left column ── */}
          <div className="space-y-5 lg:col-span-1">

            {wp?.skills?.length ? (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                  <Star className="h-4 w-4 text-amber-500" />
                  Skills
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {wp.skills.map((skill) => (
                    <span key={skill} className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800">
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                <BriefcaseBusiness className="h-4 w-4 text-purple-500" />
                Details
              </h2>
              <dl className="space-y-3 text-sm">
                {wp?.experience_years !== undefined ? (
                  <div>
                    <dt className="text-xs text-slate-500">Experience</dt>
                    <dd className="font-medium text-slate-900">{wp.experience_years} years</dd>
                  </div>
                ) : null}
                {wp?.education ? (
                  <div>
                    <dt className="text-xs text-slate-500">Education</dt>
                    <dd className="font-medium text-slate-900">{wp.education}</dd>
                  </div>
                ) : null}
                {wp?.languages?.length ? (
                  <div>
                    <dt className="text-xs text-slate-500">Languages</dt>
                    <dd className="font-medium text-slate-900">{wp.languages.join(", ")}</dd>
                  </div>
                ) : null}
                {wp?.previous_employers ? (
                  <div>
                    <dt className="text-xs text-slate-500">Previous Employer</dt>
                    <dd className="font-medium text-slate-900">{wp.previous_employers}</dd>
                  </div>
                ) : null}
              </dl>
            </section>

            {/* Recruiter contact CTA */}
            <section className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-600 to-teal-600 p-5 text-white shadow-sm">
              <h2 className="text-sm font-semibold">Interested in hiring?</h2>
              <p className="mt-1 text-xs text-blue-100">
                This worker is actively seeking gig opportunities. Contact them through GigNaukri.
              </p>
              <a
                href="/"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-white/40 bg-white/15 px-4 py-2.5 text-sm font-semibold backdrop-blur transition hover:bg-white/25"
              >
                <Phone className="h-4 w-4" />
                Connect via GigNaukri
              </a>
            </section>
          </div>

          {/* ── Right column: Interview answers ── */}
          <div className="space-y-4 lg:col-span-2">
            <h2 className="text-lg font-semibold text-slate-900">Profile highlights</h2>
            <p className="text-sm text-slate-500">Structured details from their GigNaukri profile.</p>

            {answers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
                No answers recorded yet.
              </div>
            ) : (
              answers.map((ans, i) => (
                <article
                  key={`${ans.topic}-${i}`}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-600">
                    {TOPIC_ICONS[ans.topic] ?? <CheckCircle2 className="h-4 w-4" />}
                    {ans.topic}
                  </div>
                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 border border-slate-100">
                    {ans.answer}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>

        <footer className="pt-4 text-center text-xs text-slate-400">
          Profile powered by <span className="font-semibold text-slate-600">GigNaukri</span> · DPDP Act Compliant
        </footer>
      </div>
    </main>
  );
}
