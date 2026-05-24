import type { LocalProfile } from "@/lib/localInterviewer";
import { synthesizeProfileFromUserMessages } from "@/lib/localInterviewer";

function coerceSkills(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String).filter(Boolean);
  if (typeof raw === "string") return raw.split(/[,;|]+/).map((s) => s.trim()).filter(Boolean);
  return [];
}

/**
 * Prefer backend extraction when it looks usable; otherwise derive profile by
 * replaying user answers through the same rules as the offline interviewer.
 */
export function resolveCompletedWorkerProfile(
  extracted: unknown,
  userMessageContents: string[]
): LocalProfile {
  const synthesized = synthesizeProfileFromUserMessages(userMessageContents);
  const base =
    extracted && typeof extracted === "object" ? (extracted as Record<string, unknown>) : null;
  if (!base) return synthesized;

  const name = String(base.name ?? "").trim();
  const skills = coerceSkills(base.skills);
  const weakName = !name || name.toLowerCase() === "unknown";
  const weakSkills = skills.length === 0;

  if (weakName && weakSkills) return synthesized;

  return {
    name: weakName ? synthesized.name : name,
    skills: weakSkills ? synthesized.skills : skills,
    experience_years: Number.isFinite(Number(base.experience_years))
      ? Number(base.experience_years)
      : synthesized.experience_years,
    preferred_role: String(base.preferred_role ?? synthesized.preferred_role),
    location: String(base.location ?? synthesized.location),
    availability: String(base.availability ?? synthesized.availability),
    education:
      typeof base.education === "string" ? base.education : synthesized.education,
    languages: Array.isArray(base.languages)
      ? base.languages.map(String)
      : synthesized.languages,
    salary_expectation:
      typeof base.salary_expectation === "string"
        ? base.salary_expectation
        : synthesized.salary_expectation,
    previous_employers:
      typeof base.previous_employers === "string"
        ? base.previous_employers
        : synthesized.previous_employers,
  };
}
