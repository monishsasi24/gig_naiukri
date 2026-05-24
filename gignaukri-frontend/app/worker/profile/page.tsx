"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  SendHorizonal,
  Sparkles,
  Trophy,
} from "lucide-react";
import AIChatbot from "@/components/AIChatbot";
import { LocalInterviewer } from "@/lib/localInterviewer";
import type { LocalProfile } from "@/lib/localInterviewer";
import { saveWorkerInterviewProfile, saveInterviewAnswer, publishResume } from "@/lib/profiles";
import { supabase } from "@/lib/supabase";

interface Message {
  role: "user" | "assistant";
  content: string;
}

type Profile = LocalProfile;

const TOPICS = [
  "Personal Info",
  "Primary Skills",
  "Years of Experience",
  "Previous Employers",
  "Education Level",
  "Preferred Work Type",
  "Location & Commute",
  "Availability & Timing",
  "Languages Spoken",
  "Salary Expectations",
];

const ROLE_SKILL_BENCHMARKS: Record<string, string[]> = {
  "delivery partner": ["Customer Service", "Route Planning", "Smartphone Navigation"],
  "customer support": ["CRM Tools", "Conflict Resolution", "English Communication"],
  "warehouse associate": ["Inventory Management", "Barcode Scanning", "Safety Procedures"],
  default: ["Digital Literacy", "Communication", "Time Management"],
};

export default function WorkerProfilePage() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const interviewer = useRef<LocalInterviewer>(new LocalInterviewer());
  const sessionId = useRef(`worker_profile_${Date.now()}`);
  const bottomRef = useRef<HTMLDivElement>(null);

  const answeredCount = Math.min(TOPICS.length, messages.filter((m) => m.role === "user").length);
  const progressPercent = Math.round((answeredCount / TOPICS.length) * 100);

  /* ── Auth guard ── */
  useEffect(() => {
    let cancelled = false;
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (cancelled) return;
      setAuthReady(true);
      if (!session?.user) {
        router.replace("/auth?type=worker&tab=login");
        return;
      }
      if ((session.user.user_metadata?.role as string | undefined) === "employer") {
        router.replace("/employer/profile");
        return;
      }
      setUserId(session.user.id);
    });
    return () => { cancelled = true; };
  }, [router]);

  /* ── Start local interview once auth is ready ── */
  useEffect(() => {
    if (!authReady || !userId) return;
    setMessages([{ role: "assistant", content: interviewer.current.openingMessage() }]);
  }, [authReady, userId]);

  /* ── Auto scroll ── */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  /* ── Save + publish when interview completes ── */
  useEffect(() => {
    if (!profile || !isComplete || !userId) return;
    let cancelled = false;
    setPublishError(null);
    void (async () => {
      try {
        await saveWorkerInterviewProfile(userId, profile as unknown as Record<string, unknown>);
        await publishResume(userId);
        if (!cancelled) setResumeUrl(`${window.location.origin}/resume/${userId}`);
      } catch (e) {
        if (!cancelled)
          setPublishError(
            e instanceof Error ? e.message : "Could not publish resume. Check Supabase setup."
          );
      }
    })();
    return () => { cancelled = true; };
  }, [profile, isComplete, userId]);

  const retryPublish = async () => {
    if (!profile || !userId) return;
    setPublishError(null);
    try {
      await saveWorkerInterviewProfile(userId, profile as unknown as Record<string, unknown>);
      await publishResume(userId);
      setResumeUrl(`${window.location.origin}/resume/${userId}`);
    } catch (e) {
      setPublishError(e instanceof Error ? e.message : "Retry failed.");
    }
  };

  const handleCopy = async () => {
    if (!resumeUrl) return;
    await navigator.clipboard.writeText(resumeUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  /* ── Send a message (pure local interviewer) ── */
  const sendMessage = async () => {
    if (!input.trim() || loading || isComplete || !authReady) return;

    const answer = input.trim();
    const userMessage: Message = { role: "user", content: answer };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    // Small delay to feel natural
    await new Promise((r) => setTimeout(r, 500));

    const { message, isComplete: done, profile: extracted, answeredStep } =
      interviewer.current.reply(answer);

    setMessages((prev) => [...prev, { role: "assistant", content: message }]);
    setLoading(false);

    // Persist answer to Supabase (fire-and-forget; not critical to UX)
    if (userId) {
      void saveInterviewAnswer({
        userId,
        sessionId: sessionId.current,
        topic: answeredStep.topic,
        question: answeredStep.question,
        answer: answeredStep.answer,
      }).catch(() => {});
    }

    if (done && extracted) {
      setProfile(extracted);
      setIsComplete(true);
    }
  };

  /* ── Skill gap suggestions ── */
  const suggestedSkills = useMemo(() => {
    if (!profile) return [];
    const roleKey = profile.preferred_role?.toLowerCase() ?? "";
    const benchmark =
      Object.entries(ROLE_SKILL_BENCHMARKS).find(([key]) => roleKey.includes(key))?.[1] ??
      ROLE_SKILL_BENCHMARKS.default;
    const existing = new Set(profile.skills.map((s) => s.toLowerCase()));
    return benchmark.filter((s) => !existing.has(s.toLowerCase())).slice(0, 3);
  }, [profile]);

  if (!authReady) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-50 to-white">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-white text-slate-900">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row lg:px-8">

        {/* ── Left sidebar ── */}
        <aside className="w-full space-y-5 lg:w-2/5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold">Profile Builder Progress</h2>
            <div className="mt-4 flex items-center gap-4">
              <div className="relative h-20 w-20">
                <svg className="h-20 w-20 -rotate-90">
                  <circle cx="40" cy="40" r="32" strokeWidth="8" className="fill-none stroke-slate-200" />
                  <circle
                    cx="40" cy="40" r="32" strokeWidth="8"
                    strokeDasharray={201}
                    strokeDashoffset={201 - (201 * progressPercent) / 100}
                    className="fill-none stroke-[url(#pg)] transition-all duration-700"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="pg" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#3B82F6" />
                      <stop offset="100%" stopColor="#14B8A6" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold">
                  {answeredCount}/{TOPICS.length}
                </div>
              </div>
              <div>
                <p className="text-sm text-slate-600">Questions answered</p>
                <p className="text-2xl font-bold">{progressPercent}%</p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {TOPICS.map((topic, index) => {
                const done = index < answeredCount || isComplete;
                return (
                  <div
                    key={topic}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                      done ? "border border-blue-100 bg-blue-50 text-blue-900" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <CheckCircle2 className={`h-4 w-4 shrink-0 ${done ? "text-emerald-600" : "text-slate-400"}`} />
                    <span>{topic}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── Resume preview (shown on completion) ── */}
          {profile ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-lg font-semibold">Resume Preview</h3>
              <div className="mt-4 space-y-3 rounded-xl border border-blue-200 bg-blue-50/80 p-4">
                <p className="text-lg font-semibold text-slate-900">{profile.name}</p>
                <p className="text-sm font-medium text-blue-700">{profile.preferred_role}</p>
                <div className="grid grid-cols-2 gap-3 text-sm text-slate-700">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">Experience</p>
                    <p>{profile.experience_years} yrs</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">Location</p>
                    <p>{profile.location}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">Availability</p>
                    <p>{profile.availability}</p>
                  </div>
                  {profile.education ? (
                    <div>
                      <p className="text-xs uppercase tracking-wide text-slate-500">Education</p>
                      <p>{profile.education}</p>
                    </div>
                  ) : null}
                  {profile.salary_expectation ? (
                    <div className="col-span-2">
                      <p className="text-xs uppercase tracking-wide text-slate-500">Expected Pay</p>
                      <p>{profile.salary_expectation}</p>
                    </div>
                  ) : null}
                  {profile.languages?.length ? (
                    <div className="col-span-2">
                      <p className="text-xs uppercase tracking-wide text-slate-500">Languages</p>
                      <p>{profile.languages.join(", ")}</p>
                    </div>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {profile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-blue-200 bg-white px-2.5 py-0.5 text-xs font-medium text-blue-800"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Share section */}
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-sm font-semibold text-emerald-900">Share with Recruiters</p>
                <p className="mt-1 text-xs text-emerald-700">
                  Your resume is public — copy this link and send it to any recruiter.
                </p>

                {publishError ? (
                  <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                    <p className="font-medium">Could not publish online</p>
                    <p className="mt-1 opacity-80">{publishError}</p>
                    <button
                      type="button"
                      onClick={() => void retryPublish()}
                      className="mt-3 rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600"
                    >
                      Try again
                    </button>
                  </div>
                ) : resumeUrl ? (
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      readOnly
                      value={resumeUrl}
                      className="min-w-0 flex-1 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copied ? "Copied!" : "Copy"}
                    </button>
                    <Link
                      href={resumeUrl}
                      target="_blank"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      View
                    </Link>
                  </div>
                ) : (
                  <div className="mt-2 flex items-center gap-2 text-xs text-emerald-700">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving &amp; publishing your resume…
                  </div>
                )}
              </div>
            </section>
          ) : null}

          {/* ── Skill gap ── */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-semibold">Skill Gap Analysis</h3>
            <p className="mt-2 text-sm text-slate-600">Add these skills to match more jobs:</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(suggestedSkills.length > 0
                ? suggestedSkills
                : ["Communication", "Digital Literacy", "Team Collaboration"]
              ).map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs text-emerald-800"
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>
        </aside>

        {/* ── Chat panel ── */}
        <section className="w-full lg:w-3/5">
          <div className="flex h-[80vh] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
            <header className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-blue-600 p-2 text-white">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-semibold">AI Interviewer</h2>
                  <p className="text-xs text-slate-500">Building your gig-ready resume</p>
                </div>
              </div>
              {isComplete ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
                  <Sparkles className="h-3.5 w-3.5" />
                  Complete
                </span>
              ) : null}
            </header>

            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
              {/* Show loader while waiting for auth/userId */}
              {messages.length === 0 ? (
                <div className="flex h-full items-center justify-center">
                  <div className="inline-flex items-center gap-2 text-sm text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading…
                  </div>
                </div>
              ) : (
                messages.map((message, idx) => (
                  <div
                    key={`${message.role}-${idx}`}
                    className={`flex ${message.role === "assistant" ? "justify-start" : "justify-end"}`}
                  >
                    <div className="max-w-[85%]">
                      {message.role === "assistant" ? (
                        <div className="flex items-start gap-2">
                          <span className="mt-1 rounded-full bg-blue-600 p-1.5 text-white">
                            <Bot className="h-3.5 w-3.5" />
                          </span>
                          <p className="rounded-2xl rounded-tl-md border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm leading-relaxed text-blue-950">
                            {message.content}
                          </p>
                        </div>
                      ) : (
                        <p className="rounded-2xl rounded-tr-md border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm leading-relaxed text-slate-900">
                          {message.content}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}

              {loading ? (
                <div className="flex justify-start">
                  <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-blue-200 bg-blue-50 px-4 py-3">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-blue-500 [animation-delay:-0.3s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-blue-500 [animation-delay:-0.15s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-blue-500" />
                  </div>
                </div>
              ) : null}

              {isComplete ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Trophy className="h-4 w-4" />
                    Resume built — well done!
                  </div>
                  <p className="mt-2 text-sm text-emerald-800">
                    Your resume is saved. See the preview on the left, share it with recruiters, or browse matching jobs.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {resumeUrl ? (
                      <Link
                        href={resumeUrl}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
                      >
                        <ExternalLink className="h-4 w-4" />
                        View Resume
                      </Link>
                    ) : null}
                    <Link
                      href="/worker/dashboard"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-emerald-950 hover:bg-emerald-400"
                    >
                      View Job Matches →
                    </Link>
                  </div>
                </div>
              ) : null}

              <div ref={bottomRef} />
            </div>

            <div className="border-t border-slate-200 bg-slate-50/50 p-4">
              <div className="flex items-center gap-3">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") { e.preventDefault(); void sendMessage(); }
                  }}
                  disabled={loading || isComplete || !authReady || !userId}
                  placeholder={
                    !authReady || !userId
                      ? "Checking login…"
                      : isComplete
                      ? "Interview complete — see your resume on the left!"
                      : "Type your answer and press Enter…"
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => void sendMessage()}
                  disabled={!input.trim() || loading || isComplete || !authReady || !userId}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizonal className="h-4 w-4" />}
                  Send
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
      <AIChatbot />
    </main>
  );
}
