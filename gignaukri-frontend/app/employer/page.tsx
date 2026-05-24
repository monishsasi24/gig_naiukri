"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BriefcaseBusiness,
  Loader2,
  PencilLine,
  Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  computeWorkerJobMatchPercent,
  normalizeEmployerJob,
  type EmployerJobProfile,
} from "@/lib/employerMatch";
import {
  fetchEmployerJobProfile,
  fetchPublicWorkersForEmployers,
  type PublicWorkerRow,
} from "@/lib/profiles";

const EMPTY_JOB: EmployerJobProfile = {
  title: "",
  description: "",
  location: "",
  pay_per_day: 650,
  required_skills: [],
  min_experience_years: 0,
  shift_preference: "Any",
};

export default function EmployerDashboardPage() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [job, setJob] = useState<EmployerJobProfile>(EMPTY_JOB);
  const [workers, setWorkers] = useState<PublicWorkerRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      setLoadError(null);
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          if (!cancelled) router.replace("/auth?type=employer&tab=login");
          return;
        }

        const role = (user.user_metadata?.role as string | undefined) ?? "worker";
        if (role !== "employer") {
          if (!cancelled) router.replace("/worker/dashboard");
          return;
        }

        const saved = await fetchEmployerJobProfile(user.id);
        if (!cancelled && saved) setJob(normalizeEmployerJob(saved));

        const rows = await fetchPublicWorkersForEmployers();
        if (!cancelled) setWorkers(rows);
      } catch (e) {
        if (!cancelled) {
          setLoadError(
            e instanceof Error ? e.message : "Could not load data. Check Supabase policies / migrations."
          );
        }
      } finally {
        if (!cancelled) setAuthReady(true);
      }
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const rankedWorkers = useMemo(() => {
    return workers
      .map((row) => {
        const wp = row.worker_profile ?? {};
        const displayName = String((wp.name as string | undefined) ?? row.full_name ?? "Worker");
        return {
          row,
          displayName,
          matchPct: computeWorkerJobMatchPercent(job, wp),
          preferred_role: String(wp.preferred_role ?? "—"),
          location: String(wp.location ?? "—"),
          exp: Number(wp.experience_years ?? 0),
          skills: Array.isArray(wp.skills) ? wp.skills.map(String) : [],
        };
      })
      .sort((a, b) => b.matchPct - a.matchPct);
  }, [workers, job]);

  const matchTone = (pct: number) => {
    if (pct >= 78) return "bg-emerald-50 text-emerald-900 border-emerald-200";
    if (pct >= 55) return "bg-blue-50 text-blue-900 border-blue-200";
    if (pct >= 40) return "bg-amber-50 text-amber-900 border-amber-200";
    return "bg-slate-100 text-slate-700 border-slate-200";
  };

  const hiringIncomplete = !job.title.trim();

  if (!authReady) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center bg-gradient-to-b from-violet-50/80 to-white text-slate-600">
        <Loader2 className="h-9 w-9 animate-spin text-violet-600" aria-hidden />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-violet-50/70 via-white to-slate-50 text-slate-900">
      <div className="border-b border-violet-100 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 px-4 py-10 text-white sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
              <BriefcaseBusiness className="h-3.5 w-3.5" />
              Employer dashboard
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Worker profiles</h1>
            <p className="mt-2 max-w-2xl text-sm text-violet-100">
              Published gig-worker résumés matched against your hiring criteria. Use{" "}
              <strong className="text-white">Browse profiles</strong> in the nav or edit your job description anytime.
            </p>
          </div>
          <Link
            href="/employer/profile"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-violet-800 shadow-md transition hover:bg-violet-50"
          >
            <PencilLine className="h-4 w-4" />
            {hiringIncomplete ? "Describe your job opening" : "Edit hiring profile"}
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
        {hiringIncomplete ? (
          <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-950 shadow-sm">
            <strong className="font-semibold">Finish your hiring profile</strong> so match percentages reflect your real
            opening.{" "}
            <Link href="/employer/profile" className="font-semibold underline underline-offset-2 hover:text-amber-900">
              Answer the employer questionnaire
            </Link>{" "}
            — it is not the worker AI interview.
          </div>
        ) : (
          <div className="mb-8 rounded-2xl border border-violet-100 bg-white px-4 py-4 shadow-sm sm:flex sm:items-center sm:justify-between sm:gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-violet-600">Active hiring criteria</p>
              <p className="text-lg font-semibold text-slate-900">{job.title}</p>
              <p className="text-sm text-slate-600">{job.location || "Location not set"} · ₹{job.pay_per_day}/day</p>
            </div>
            <Link
              href="/employer/profile"
              className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-violet-700 hover:text-violet-600 sm:mt-0"
            >
              <PencilLine className="h-4 w-4" />
              Update criteria
            </Link>
          </div>
        )}

        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-slate-900">
              <Users className="h-7 w-7 text-violet-600" />
              <h2 className="text-xl font-bold">Matched workers</h2>
            </div>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Only workers who completed onboarding and published a public resume appear here. Percentages compare their
              profile to your saved hiring description.
            </p>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm">
            {workers.length} visible
          </span>
        </div>

        {loadError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{loadError}</div>
        ) : null}

        {rankedWorkers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
            <Users className="mx-auto h-12 w-12 text-slate-300" />
            <p className="mt-4 font-semibold text-slate-800">No published worker profiles yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              When workers finish their profile and share their resume publicly, they will appear here with a fit score.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {rankedWorkers.map(({ row, displayName, matchPct, preferred_role, location, exp, skills }) => (
              <li key={row.id}>
                <article className="h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-violet-200 hover:shadow-md">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">{displayName}</h3>
                      <p className="text-sm font-medium text-violet-700">{preferred_role}</p>
                    </div>
                    <span className={`rounded-full border px-3 py-1 text-sm font-bold tabular-nums ${matchTone(matchPct)}`}>
                      {matchPct}% match
                    </span>
                  </div>

                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-slate-500">Location</dt>
                      <dd className="font-medium text-slate-900">{location}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-slate-500">Experience</dt>
                      <dd className="font-medium text-slate-900">{exp} yrs</dd>
                    </div>
                  </dl>

                  {skills.length ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {skills.slice(0, 8).map((s) => (
                        <span
                          key={s}
                          className="rounded-full border border-violet-100 bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-900"
                        >
                          {s}
                        </span>
                      ))}
                      {skills.length > 8 ? (
                        <span className="text-xs text-slate-500">+{skills.length - 8}</span>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <Link
                      href={`/resume/${row.id}`}
                      className="inline-flex rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                      target="_blank"
                      rel="noreferrer"
                    >
                      View full resume
                    </Link>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
