"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  normalizeEmployerJob,
  parseSkillsInput,
  type EmployerJobProfile,
} from "@/lib/employerMatch";
import { fetchEmployerJobProfile, saveEmployerJobProfile } from "@/lib/profiles";

const SHIFT_OPTIONS = ["Any", "Full-time", "Part-time", "Flexible"] as const;

const EMPTY: EmployerJobProfile = {
  title: "",
  description: "",
  location: "",
  pay_per_day: 650,
  required_skills: [],
  min_experience_years: 0,
  shift_preference: "Any",
};

export default function EmployerHiringProfilePage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [job, setJob] = useState<EmployerJobProfile>(EMPTY);
  const [skillsDraft, setSkillsDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          router.replace("/auth?type=employer&tab=login");
          return;
        }
        const role = (user.user_metadata?.role as string | undefined) ?? "worker";
        if (role !== "employer") {
          router.replace("/worker/dashboard");
          return;
        }
        if (!cancelled) setUserId(user.id);

        const saved = await fetchEmployerJobProfile(user.id);
        if (!cancelled && saved) {
          setJob(saved);
          setSkillsDraft(saved.required_skills.join(", "));
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load profile.");
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const stepsMeta = [
    {
      title: "Role you’re hiring for",
      subtitle: "Not your company name — the position workers will apply to.",
      body: (
        <label className="block">
          <span className="sr-only">Job title</span>
          <input
            autoFocus
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 outline-none ring-violet-500/0 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
            placeholder="e.g. Warehouse picker, Night security, Delivery partner"
            value={job.title}
            onChange={(e) => setJob({ ...job, title: e.target.value })}
          />
        </label>
      ),
      canNext: () => job.title.trim().length > 1,
    },
    {
      title: "Where will they work?",
      subtitle: "City, neighbourhood, or site helps match commute and availability.",
      body: (
        <label className="block">
          <span className="sr-only">Location</span>
          <input
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
            placeholder="e.g. Whitefield, Bengaluru"
            value={job.location}
            onChange={(e) => setJob({ ...job, location: e.target.value })}
          />
        </label>
      ),
      canNext: () => true,
    },
    {
      title: "Describe the job",
      subtitle: "Shift pattern, physical demands, tools or uniform, and what success looks like.",
      body: (
        <label className="block">
          <span className="sr-only">Job description</span>
          <textarea
            className="mt-2 min-h-[140px] w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
            placeholder="Write in plain language — this is only used to match you with workers, not the worker AI interview."
            value={job.description}
            onChange={(e) => setJob({ ...job, description: e.target.value })}
          />
        </label>
      ),
      canNext: () => true,
    },
    {
      title: "Must-have skills",
      subtitle: "Comma-separated: languages, licences, tools, or certifications.",
      body: (
        <label className="block">
          <span className="sr-only">Skills</span>
          <textarea
            className="mt-2 min-h-[100px] w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
            placeholder="e.g. Hindi & English, forklift licence, smartphone, night shift"
            value={skillsDraft}
            onChange={(e) => setSkillsDraft(e.target.value)}
          />
        </label>
      ),
      canNext: () => true,
    },
    {
      title: "Pay & expectations",
      subtitle: "Workers compare this to their salary expectation when we score fit.",
      body: (
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            Pay per day (₹)
            <input
              type="number"
              min={0}
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-900 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
              value={job.pay_per_day}
              onChange={(e) => setJob({ ...job, pay_per_day: Number(e.target.value) || 0 })}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Minimum experience (years)
            <input
              type="number"
              min={0}
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-900 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
              value={job.min_experience_years}
              onChange={(e) =>
                setJob({ ...job, min_experience_years: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </label>
          <label className="col-span-full block text-sm font-medium text-slate-700">
            Preferred shift for this role
            <select
              className="mt-1 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
              value={job.shift_preference}
              onChange={(e) => setJob({ ...job, shift_preference: e.target.value })}
            >
              {SHIFT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        </div>
      ),
      canNext: () => true,
    },
  ];

  const finish = async () => {
    if (!userId) return;
    setSaving(true);
    setError(null);
    try {
      const payload = normalizeEmployerJob({
        ...job,
        required_skills: parseSkillsInput(skillsDraft),
      });
      await saveEmployerJobProfile(userId, payload);
      router.push("/employer");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  if (!ready) {
    return (
      <main className="flex min-h-[40vh] items-center justify-center bg-violet-50/50">
        <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
      </main>
    );
  }

  const meta = stepsMeta[step];
  const progress = Math.round(((step + 1) / stepsMeta.length) * 100);

  return (
    <main className="min-h-screen bg-gradient-to-b from-violet-50 via-white to-slate-50 text-slate-900">
      <div className="mx-auto max-w-lg px-4 py-8 sm:py-12">
        <Link
          href="/employer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-700 hover:text-violet-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>

        <div className="mt-6 flex items-center gap-2 text-violet-700">
          <Building2 className="h-8 w-8 shrink-0" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-violet-600">Employer setup</p>
            <h1 className="text-2xl font-bold text-slate-900">Describe your opening</h1>
          </div>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Short questionnaire about <strong>your job</strong> — not the worker résumé chat. Answers power match scores on
          your dashboard.
        </p>

        <div className="mt-6 h-2 overflow-hidden rounded-full bg-violet-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-600 to-indigo-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Step {step + 1} of {stepsMeta.length}
        </p>

        <div className="mt-8 rounded-2xl border border-violet-100 bg-white p-6 shadow-sm">
          <BriefcaseBusiness className="h-5 w-5 text-violet-600" />
          <h2 className="mt-3 text-xl font-semibold text-slate-900">{meta.title}</h2>
          <p className="mt-1 text-sm text-slate-600">{meta.subtitle}</p>
          <div className="mt-5">{meta.body}</div>

          {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-35"
            >
              Back
            </button>
            {step < stepsMeta.length - 1 ? (
              <button
                type="button"
                disabled={!meta.canNext()}
                onClick={() => meta.canNext() && setStep((s) => s + 1)}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-500 disabled:opacity-40"
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving || !job.title.trim()}
                onClick={finish}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-40"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Save & view profiles
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
