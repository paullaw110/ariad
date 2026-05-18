import { getDiscovery } from "@/lib/discovery";

/** A question Ariad asks the user, with finite-answer chips that move the
 *  dimension's confidence forward. The user can also reply free-form in the
 *  textarea — these are just the fast path. */
export interface AriadQuestion {
  id: string;
  q: string;
  answers: string[];
}

export interface AriadChatSeed {
  /** Opening message from Ariad. May reference current confidence. */
  intro: string;
  /** Ariad's interview questions for this tab. Empty array → general tab,
   *  user can just chat. */
  questions: AriadQuestion[];
}

interface BaseSeed {
  intro: string;
  questions: AriadQuestion[];
}

const SEEDS: Record<string, BaseSeed> = {
  overview: {
    intro:
      "Hi — I can help you triage this outcome. I'll keep an eye on what needs your decision and surface anything that's blocked.",
    questions: [
      {
        id: "overview-priority",
        q: "Want me to focus on what's blocking the next phase?",
        answers: ["Yes, prioritize blockers", "Show me everything", "Later"],
      },
      {
        id: "overview-summary",
        q: "Should I give you a quick status read?",
        answers: ["Yes", "Not now"],
      },
    ],
  },
  summary: {
    intro:
      "I can walk you through this outcome at a glance — costs, risks, milestones.",
    questions: [
      {
        id: "summary-focus",
        q: "Which view is most useful right now?",
        answers: ["Bottom line", "Risks", "Cost & timeline"],
      },
    ],
  },
  discovery: {
    intro:
      "I can help you make sense of the current state across all five dimensions.",
    questions: [
      {
        id: "discovery-focus",
        q: "Which dimension should we tackle first?",
        answers: ["The lowest-confidence one", "Walk me through all five", "I'll pick"],
      },
    ],
  },
  "discovery.connectors": {
    intro:
      "I can help you reason about your sources. Healthy connectors give me the data I need to raise confidence everywhere else.",
    questions: [
      {
        id: "connectors-priority",
        q: "Want me to flag connectors that need attention?",
        answers: ["Yes, show me", "Only critical ones", "I'll check myself"],
      },
    ],
  },
  "discovery.gap": {
    intro:
      "Let's look at the gap between current and target state. I can rank the deltas if that helps.",
    questions: [
      {
        id: "gap-rank",
        q: "How should I rank the gaps?",
        answers: ["By impact", "By effort", "By risk"],
      },
    ],
  },
  orchestrate: {
    intro:
      "I can help you reason about phases, tasks, and the critical path.",
    questions: [
      {
        id: "orchestrate-shape",
        q: "Want me to lay out the phasing or focus on a specific phase?",
        answers: ["Lay it out", "Phase 1 only", "Critical path"],
      },
    ],
  },
  automate: {
    intro:
      "Let's talk about the infrastructure we'll need. Each resource here traces back to a discovery gap.",
    questions: [
      {
        id: "automate-cost",
        q: "What angle do you care about?",
        answers: ["Monthly run-rate", "Risk", "Mapping to findings"],
      },
    ],
  },
  testing: {
    intro: "Let's walk through the validation gates.",
    questions: [
      {
        id: "testing-focus",
        q: "Which gates do you want to look at?",
        answers: ["What blocks go-live", "Cutover gates", "All of them"],
      },
    ],
  },
  plan: {
    intro: "I can summarize the full transformation plan.",
    questions: [
      {
        id: "plan-view",
        q: "What would you like first?",
        answers: ["Milestones", "Sign-off chain", "Rollout shape"],
      },
    ],
  },
};

/** Per-dimension Ariad-led interview questions. These are the highest-leverage
 *  asks for raising confidence on the dimension. Answer chips give finite,
 *  fast paths; the textarea remains for free-form replies. */
const DIMENSION_QUESTIONS: Record<string, AriadQuestion[]> = {
  technology: [
    {
      id: "tech-openapi",
      q: "Do the .NET APIs have an OpenAPI spec?",
      answers: ["Yes", "No", "Partial"],
    },
    {
      id: "tech-mq-docs",
      q: "Is the IBM MQ broker documented (queues, subscribers)?",
      answers: ["Yes", "No", "Unsure"],
    },
    {
      id: "tech-oracle-eos",
      q: "Have you confirmed Oracle DB extended-support cutoff?",
      answers: ["Confirmed Apr 2026", "Different date", "Don't know"],
    },
  ],
  data: [
    {
      id: "data-warehouse-truth",
      q: "Is the warehouse the source of truth for reporting today?",
      answers: ["Yes", "No", "Partly"],
    },
    {
      id: "data-pii",
      q: "Does any of this data include PII or regulated fields?",
      answers: ["Yes", "No", "Need to check"],
    },
    {
      id: "data-volume",
      q: "Roughly how much data are we moving?",
      answers: ["< 1 TB", "1–10 TB", "> 10 TB"],
    },
  ],
  process: [
    {
      id: "process-reconciliation",
      q: "Is reconciliation done manually today?",
      answers: ["Yes", "Partially automated", "Fully automated"],
    },
    {
      id: "process-handoffs",
      q: "Where's the friction — within teams or between teams?",
      answers: ["Within teams", "Between teams", "Both"],
    },
  ],
  people: [
    {
      id: "people-abap",
      q: "How many engineers on staff know SAP ABAP?",
      answers: ["< 5", "5–15", "> 15"],
    },
    {
      id: "people-lead",
      q: "Do you have a named transformation lead?",
      answers: ["Yes", "No", "Acting only"],
    },
    {
      id: "people-skills-gap",
      q: "Where's the biggest skill gap?",
      answers: ["Platform", "Data", "Process", "None obvious"],
    },
  ],
  governance: [
    {
      id: "gov-residency",
      q: "Are you bound by data-residency rules?",
      answers: ["Yes", "No", "Some regions"],
    },
    {
      id: "gov-change-control",
      q: "Is change-control formalized today?",
      answers: ["Yes", "Informal", "Ad hoc"],
    },
    {
      id: "gov-audit",
      q: "Do you need an audit trail for this change?",
      answers: ["Yes", "No", "Recommended"],
    },
  ],
};

const DEFAULT_SEED: AriadChatSeed = {
  intro: "Ask me anything about this outcome.",
  questions: [],
};

export function getAriadChatSeed(
  section: string,
  opts?: { outcomeId?: string }
): AriadChatSeed {
  // Discovery dimensions get confidence-aware intros and AI-led questions
  if (section.startsWith("discovery.")) {
    const dim = section.split(".")[1];
    const dimQuestions = DIMENSION_QUESTIONS[dim];
    if (dimQuestions) {
      const confidence = computeDimensionConfidence(opts?.outcomeId, dim);
      const dimLabel = capitalize(dim);
      const intro =
        confidence != null
          ? `I'm at ${confidence}% confidence on ${dimLabel}. To raise that, I'd want to know a few things — or you can just ask me anything.`
          : `Let's dig into the ${dimLabel.toLowerCase()} dimension. I have a few questions that would help me raise confidence here.`;
      return { intro, questions: dimQuestions };
    }
  }
  return SEEDS[section] ?? DEFAULT_SEED;
}

function computeDimensionConfidence(
  outcomeId: string | undefined,
  dim: string
): number | null {
  if (!outcomeId) return null;
  const discovery = getDiscovery(outcomeId);
  const dimension = discovery?.dimensions.find((d) => d.id === dim);
  if (!dimension || dimension.findings.length === 0) return null;
  const confirmed = dimension.findings.filter(
    (f) => f.status === "confirmed"
  ).length;
  return Math.round((confirmed / dimension.findings.length) * 100);
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Canned acknowledgement after the user picks an answer chip. Section-keyed
 *  so the reply tone matches the tab. */
const ANSWER_REPLIES: Record<string, string[]> = {
  technology: [
    "Got it — that bumps Technology confidence. Next question coming up.",
    "Logged. That answers one of my open questions on Technology.",
  ],
  data: [
    "Thanks — that gives me what I need on Data. Confidence ticked up.",
    "Logged. I'll factor that into the Data confidence score.",
  ],
  process: [
    "Got it — that's useful for the Process view.",
    "Thanks. That clarifies where to focus on Process.",
  ],
  people: [
    "Logged. That helps me reason about staffing.",
    "Thanks — that updates my view of the People dimension.",
  ],
  governance: [
    "Got it. I'll factor that into the Governance constraints.",
    "Thanks — that confirms one of my open Governance assumptions.",
  ],
};

const DEFAULT_ANSWER_REPLIES = [
  "Got it — thanks. Want to keep going?",
  "Logged. That's helpful context.",
];

export function answerReply(section: string): string {
  if (section.startsWith("discovery.")) {
    const dim = section.split(".")[1];
    const pool = ANSWER_REPLIES[dim] ?? DEFAULT_ANSWER_REPLIES;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  return DEFAULT_ANSWER_REPLIES[
    Math.floor(Math.random() * DEFAULT_ANSWER_REPLIES.length)
  ];
}

/** Reply to a free-form (textarea) message. Different pool from answerReply so
 *  the assistant's voice changes when the user asks vs. answers. */
const FREEFORM_REPLIES: Record<string, string[]> = {
  overview: [
    "I'm watching three things across this outcome — change requests, discovery findings, and stalled phases. Want me to walk through them?",
    "Based on what I see, the next move is clearing the pending change requests. Everything else is queued behind that.",
  ],
  summary: [
    "Plan covers four phases. Heaviest lift is in orchestrate. Want me to drill into a specific area?",
    "Top-of-mind risks are still on the data side — staleness and ownership.",
  ],
  discovery: [
    "Discovery is roughly two-thirds complete. Technology and Data are strongest; People still needs interviews.",
    "Want me to start the interview for the lowest-confidence dimension?",
  ],
  "discovery.connectors": [
    "Most connectors are healthy. Two of the older ETL pipes have drifted from their schemas.",
    "Nothing critical is broken, but a couple are stale enough that I'd treat their findings as low-confidence.",
  ],
  "discovery.gap": [
    "Biggest delta is Data maturity → target. Closing that early de-risks everything downstream.",
    "Quickest wins are in Process — a couple of automations could shift the score meaningfully.",
  ],
  orchestrate: [
    "Four phases, AI agents handle roughly 60% of tasks by count. Critical path runs through cutover validation.",
    "Phase 2 is the densest — that's where I'd expect the most coordination cost.",
  ],
  automate: [
    "Run-rate is dominated by the data lake and the workflow runtime.",
    "Each resource I've proposed traces back to a finding — happy to walk you through any of them.",
  ],
  testing: [
    "Three gate clusters: pre-cutover, during cutover, post. Post-cutover validation blocks sign-off.",
    "Data-parity checks are the most at-risk gates.",
  ],
  plan: [
    "Milestones land at the end of each phase. Sign-off rolls up to the outcome owner with approver review.",
    "Rollout is staged by region; the second region has the tightest acceptance window.",
  ],
};

const DIMENSION_FREEFORM: Record<string, string[]> = {
  technology: [
    "Technology coverage is solid on the cloud side; on-prem inventory has a few gaps I've flagged.",
    "I'd prioritize closing integration risks before locking phasing — they're most likely to shift the timeline.",
  ],
  data: [
    "Data lives across three primary stores. Warehouse quality is fine; transactional sources are the weak spot.",
    "I'd lean on the warehouse contract as the source of truth.",
  ],
  process: [
    "Most affected workflows are in finance ops. Reconciliation is the biggest manual lift.",
    "Friction clusters around handoffs between teams, not within them.",
  ],
  people: [
    "Ownership is clear at the leadership level but fuzzy in the middle. Skill gaps are mainly on the platform side.",
    "I'd consider a transformation lead and a data engineer before we lock orchestrate.",
  ],
  governance: [
    "The two policies that bind us most are data residency and change-control.",
    "Compliance constraints are tractable — nothing I've seen forces a redesign.",
  ],
};

const DEFAULT_FREEFORM = [
  "Based on what I can see in this view, the answer depends on which dimension you want to anchor on.",
  "Good question — I'd need to look across a few findings to give you a confident answer.",
];

export function freeformReply(section: string, _text: string): string {
  if (section.startsWith("discovery.")) {
    const dim = section.split(".")[1];
    const pool = DIMENSION_FREEFORM[dim] ?? DEFAULT_FREEFORM;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const pool = FREEFORM_REPLIES[section] ?? DEFAULT_FREEFORM;
  return pool[Math.floor(Math.random() * pool.length)];
}
