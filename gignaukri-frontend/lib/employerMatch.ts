/**
 * Client-side match score between an employer hiring profile and a worker_profile JSON.
 */

export interface EmployerJobProfile {
  title: string;
  description: string;
  location: string;
  pay_per_day: number;
  required_skills: string[];
  min_experience_years: number;
  shift_preference: string;
}

function normalizeWords(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 2);
}

function splitSkills(raw: string): string[] {
  return raw
    .split(/[,;|\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Derive skill-like tokens from title + description when required_skills is empty. */
export function inferRequiredSkills(job: EmployerJobProfile): string[] {
  if (job.required_skills.length > 0) return job.required_skills.map((s) => s.trim()).filter(Boolean);
  const blob = `${job.title} ${job.description}`;
  const stop = new Set([
    "the",
    "and",
    "for",
    "with",
    "from",
    "this",
    "that",
    "have",
    "will",
    "your",
    "our",
    "are",
    "looking",
    "need",
    "candidate",
    "must",
    "work",
    "time",
    "day",
    "per",
  ]);
  return normalizeWords(blob).filter((w) => !stop.has(w)).slice(0, 12);
}

function locationOverlap(jobLoc: string, workerLoc: string): number {
  const a = jobLoc.toLowerCase().trim();
  const b = workerLoc.toLowerCase().trim();
  if (!a || !b) return 0.45;
  if (a.includes(b) || b.includes(a)) return 1;
  const wa = new Set(normalizeWords(a));
  const wb = new Set(normalizeWords(b));
  let hit = 0;
  for (const x of wa) if (wb.has(x)) hit++;
  const denom = Math.min(wa.size, wb.size, 4) || 1;
  return Math.min(1, hit / denom + 0.25);
}

function payCompatibility(payPerDay: number, salaryExpectation: unknown): number {
  if (salaryExpectation == null || salaryExpectation === "") return 0.72;
  const raw = String(salaryExpectation);
  const nums = raw.match(/\d+/g);
  if (!nums?.length) return 0.72;
  const amounts = nums.map((n) => parseInt(n, 10)).filter((n) => n > 0);
  if (!amounts.length) return 0.72;
  const workerAsk = Math.max(...amounts);
  if (workerAsk <= 0) return 0.72;
  if (payPerDay >= workerAsk) return 1;
  const ratio = payPerDay / workerAsk;
  return Math.max(0.35, Math.min(1, ratio + 0.15));
}

function experienceFit(minYears: number, workerYears: number): number {
  if (minYears <= 0) return 0.85;
  if (workerYears >= minYears) return 1;
  return Math.max(0.25, workerYears / minYears);
}

function shiftFit(employerShift: string, workerAvailability: string): number {
  if (!employerShift.trim() || !workerAvailability.trim()) return 0.75;
  const e = employerShift.toLowerCase();
  const w = workerAvailability.toLowerCase();
  if (e === "any" || w === "flexible") return 0.95;
  if (w.includes(e) || e.includes(w)) return 1;
  if (e === "full-time" && w.includes("full")) return 1;
  if (e === "part-time" && w.includes("part")) return 1;
  return 0.55;
}

/** Returns 0–100 */
export function computeWorkerJobMatchPercent(job: EmployerJobProfile, workerRaw: Record<string, unknown>): number {
  const preferred_role = String(workerRaw.preferred_role ?? "");
  const workerLoc = String(workerRaw.location ?? "");
  const skills = Array.isArray(workerRaw.skills) ? workerRaw.skills.map(String) : [];
  const exp = Number(workerRaw.experience_years ?? 0);
  const availability = String(workerRaw.availability ?? "");

  const required = inferRequiredSkills(job);
  const workerSkillLower = skills.map((s) => s.toLowerCase());
  const blob = `${preferred_role} ${skills.join(" ")}`.toLowerCase();

  let skillHits = 0;
  for (const r of required) {
    const rl = r.toLowerCase();
    if (workerSkillLower.some((ws) => ws.includes(rl) || rl.includes(ws))) skillHits++;
    else if (blob.includes(rl)) skillHits++;
  }
  const skillScore = required.length ? skillHits / required.length : 0.55;

  const titleWords = normalizeWords(job.title);
  let roleHits = 0;
  for (const t of titleWords) {
    if (preferred_role.toLowerCase().includes(t)) roleHits += 1;
    else if (workerSkillLower.some((ws) => ws.includes(t))) roleHits += 0.7;
  }
  const roleScore = titleWords.length ? Math.min(1, roleHits / (titleWords.length * 0.85)) : 0.5;

  const locScore = locationOverlap(job.location, workerLoc);
  const payScore = payCompatibility(job.pay_per_day, workerRaw.salary_expectation);
  const expScore = experienceFit(job.min_experience_years, Number.isFinite(exp) ? exp : 0);
  const shiftScore = shiftFit(job.shift_preference, availability);

  const weighted =
    skillScore * 34 +
    roleScore * 24 +
    locScore * 14 +
    payScore * 12 +
    expScore * 10 +
    shiftScore * 6;

  return Math.round(Math.min(100, Math.max(0, weighted)));
}

export function parseSkillsInput(text: string): string[] {
  return splitSkills(text);
}

export function normalizeEmployerJob(raw: unknown): EmployerJobProfile {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    title: String(o.title ?? ""),
    description: String(o.description ?? ""),
    location: String(o.location ?? ""),
    pay_per_day: Math.max(0, Number(o.pay_per_day ?? 600) || 600),
    required_skills: Array.isArray(o.required_skills) ? o.required_skills.map(String) : [],
    min_experience_years: Math.max(0, Number(o.min_experience_years ?? 0) || 0),
    shift_preference: String(o.shift_preference ?? "Any"),
  };
}
