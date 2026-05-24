/**
 * Fully client-side interview engine.
 * Conducts all 10 profile topics, extracts answers, and builds a LocalProfile object.
 * Used as a seamless fallback when the backend API is unreachable.
 */

export interface LocalProfile {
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

export interface AnsweredStep {
  topic: string;
  question: string;
  answer: string;
}

interface Step {
  topic: string;
  question: string;
  field: keyof LocalProfile | null;
  extract: (answer: string, profile: Partial<LocalProfile>) => Partial<LocalProfile>;
}

const STEPS: Step[] = [
  {
    topic: "Personal Info",
    question:
      "Hi! I'm your GigNaukri profile assistant. Let's build your profile together — it takes just 2 minutes. What's your full name?",
    field: "name",
    extract: (ans, p) => ({ ...p, name: ans.trim() }),
  },
  {
    topic: "Primary Skills",
    question:
      "Great! What are your main skills or areas of work? (e.g. driving, customer service, housekeeping, electrical work — list as many as you like)",
    field: "skills",
    extract: (ans, p) => ({
      ...p,
      skills: ans
        .split(/[,;|\n]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    }),
  },
  {
    topic: "Years of Experience",
    question: "How many years of total work experience do you have?",
    field: "experience_years",
    extract: (ans, p) => {
      const match = ans.match(/\d+/);
      return { ...p, experience_years: match ? parseInt(match[0], 10) : 0 };
    },
  },
  {
    topic: "Previous Employers",
    question:
      "Who have you worked for before? Name a company, person, or type of employer (or say 'No previous employer' if this is your first job).",
    field: "previous_employers",
    extract: (ans, p) => ({ ...p, previous_employers: ans.trim() }),
  },
  {
    topic: "Education Level",
    question:
      "What is your highest level of education? (e.g. 10th pass, 12th pass, ITI, Diploma, Graduate, Post-graduate)",
    field: "education",
    extract: (ans, p) => ({ ...p, education: ans.trim() }),
  },
  {
    topic: "Preferred Work Type",
    question:
      "What kind of gig role are you looking for? (e.g. delivery partner, security guard, housekeeping, warehouse, retail, construction, driver)",
    field: "preferred_role",
    extract: (ans, p) => ({ ...p, preferred_role: ans.trim() }),
  },
  {
    topic: "Location & Commute",
    question:
      "Which area of Bengaluru are you based in, and how far are you willing to commute? (e.g. Koramangala, within 10 km)",
    field: "location",
    extract: (ans, p) => ({ ...p, location: ans.trim() }),
  },
  {
    topic: "Availability & Timing",
    question:
      "When can you work? Choose one: Full-time (8 hrs/day), Part-time (4 hrs/day), Flexible (varies), or Night shift.",
    field: "availability",
    extract: (ans, p) => ({ ...p, availability: ans.trim() }),
  },
  {
    topic: "Languages Spoken",
    question:
      "Which languages do you speak? (e.g. Kannada, Hindi, English, Tamil — separate with commas)",
    field: "languages",
    extract: (ans, p) => ({
      ...p,
      languages: ans
        .split(/[,;|\n]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    }),
  },
  {
    topic: "Salary Expectations",
    question: "What is your expected daily pay rate in ₹? (e.g. ₹500/day, ₹700/day)",
    field: "salary_expectation",
    extract: (ans, p) => ({ ...p, salary_expectation: ans.trim() }),
  },
];

const AFFIRMATIONS = ["Got it!", "Thanks!", "Perfect.", "Noted.", "Understood!"];

/**
 * Replay user answers through the same extraction rules as the live interview.
 * Use when the backend marks the interview complete but omits or breaks `extracted_profile`.
 */
export function synthesizeProfileFromUserMessages(userContents: string[]): LocalProfile {
  const interviewer = new LocalInterviewer();
  for (const content of userContents) {
    const trimmed = content.trim();
    if (!trimmed) continue;
    interviewer.reply(trimmed);
  }
  return interviewer.profile;
}

export class LocalInterviewer {
  private stepIndex = 0;
  private partialProfile: Partial<LocalProfile> = {};
  private done = false;
  private _answeredSteps: AnsweredStep[] = [];

  /** Topic label of the CURRENT (not-yet-answered) step. */
  get currentTopic(): string {
    return STEPS[this.stepIndex]?.topic ?? "";
  }

  /** Full question text of the CURRENT step — capture this BEFORE calling reply(). */
  get currentQuestion(): string {
    return STEPS[this.stepIndex]?.question ?? "";
  }

  get isComplete(): boolean {
    return this.done;
  }

  /** All (topic, question, answer) triplets recorded so far. */
  get answeredSteps(): AnsweredStep[] {
    return this._answeredSteps;
  }

  get profile(): LocalProfile {
    return {
      name: this.partialProfile.name ?? "Unknown",
      skills: this.partialProfile.skills ?? [],
      experience_years: this.partialProfile.experience_years ?? 0,
      preferred_role: this.partialProfile.preferred_role ?? "General Labour",
      location: this.partialProfile.location ?? "Bengaluru",
      availability: this.partialProfile.availability ?? "Flexible",
      education: this.partialProfile.education,
      languages: this.partialProfile.languages,
      salary_expectation: this.partialProfile.salary_expectation,
      previous_employers: this.partialProfile.previous_employers,
    };
  }

  openingMessage(): string {
    return STEPS[0].question;
  }

  /**
   * Feed a user reply.
   * Returns { message, isComplete, profile?, answeredStep }
   * Capture currentTopic/currentQuestion BEFORE calling this.
   */
  reply(userAnswer: string): {
    message: string;
    isComplete: boolean;
    profile?: LocalProfile;
    answeredStep: AnsweredStep;
  } {
    const step = STEPS[this.stepIndex];
    if (!step) {
      return {
        message: "All done!",
        isComplete: true,
        profile: this.profile,
        answeredStep: { topic: "", question: "", answer: userAnswer },
      };
    }

    const answeredStep: AnsweredStep = {
      topic: step.topic,
      question: step.question,
      answer: userAnswer.trim(),
    };
    this._answeredSteps.push(answeredStep);

    this.partialProfile = step.extract(userAnswer, this.partialProfile);
    this.stepIndex += 1;

    if (this.stepIndex >= STEPS.length) {
      this.done = true;
      const p = this.profile;
      return {
        message: `Excellent! 🎉 Your profile is all set, ${p.name}. I've captured your skills, experience, and preferences. Your resume is ready to share with recruiters!`,
        isComplete: true,
        profile: p,
        answeredStep,
      };
    }

    const nextStep = STEPS[this.stepIndex];
    const aff = AFFIRMATIONS[Math.floor(Math.random() * AFFIRMATIONS.length)];
    return {
      message: `${aff} ${nextStep.question}`,
      isComplete: false,
      answeredStep,
    };
  }
}
