"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Copy, ExternalLink, MapPin, MessageCircleMore, FileText } from "lucide-react";
import { supabase } from "@/lib/supabase";
import AIChatbot from "@/components/AIChatbot";
import { backendApi } from "@/lib/api";

type MatchLevel = "high" | "good" | "medium" | "low";

interface JobCard {
  id: number;
  title: string;
  company: string;
  location: string;
  payPerDay: number;
  matchPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
  type: string;
  availability: "Full-time" | "Part-time" | "Flexible";
}

const MOCK_JOBS: JobCard[] = [
  {
    id: 1,
    title: "Delivery Partner",
    company: "Swiggy",
    location: "Koramangala",
    payPerDay: 800,
    matchPercentage: 94,
    matchedSkills: ["Route Navigation", "Customer Handling"],
    missingSkills: ["UPI Settlement"],
    type: "Delivery",
    availability: "Flexible",
  },
  {
    id: 2,
    title: "Security Guard",
    company: "Prestige Group",
    location: "Whitefield",
    payPerDay: 600,
    matchPercentage: 87,
    matchedSkills: ["Night Shift", "Visitor Logging"],
    missingSkills: ["CCTV Basics"],
    type: "Security",
    availability: "Full-time",
  },
  {
    id: 3,
    title: "House Keeping",
    company: "OYO",
    location: "Indiranagar",
    payPerDay: 500,
    matchPercentage: 76,
    matchedSkills: ["Cleaning SOP", "Guest Etiquette"],
    missingSkills: ["Inventory Tracking"],
    type: "Domestic Help",
    availability: "Full-time",
  },
  {
    id: 4,
    title: "Driver",
    company: "Ola",
    location: "HSR Layout",
    payPerDay: 900,
    matchPercentage: 71,
    matchedSkills: ["City Routes", "Safe Driving"],
    missingSkills: ["EV Handling"],
    type: "Driver",
    availability: "Flexible",
  },
  {
    id: 5,
    title: "Warehouse Helper",
    company: "Amazon",
    location: "Marathahalli",
    payPerDay: 650,
    matchPercentage: 65,
    matchedSkills: ["Package Sorting", "Physical Stamina"],
    missingSkills: ["Barcode Scanner"],
    type: "Construction",
    availability: "Full-time",
  },
  {
    id: 6,
    title: "Cook Assistant",
    company: "Zomato Kitchen",
    location: "Jayanagar",
    payPerDay: 700,
    matchPercentage: 58,
    matchedSkills: ["Prep Work", "Kitchen Hygiene"],
    missingSkills: ["Food Safety Level 1"],
    type: "Domestic Help",
    availability: "Part-time",
  },
  {
    id: 7,
    title: "Electrician Helper",
    company: "L&T",
    location: "Electronic City",
    payPerDay: 750,
    matchPercentage: 45,
    matchedSkills: ["Site Support"],
    missingSkills: ["Wiring Basics", "Safety Gloves"],
    type: "Construction",
    availability: "Full-time",
  },
  {
    id: 8,
    title: "Plumber",
    company: "NoBroker",
    location: "BTM Layout",
    payPerDay: 850,
    matchPercentage: 38,
    matchedSkills: ["Basic Repairs"],
    missingSkills: ["Pipe Fitting", "Leak Detection"],
    type: "Construction",
    availability: "Part-time",
  },
];

const LOCATIONS = [
  "Koramangala",
  "Indiranagar",
  "HSR Layout",
  "Whitefield",
  "Marathahalli",
  "Jayanagar",
  "Electronic City",
  "BTM Layout",
];

const JOB_TYPES = [
  "Delivery",
  "Domestic Help",
  "Security",
  "Construction",
  "Driver",
];

export default function WorkerDashboardPage() {
  const router = useRouter();
  const [workerName, setWorkerName] = useState("Worker");
  const [userId, setUserId] = useState<string | null>(null);
  const [resumePublic, setResumePublic] = useState(false);
  const [workerProfile, setWorkerProfile] = useState<Record<string, unknown> | null>(null);
  const [resumeCopied, setResumeCopied] = useState(false);
  const [interviewDone, setInterviewDone] = useState(false);
  const [jobs, setJobs] = useState<JobCard[]>(MOCK_JOBS);
  const [loadingJobs, setLoadingJobs] = useState(true);

  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [payRange, setPayRange] = useState<[number, number]>([300, 1500]);
  const [availability, setAvailability] = useState<string>("Any");

  useEffect(() => {
    const loadUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if ((user.user_metadata?.role as string | undefined) === "employer") {
        router.replace("/employer");
        return;
      }

      setUserId(user.id);
      const nameFromMeta =
        (user.user_metadata?.name as string | undefined) ??
        (user.user_metadata?.full_name as string | undefined) ??
        (user.user_metadata?.preferred_username as string | undefined) ??
        (user.email?.split("@")[0] ?? "Worker");
      setWorkerName(nameFromMeta);

      // Fetch profile row for resume status + worker_profile
      const { data: profileRow } = await supabase
        .from("profiles")
        .select("resume_public, worker_profile")
        .eq("id", user.id)
        .single();

      if (profileRow) {
        setResumePublic(profileRow.resume_public ?? false);
        setWorkerProfile(profileRow.worker_profile ?? null);
        setInterviewDone(profileRow.worker_profile !== null);
      } else {
        setInterviewDone(
          Boolean(
            user.user_metadata?.profile_completed ??
              user.user_metadata?.preferred_role ??
              user.user_metadata?.skills
          )
        );
      }
    };

    void loadUser();
  }, [router]);

  useEffect(() => {
    const loadJobs = async () => {
      setLoadingJobs(true);
      try {
        const response = await fetch(backendApi("jobs/match"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            worker_profile: {},
          }),
        });

        if (!response.ok) throw new Error("Jobs API failed");
        const data = await response.json();
        if (!Array.isArray(data?.matches)) throw new Error("Invalid jobs response");

        const mapped: JobCard[] = data.matches.slice(0, 8).map((job: any, index: number) => ({
          id: index + 1,
          title: job.title ?? "Gig Opportunity",
          company: job.company ?? "Verified Employer",
          location: job.location ?? "Bengaluru",
          payPerDay: Number(job.pay_per_day ?? 500),
          matchPercentage: Math.min(100, Math.max(0, Math.round((job.match_score ?? 0.5) * 100))),
          matchedSkills: Array.isArray(job.matched_skills) ? job.matched_skills : ["Fast Learner"],
          missingSkills: Array.isArray(job.missing_skills) ? job.missing_skills : ["Domain Experience"],
          type: job.type ?? "Delivery",
          availability: job.availability ?? "Flexible",
        }));

        if (mapped.length > 0) {
          setJobs(mapped);
        } else {
          setJobs(MOCK_JOBS);
        }
      } catch {
        setJobs(MOCK_JOBS);
      } finally {
        setLoadingJobs(false);
      }
    };

    void loadJobs();
  }, []);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const locationMatch =
        selectedLocations.length === 0 || selectedLocations.includes(job.location);
      const typeMatch = selectedTypes.length === 0 || selectedTypes.includes(job.type);
      const payMatch = job.payPerDay >= payRange[0] && job.payPerDay <= payRange[1];
      const availabilityMatch = availability === "Any" || job.availability === availability;
      return locationMatch && typeMatch && payMatch && availabilityMatch;
    });
  }, [availability, jobs, payRange, selectedLocations, selectedTypes]);

  const profileCompletion = interviewDone ? 100 : 72;
  const quickStats = {
    jobsMatched: filteredJobs.length,
    profileViews: 127,
    applicationsSent: 14,
  };

  const toggleSelection = (
    value: string,
    selected: string[],
    setSelected: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setSelected(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value]
    );
  };

  const resumeUrl = userId ? `${typeof window !== "undefined" ? window.location.origin : ""}/resume/${userId}` : null;

  const copyResumeLink = async () => {
    if (!resumeUrl) return;
    await navigator.clipboard.writeText(resumeUrl);
    setResumeCopied(true);
    setTimeout(() => setResumeCopied(false), 2500);
  };

  const getMatchLevel = (matchPercentage: number): MatchLevel => {
    if (matchPercentage >= 90) return "high";
    if (matchPercentage >= 70) return "good";
    if (matchPercentage >= 50) return "medium";
    return "low";
  };

  const getMatchColors = (matchLevel: MatchLevel) => {
    if (matchLevel === "high") {
      return { ring: "stroke-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" };
    }
    if (matchLevel === "good") {
      return { ring: "stroke-blue-500", text: "text-blue-700", bg: "bg-blue-50" };
    }
    if (matchLevel === "medium") {
      return { ring: "stroke-amber-400", text: "text-amber-700", bg: "bg-amber-50" };
    }
    return { ring: "stroke-slate-300", text: "text-slate-600", bg: "bg-slate-100" };
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-white px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-2xl font-bold">Welcome back, {workerName}</h1>
              <p className="mt-1 text-sm text-slate-600">
                Your AI-matched jobs are ready. Apply faster with your profile strengths.
              </p>
            </div>
            <div className="w-full max-w-sm">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="text-slate-700">Profile completion</span>
                <span className="font-semibold text-blue-600">{profileCompletion}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-teal-400 transition-all duration-700"
                  style={{ width: `${profileCompletion}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-slate-500">Jobs matched</p>
              <p className="text-lg font-semibold text-slate-900">{quickStats.jobsMatched}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-slate-500">Profile views</p>
              <p className="text-lg font-semibold text-slate-900">{quickStats.profileViews}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-slate-500">Applications sent</p>
              <p className="text-lg font-semibold text-slate-900">{quickStats.applicationsSent}</p>
            </div>
          </div>

          {/* ── Resume card ── */}
          {interviewDone && userId ? (
            <div className="mt-4 rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 to-sky-50 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">My Resume</p>
                    <p className="text-xs text-slate-600">
                      {resumePublic
                        ? "Published · Visible to recruiters"
                        : "Complete the interview to publish your resume"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {resumePublic && resumeUrl ? (
                    <>
                      {/* Copy link */}
                      <button
                        type="button"
                        onClick={copyResumeLink}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-white px-3 py-2 text-xs font-semibold text-blue-800 transition hover:bg-blue-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {resumeCopied ? "Copied!" : "Copy Link"}
                      </button>

                      {/* Open resume (same tab for owner) */}
                      <Link
                        href={`/resume/${userId}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-500"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        View Resume
                      </Link>
                    </>
                  ) : (
                    <Link
                      href="/worker/profile"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-500"
                    >
                      Complete Interview →
                    </Link>
                  )}
                </div>
              </div>

              {/* Mini profile preview if available */}
              {workerProfile && resumePublic ? (
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-blue-200 pt-3 text-xs text-slate-700 sm:grid-cols-4">
                  {[
                    { label: "Role", value: (workerProfile.preferred_role as string) },
                    { label: "Experience", value: `${workerProfile.experience_years as number} yrs` },
                    { label: "Location", value: (workerProfile.location as string) },
                    { label: "Availability", value: (workerProfile.availability as string) },
                  ].map(({ label, value }) =>
                    value ? (
                      <div key={label}>
                        <p className="text-slate-500">{label}</p>
                        <p className="font-medium text-slate-900 capitalize">{value}</p>
                      </div>
                    ) : null
                  )}
                </div>
              ) : null}
            </div>
          ) : !interviewDone ? (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-amber-900">Build your resume first</p>
                    <p className="text-xs text-amber-700">Complete the AI interview to generate your profile and unlock job matching.</p>
                  </div>
                </div>
                <Link
                  href="/worker/profile"
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-400"
                >
                  Start Interview →
                </Link>
              </div>
            </div>
          ) : null}
        </section>

        <section className="grid gap-6 lg:grid-cols-10">
          <aside className="relative space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
            <h2 className="text-lg font-semibold">Filters</h2>

            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Location</p>
              <div className="space-y-2">
                {LOCATIONS.map((location) => (
                  <label key={location} className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedLocations.includes(location)}
                      onChange={() =>
                        toggleSelection(location, selectedLocations, setSelectedLocations)
                      }
                      className="h-4 w-4 rounded border-slate-300 bg-white text-blue-600"
                    />
                    {location}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Job Type</p>
              <div className="space-y-2">
                {JOB_TYPES.map((type) => (
                  <label key={type} className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedTypes.includes(type)}
                      onChange={() => toggleSelection(type, selectedTypes, setSelectedTypes)}
                      className="h-4 w-4 rounded border-slate-300 bg-white text-blue-600"
                    />
                    {type}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Pay range (per day)</p>
              <div className="space-y-3">
                <input
                  type="range"
                  min={300}
                  max={1500}
                  step={50}
                  value={payRange[0]}
                  onChange={(event) => setPayRange([Number(event.target.value), payRange[1]])}
                  className="w-full accent-blue-500"
                />
                <input
                  type="range"
                  min={300}
                  max={1500}
                  step={50}
                  value={payRange[1]}
                  onChange={(event) => setPayRange([payRange[0], Number(event.target.value)])}
                  className="w-full accent-teal-400"
                />
                <p className="text-sm text-slate-600">
                  ₹{payRange[0]} / day - ₹{payRange[1]} / day
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Availability</p>
              <select
                value={availability}
                onChange={(event) => setAvailability(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              >
                <option>Any</option>
                <option>Full-time</option>
                <option>Part-time</option>
                <option>Flexible</option>
              </select>
            </div>

            <button
              type="button"
              className="sticky bottom-0 mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-500"
            >
              <MessageCircleMore className="h-4 w-4" />
              Ask AI Career Guide
            </button>
          </aside>

          <div className="lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Recommended Jobs</h2>
              <p className="text-sm text-slate-600">
                {loadingJobs ? "Loading latest matches..." : `${filteredJobs.length} results`}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2">
              {filteredJobs.map((job) => {
                const level = getMatchLevel(job.matchPercentage);
                const colors = getMatchColors(level);
                const circumference = 2 * Math.PI * 24;
                const strokeOffset = circumference - (circumference * job.matchPercentage) / 100;

                return (
                  <article
                    key={job.id}
                    className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-400 hover:shadow-md"
                  >
                    <span className="absolute right-4 top-4 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                      DPDP Compliant
                    </span>

                    <div className="pr-24">
                      <h3 className="text-lg font-bold text-slate-900">{job.title}</h3>
                      <p className="text-sm text-slate-600">{job.company}</p>
                      <p className="mt-1 inline-flex items-center gap-1 text-sm text-slate-500">
                        <MapPin className="h-3.5 w-3.5" />
                        {job.location}
                      </p>
                      <p className="mt-2 text-lg font-semibold text-emerald-600">
                        ₹{job.payPerDay}/day
                      </p>
                    </div>

                    <div className={`absolute right-4 top-14 rounded-full p-1 ${colors.bg}`}>
                      <div className="relative h-16 w-16">
                        <svg className="h-16 w-16 -rotate-90">
                          <circle
                            cx="32"
                            cy="32"
                            r="24"
                            strokeWidth="6"
                            className="fill-none stroke-slate-200"
                          />
                          <circle
                            cx="32"
                            cy="32"
                            r="24"
                            strokeWidth="6"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeOffset}
                            className={`fill-none ${colors.ring}`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <div
                          className={`absolute inset-0 flex items-center justify-center text-xs font-bold ${colors.text}`}
                        >
                          {job.matchPercentage}%
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">
                        Skills Match
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {job.matchedSkills.map((skill) => (
                          <span
                            key={`${job.id}-${skill}`}
                            className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-800"
                          >
                            {skill}
                          </span>
                        ))}
                        {job.missingSkills.map((skill) => (
                          <span
                            key={`${job.id}-miss-${skill}`}
                            className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs text-red-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
                      >
                        Apply Now
                      </button>
                      <button
                        type="button"
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-100"
                      >
                        Save
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {!loadingJobs && filteredJobs.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600">
                No jobs match your current filters. Try widening your pay range or locations.
              </div>
            ) : null}
          </div>
        </section>
      </div>
      <AIChatbot />
    </main>
  );
}
