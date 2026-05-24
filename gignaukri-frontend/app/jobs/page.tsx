"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Globe2,
  MapPin,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  BROWSE_CATEGORIES,
  BROWSE_JOBS,
  BROWSE_REGIONS,
  type BrowseJob,
} from "@/lib/browseJobsCatalog";

function matchesSearch(job: BrowseJob, q: string): boolean {
  if (!q.trim()) return true;
  const s = q.trim().toLowerCase();
  return (
    job.title.toLowerCase().includes(s) ||
    job.company.toLowerCase().includes(s) ||
    job.location.toLowerCase().includes(s) ||
    job.country.toLowerCase().includes(s) ||
    job.summary.toLowerCase().includes(s) ||
    job.category.toLowerCase().includes(s)
  );
}

export default function BrowseJobsPage() {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<string>("");
  const [category, setCategory] = useState<string>("");

  const filtered = useMemo(() => {
    return BROWSE_JOBS.filter(
      (job) =>
        matchesSearch(job, query) &&
        (region === "" || job.region === region) &&
        (category === "" || job.category === category)
    ).sort((a, b) => a.postedDaysAgo - b.postedDaysAgo);
  }, [query, region, category]);

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-white text-slate-900">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link
              href="/"
              className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-600"
            >
              <ArrowLeft className="h-4 w-4" />
              Back home
            </Link>
            <h1 className="flex flex-wrap items-center gap-2 text-3xl font-bold tracking-tight">
              <Globe2 className="h-8 w-8 text-blue-600" />
              Browse gigs
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Explore <strong>{BROWSE_JOBS.length}</strong> curated listings inspired by roles commonly posted on
              delivery, staffing, and gig platforms worldwide. Filters help you scan by region and category.
            </p>
          </div>
          <Link
            href="/worker/dashboard"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500"
          >
            <BriefcaseBusiness className="h-4 w-4" />
            Smart match on dashboard
          </Link>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 sm:text-sm">
          <strong className="font-semibold">Demo catalogue:</strong> these openings are representative samples for
          browsing inside GigNaukri — not live scraped postings. Always confirm pay, hours, and legitimacy on the
          employer&apos;s official careers page before applying.
        </div>

        {/* Filters */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
            <SlidersHorizontal className="h-4 w-4 text-blue-600" />
            Filter listings
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="relative block lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, company, city, skill…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none ring-blue-500/0 transition focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Region
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">All regions</option>
                {BROWSE_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Category
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">All categories</option>
                {BROWSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Showing <strong className="text-slate-800">{filtered.length}</strong> of {BROWSE_JOBS.length} listings
            {filtered.length === 0 ? " — try clearing filters." : "."}
          </p>
        </section>

        {/* Grid */}
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((job) => (
            <li key={job.id}>
              <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">{job.title}</h2>
                    <p className="mt-0.5 text-sm font-medium text-blue-700">{job.company}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                    {job.availability}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {job.location}
                  </span>
                  <span className="rounded-md bg-sky-50 px-2 py-0.5 font-medium text-sky-800">{job.region}</span>
                  <span className="rounded-md bg-violet-50 px-2 py-0.5 font-medium text-violet-800">{job.category}</span>
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{job.summary}</p>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-2 border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Pay band</p>
                    <p className="text-sm font-semibold text-emerald-800">{job.payLabel}</p>
                  </div>
                  <p className="text-[11px] text-slate-400">Posted {job.postedDaysAgo === 0 ? "today" : `${job.postedDaysAgo}d ago`}</p>
                </div>
              </article>
            </li>
          ))}
        </ul>

        {filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-16 text-center text-sm text-slate-500">
            No listings match your filters. Reset region or category, or shorten your search.
          </div>
        ) : null}
      </div>
    </main>
  );
}
