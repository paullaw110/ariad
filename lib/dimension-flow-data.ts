import type { CRFinding } from "./cr-findings";
import type { DiscoveryFinding } from "./discovery";
import type { DimensionId } from "./section-state";

/**
 * Mock content the empty-state flows generate when the user completes them.
 *
 * - Connector scans: per (dim, vendor) → a small set of findings the scan would
 *   "discover" and surface to the dim's findings list.
 * - Interview questions: per dim → a list of questions to ask. Each answer
 *   becomes a finding whose body is the user's response.
 *
 * CR confirms reuse the existing CR_FINDINGS data — confirmed CR rows are
 * converted to dim findings by `crFindingToDiscoveryFinding` below.
 */

interface ScanFindingTemplate {
  /** Suffix used in the generated finding id (prefix = `scan-${dim}-${vendor}-`). */
  slug: string;
  title: string;
  category: string;
  version?: string;
  location?: string;
  description: string;
  severity?: DiscoveryFinding["severity"];
}

/** keyed by `${dimensionId}::${vendor}` */
const SCAN_TEMPLATES: Record<string, ScanFindingTemplate[]> = {
  "people::Entra ID": [
    {
      slug: "eng-group",
      title: "Engineering group",
      category: "Identity group",
      version: "47 members",
      description:
        "Largest active group with write access to production resources. Includes both source-system engineers and target-platform engineers.",
      severity: "attention",
    },
    {
      slug: "dba-role",
      title: "Database administrator role",
      category: "RBAC role",
      version: "12 assignees",
      description:
        "Privileged role with cross-environment access. 4 assignees are on the legacy Oracle side; ownership for the new platform is not yet defined.",
      severity: "attention",
    },
    {
      slug: "pii-policy",
      title: "PII access policy",
      category: "Access policy",
      location: "Scoped to HR + Customer Support groups",
      description:
        "Conditional access policy gating PII data. Needs review for the new platform — current scope assumes legacy schema layout.",
    },
  ],
  "governance::Entra ID": [
    {
      slug: "privileged-mfa",
      title: "Privileged MFA coverage",
      category: "Compliance control",
      version: "94%",
      description:
        "Privileged accounts with MFA enforced. The 6% gap is on legacy EOL systems and is documented as a control exception.",
      severity: "attention",
    },
  ],
  "technology::Azure": [
    {
      slug: "vm-inventory",
      title: "Azure VM inventory",
      category: "Compute",
      version: "84 VMs",
      location: "East US + West Europe",
      description:
        "VM scan returned 84 instances across two regions. 23 are unattached managed disks (likely candidates for cleanup pre-migration).",
      severity: "attention",
    },
    {
      slug: "appservice",
      title: "App Service plans",
      category: "PaaS",
      version: "11 plans",
      description:
        "App Service hosting 11 web apps; 3 are on retired SKUs and will require migration before the next Azure deprecation window.",
      severity: "critical",
    },
  ],
};

const INTERVIEW_QUESTION_LIBRARY: Record<
  DimensionId,
  Array<{ id: string; topic: string; prompt: string }>
> = {
  people: [
    {
      id: "iv-people-skills",
      topic: "Skill gaps",
      prompt:
        "Which capabilities will the new platform require that the team doesn't currently have? Hiring vs upskill vs partner — what's the plan?",
    },
    {
      id: "iv-people-readiness",
      topic: "Change readiness",
      prompt:
        "How has this team handled past platform migrations? What worked, what didn't?",
    },
    {
      id: "iv-people-ownership",
      topic: "Runbook ownership",
      prompt:
        "Who owns runbooks for the new platform after cutover? How is on-call coverage split with the legacy team during the transition?",
    },
  ],
  process: [
    {
      id: "iv-process-approval",
      topic: "Approval paths",
      prompt:
        "Walk through the current approval path for a typical change. Where do tickets get stuck, and who breaks ties?",
    },
    {
      id: "iv-process-handoffs",
      topic: "Cross-team handoffs",
      prompt:
        "Which handoffs between teams currently happen out-of-system (Slack, email, hallway)? What breaks because of that?",
    },
    {
      id: "iv-process-manual",
      topic: "Manual steps",
      prompt:
        "List the top 3 manual steps in your current workflow you'd most want to automate, and why they've stayed manual so far.",
    },
  ],
  governance: [
    {
      id: "iv-gov-enforcement",
      topic: "Policy enforcement",
      prompt:
        "Where do stated policies and actual enforcement diverge today? (e.g. policy says MFA-everywhere, reality is 94% coverage.)",
    },
    {
      id: "iv-gov-audits",
      topic: "Audit cadence",
      prompt:
        "What external audits are coming up that the new architecture must clear? Dates, scope, and known gaps.",
    },
    {
      id: "iv-gov-exceptions",
      topic: "Documented exceptions",
      prompt:
        "Which controls have documented exceptions (legacy carve-outs, vendor constraints)? Where are those exceptions tracked?",
    },
  ],
  technology: [
    {
      id: "iv-tech-undocumented",
      topic: "Undocumented systems",
      prompt:
        "What systems would NOT show up in a connector scan? (Shadow IT, scripts on laptops, vendor-managed infra.)",
    },
  ],
  data: [
    {
      id: "iv-data-quality",
      topic: "Data quality",
      prompt:
        "Where do you know your data quality is poor today, and what's the impact downstream?",
    },
  ],
};

export function scanFindingsFor(
  dimensionId: DimensionId,
  vendor: string
): DiscoveryFinding[] {
  const templates = SCAN_TEMPLATES[`${dimensionId}::${vendor}`] ?? [];
  return templates.map((t) => ({
    id: `scan-${dimensionId}-${vendor.toLowerCase().replace(/\W+/g, "-")}-${t.slug}`,
    title: t.title,
    status: "open",
    aiSurfaced: true,
    origin: "connector",
    description: t.description,
    contributorIds: [],
    updatedRelative: "just now",
    category: t.category,
    version: t.version,
    location: t.location,
    severity: t.severity,
  }));
}

export function interviewQuestionsFor(
  dim: DimensionId
): Array<{ id: string; topic: string; prompt: string }> {
  return INTERVIEW_QUESTION_LIBRARY[dim] ?? [];
}

/** Convert a confirmed CR row into a dim finding. */
export function crFindingToDiscoveryFinding(
  cr: CRFinding
): DiscoveryFinding {
  return {
    id: `cr-${cr.id}`,
    title: cr.title,
    status: "confirmed",
    aiSurfaced: false,
    origin: "human",
    description: cr.body,
    contributorIds: [],
    updatedRelative: "just now",
    category: prettySource(cr.source),
  };
}

function prettySource(source: CRFinding["source"]): string {
  switch (source) {
    case "stakeholders":
      return "Customer Relations · Stakeholders";
    case "metrics":
      return "Customer Relations · Metrics";
    case "acceptance":
      return "Customer Relations · Acceptance";
    case "constraints":
      return "Customer Relations · Constraints";
    case "context":
    default:
      return "Customer Relations · Context";
  }
}
