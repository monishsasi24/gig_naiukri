"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BriefcaseBusiness, CheckCircle2, Globe2, Loader2, Sparkles, UserRound } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const router = useRouter();
  // null = not logged in, string = role, "loading" = checking
  const [role, setRole] = useState<"loading" | "worker" | "employer" | null>("loading");

  useEffect(() => {
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) { setRole(null); return; }
      const r = session.user.user_metadata?.role as string | undefined;
      setRole(r === "employer" ? "employer" : "worker");
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session?.user) { setRole(null); return; }
      const r = session.user.user_metadata?.role as string | undefined;
      setRole(r === "employer" ? "employer" : "worker");
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const handleWorker = () => {
    if (role === "loading") return;
    if (role === "worker") router.push("/worker/dashboard");
    else if (role === "employer") router.push("/employer");
    else router.push("/auth?type=worker");
  };

  const handleEmployer = () => {
    if (role === "loading") return;
    if (role === "employer") router.push("/employer");
    else if (role === "worker") router.push("/worker/dashboard");
    else router.push("/auth?type=employer");
  };

  const workerFeatures = ["AI Resume Builder", "Smart Job Matching", "Legal Protection"];
  const employerFeatures = ["Verified Talent Pool", "Compliance Dashboard", "Semantic Matching"];
  const stats = [
    "23.5M+ Gig Workers by 2030",
    "DPDP Act Compliant",
    "AI-Powered Matching",
    "Karnataka Gig Bill Ready",
  ];
  const platformFeatures = [
    { emoji: "🤖", title: "AI Guided Interview", description: "Complete onboarding in under 3 minutes" },
    { emoji: "🎯", title: "Semantic Job Matching", description: "See your % profile match for every job" },
    { emoji: "✅", title: "Legal Compliance", description: "Built for DPDP Act & Karnataka Gig Bill" },
    { emoji: "📄", title: "Auto Resume Builder", description: "AI generates your professional profile" },
    { emoji: "🔒", title: "Verified Identity", description: "Background and ID verification built-in" },
    { emoji: "💬", title: "AI Career Guide", description: "24/7 chatbot for career guidance" },
  ];

  const isLoading = role === "loading";
  const loggedInLabel =
    role === "worker"
      ? "Go to Dashboard →"
      : role === "employer"
      ? "Go to Hiring Hub →"
      : null;

  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-b from-sky-50 via-white to-cyan-50/60 text-slate-900">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(59,130,246,0.18),transparent_40%),radial-gradient(circle_at_80%_15%,rgba(168,85,247,0.14),transparent_38%),radial-gradient(circle_at_50%_85%,rgba(45,212,191,0.16),transparent_42%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.95)_0%,rgba(224,242,254,0.7)_45%,rgba(237,233,254,0.5)_70%,rgba(240,253,250,0.85)_100%)]"
        aria-hidden
      />

      <section className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-center px-6 py-16 lg:px-10">
        <div className="mx-auto max-w-4xl text-center">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-white/90 px-4 py-2 text-sm text-slate-700 shadow-sm backdrop-blur">
            <Sparkles className="h-4 w-4 text-teal-600" />
            AI-Powered Workforce Intelligence for Bengaluru
          </p>
          <h1 className="text-balance text-4xl font-extrabold leading-tight text-slate-900 sm:text-6xl lg:text-7xl">
            Your Next Gig, Powered by AI
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-pretty text-base text-slate-600 sm:text-xl">
            India&apos;s first compliance-first platform connecting verified gig workers with top employers in Bengaluru
          </p>

          {/* Quick-navigate banner for logged-in users */}
          {loggedInLabel && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={role === "employer" ? handleEmployer : handleWorker}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:bg-blue-500"
              >
                {loggedInLabel}
              </button>
            </div>
          )}

          {!loggedInLabel && !isLoading && (
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-white px-5 py-2.5 text-sm font-semibold text-blue-800 shadow-sm transition hover:border-blue-300 hover:bg-sky-50"
              >
                <Globe2 className="h-4 w-4 text-teal-600" aria-hidden />
                Browse curated gigs worldwide
              </Link>
            </div>
          )}
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {/* Worker card */}
          <article className="group rounded-3xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/90 to-sky-50/70 p-7 shadow-lg shadow-blue-100/50 backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-200/60">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl border border-blue-200 bg-white p-2.5 shadow-sm">
                <UserRound className="h-6 w-6 text-blue-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">I&apos;m a Gig Worker</h2>
            </div>
            <ul className="space-y-3 text-slate-700">
              {workerFeatures.map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={handleWorker}
              disabled={isLoading}
              className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-base font-semibold text-white shadow-md shadow-blue-600/25 transition hover:bg-blue-500 disabled:opacity-60"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : role === "worker" ? (
                "Go to Dashboard →"
              ) : (
                <>Continue as Worker <span aria-hidden>→</span></>
              )}
            </button>
          </article>

          {/* Employer card */}
          <article className="group rounded-3xl border border-purple-200/80 bg-gradient-to-br from-white via-purple-50/80 to-fuchsia-50/60 p-7 shadow-lg shadow-purple-100/50 backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-purple-300 hover:shadow-xl hover:shadow-purple-200/60">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl border border-purple-200 bg-white p-2.5 shadow-sm">
                <BriefcaseBusiness className="h-6 w-6 text-purple-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">I&apos;m an Employer/Recruiter</h2>
            </div>
            <ul className="space-y-3 text-slate-700">
              {employerFeatures.map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={handleEmployer}
              disabled={isLoading}
              className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-base font-semibold text-white shadow-md shadow-purple-600/25 transition hover:bg-purple-500 disabled:opacity-60"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : role === "employer" ? (
                "Go to Hiring Hub →"
              ) : (
                <>Continue as Employer <span aria-hidden>→</span></>
              )}
            </button>
          </article>
        </div>

        <div className="mt-8 grid gap-3 rounded-2xl border border-slate-200/90 bg-white/80 p-4 text-center text-sm text-slate-700 shadow-sm backdrop-blur sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat}
              className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-slate-800 shadow-sm transition hover:border-teal-300 hover:text-teal-800"
            >
              {stat}
            </div>
          ))}
        </div>
      </section>

      <section className="relative mx-auto w-full max-w-7xl px-6 pb-16 lg:px-10">
        <h3 className="mb-8 text-2xl font-bold text-slate-900 sm:text-3xl">Built for the Future of Work</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {platformFeatures.map((feature) => (
            <article
              key={feature.title}
              className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-md"
            >
              <p className="text-2xl">{feature.emoji}</p>
              <h4 className="mt-3 text-xl font-semibold text-slate-900">{feature.title}</h4>
              <p className="mt-2 text-sm text-slate-600">{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white/95 px-6 py-8 backdrop-blur lg:px-10">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 text-sm text-slate-600 sm:flex-row">
          <p className="font-semibold text-slate-900">GigNaukri</p>
          <p>AI-powered opportunities. Compliance-first trust. Bengaluru built.</p>
        </div>
      </footer>
    </main>
  );
}
