import type { ChatActionCard } from "@/lib/ariad-chat-store";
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
  /** Optional CTA card shown under the intro (e.g. "Get a guided walkthrough
   *  with AI Interview"). When set on a dim seed, the dim's questions only
   *  render after the user clicks the CTA. */
  startCard?: ChatActionCard;
  /** When true, `questions` are gated behind the startCard CTA. */
  gateQuestionsOnStart?: boolean;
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
      q: "Do the custom .NET APIs have an OpenAPI/Swagger spec we can use to generate the AWS API Gateway definitions?",
      answers: ["All of them", "Some", "None"],
    },
    {
      id: "tech-runtime",
      q: "Which .NET runtime are those APIs on? That decides rehost vs. replatform.",
      answers: [".NET Framework", ".NET 6+", "Mixed"],
    },
    {
      id: "tech-mq",
      q: "Is the IBM MQ broker documented — queues, topics, subscribers — or do we need to trace it live?",
      answers: ["Documented", "Partial", "Needs live tracing"],
    },
    {
      id: "tech-oracle-eos",
      q: "Oracle DB is on extended support to Apr 2026 — is that cutoff firm, or is there a paid extension?",
      answers: ["Firm Apr 2026", "Paid extension", "Unconfirmed"],
    },
    {
      id: "tech-integrations",
      q: "Any integrations outside the AWS landing zone — partner feeds, third-party SaaS — we must preserve?",
      answers: ["None", "A few", "Many"],
    },
  ],
  data: [
    {
      id: "data-warehouse-truth",
      q: "Is the on-prem warehouse the single source of truth for reporting today?",
      answers: ["Yes", "Partly", "No"],
    },
    {
      id: "data-pii",
      q: "Does the migrating data include PII or regulated fields that need masking in AWS?",
      answers: ["Yes", "No", "Need to check"],
    },
    {
      id: "data-volume",
      q: "Roughly how much data moves in the initial cutover?",
      answers: ["< 1 TB", "1–10 TB", "> 10 TB"],
    },
    {
      id: "data-cdc",
      q: "Can we run change-data-capture during cutover, or is a freeze window required?",
      answers: ["CDC is fine", "Freeze window", "Unsure"],
    },
    {
      id: "data-quality",
      q: "Any known quality issues in the transactional sources?",
      answers: ["Clean", "Minor", "Significant"],
    },
  ],
  process: [
    {
      id: "process-reconciliation",
      q: "Is finance reconciliation done manually today?",
      answers: ["Manual", "Partly automated", "Automated"],
    },
    {
      id: "process-handoffs",
      q: "Where's the friction — within teams or between teams?",
      answers: ["Within teams", "Between teams", "Both"],
    },
    {
      id: "process-volume",
      q: "Daily transaction volume through the affected workflow?",
      answers: ["< 1k", "1k–10k", "> 10k"],
    },
    {
      id: "process-sla",
      q: "Is there a hard SLA the migrated process must keep meeting?",
      answers: ["Yes", "Soft target", "None"],
    },
    {
      id: "process-owner",
      q: "Is there a named approver who signs off a completed reconciliation run?",
      answers: ["Named", "Shared", "None"],
    },
  ],
  people: [
    {
      id: "people-abap",
      q: "How many on-staff engineers know SAP ABAP? We'll need them during the dual-run.",
      answers: ["< 5", "5–15", "> 15"],
    },
    {
      id: "people-aws",
      q: "Do we have AWS-certified engineers in-house, or do we need partner/contract help?",
      answers: ["In-house", "Need partner", "Mixed"],
    },
    {
      id: "people-lead",
      q: "Is there a named transformation lead accountable for this outcome?",
      answers: ["Yes", "Acting only", "No"],
    },
    {
      id: "people-gap",
      q: "Where's the biggest skill gap?",
      answers: ["Platform", "Data", "Process", "None obvious"],
    },
    {
      id: "people-change",
      q: "How ready is the org for the change — appetite for new tooling and process?",
      answers: ["High", "Mixed", "Resistant"],
    },
  ],
  governance: [
    {
      id: "gov-residency",
      q: "Are we bound by data-residency rules that constrain the AWS region choice?",
      answers: ["Yes", "Some regions", "No"],
    },
    {
      id: "gov-change-control",
      q: "Is change-control formalized today — CAB, approvals?",
      answers: ["Formal", "Informal", "Ad hoc"],
    },
    {
      id: "gov-audit",
      q: "Does this change need an auditable trail for SOX or regulatory review?",
      answers: ["Required", "Recommended", "No"],
    },
    {
      id: "gov-access",
      q: "Is the production-access approval model for the new AWS environment defined?",
      answers: ["Defined", "In progress", "Undefined"],
    },
    {
      id: "gov-dr",
      q: "Is there a required RPO/RTO the target must meet?",
      answers: ["Defined", "Rough", "None"],
    },
  ],
};

/** Per-dimension line Ariad posts once the interview is fully answered. `{pct}`
 *  is replaced with the live dimension confidence. */
const DIMENSION_COMPLETION: Record<string, string> = {
  technology:
    "That's everything I needed on Technology. Confidence is up to {pct}% — I'll fold these into the migration plan.",
  data: "Thanks — that closes out the Data interview. Confidence is now {pct}%.",
  process:
    "Got the full picture on Process. Confidence is up to {pct}% — the manual steps are where I'd focus automation.",
  people:
    "That covers the People dimension. Confidence is now {pct}% — staffing gaps are logged.",
  governance:
    "Governance interview complete. Confidence is up to {pct}% — constraints are captured.",
};

/** Conversational completion line for a finished dimension interview, or null
 *  for non-dimension sections. */
export function dimensionCompletionLine(
  section: string,
  confidence: number | null
): string | null {
  if (!section.startsWith("discovery.")) return null;
  const dim = section.split(".")[1];
  const tmpl = DIMENSION_COMPLETION[dim];
  if (!tmpl) return null;
  return tmpl.replace("{pct}", confidence != null ? String(confidence) : "—");
}

const DEFAULT_SEED: AriadChatSeed = {
  intro: "Ask me anything about this outcome.",
  questions: [],
};

export function getAriadChatSeed(
  section: string,
  opts?: { outcomeId?: string; liveConfidence?: number | null }
): AriadChatSeed {
  // Discovery dimensions get confidence-aware intros, a "Get a guided
  // walkthrough" start card, and AI-led questions gated behind it.
  if (section.startsWith("discovery.")) {
    const dim = section.split(".")[1];
    const dimQuestions = DIMENSION_QUESTIONS[dim];
    if (dimQuestions) {
      // Prefer the live in-session coverage (moves as answers land); fall back
      // to the static findings-based estimate when state isn't available.
      const confidence =
        opts?.liveConfidence != null
          ? opts.liveConfidence
          : computeDimensionConfidence(opts?.outcomeId, dim);
      const dimLabel = capitalize(dim);
      const intro = `Let's dig into the ${dimLabel} dimension.${
        confidence != null
          ? ` I'm at ${confidence}% confidence here.`
          : ""
      }`;
      return {
        intro,
        questions: dimQuestions,
        gateQuestionsOnStart: true,
        startCard: {
          kind: "start-interview",
          title: "Get a guided walkthrough with AI Interview",
          body: `Ariad will walk you step by step through the ${dimLabel} Dimension`,
          ctaLabel: "Start",
          dimensionId: dim,
        },
      };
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
