import type { CRFinding } from "./cr-findings";
import type {
  DiscoveryFinding,
  StakeholderSkillLevel,
  StakeholderStance,
} from "./discovery";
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
  /** Optional stakeholder profile — when present the resulting finding
   *  renders as a stakeholder card on the People dim. */
  stakeholder?: {
    role: string;
    department: string;
    skill: StakeholderSkillLevel;
    stance: StakeholderStance;
    ownedSystems: string[];
  };
}

/** keyed by `${dimensionId}::${vendor}` */
const SCAN_TEMPLATES: Record<string, ScanFindingTemplate[]> = {
  // People — discovered from group memberships + role assignments in
  // Entra ID, and from code ownership in GitHub (proxy for Custom .NET APIs).
  // Each template carries a stakeholder profile so the resulting findings
  // render as stakeholder cards.
  "people::Entra ID": [
    {
      slug: "sarah-chen",
      title: "Sarah Chen",
      category: "VP Data Engineering",
      description:
        "Primary sponsor for modernization. Has Azure fundamentals certification. Key decision maker for technical direction.",
      stakeholder: {
        role: "VP Data Engineering",
        department: "Engineering",
        skill: "Intermediate",
        stance: "Champion",
        ownedSystems: ["SAP ERP", "Custom .NET APIs"],
      },
    },
    {
      slug: "anika-patel",
      title: "Anika Patel",
      category: "Senior Data Engineer",
      description:
        "Owns the HR + Procurement schemas. Skeptical of timeline; flagged schema drift unresolved.",
      stakeholder: {
        role: "Senior Data Engineer",
        department: "Data",
        skill: "Basic",
        stance: "Resistant",
        ownedSystems: ["SAP ERP", "HR + Procurement schemas"],
      },
    },
  ],
  "people::GitHub": [
    {
      slug: "david-park",
      title: "David Park",
      category: "Cloud Architecture Lead",
      description:
        "Top contributor to the cloud infra repos. Already approved the equivalent migration coordinator pattern.",
      stakeholder: {
        role: "Cloud Architecture Lead",
        department: "Engineering",
        skill: "Advanced",
        stance: "Champion",
        ownedSystems: ["Custom .NET APIs", "AWS", "Azure"],
      },
    },
    {
      slug: "james-rodriguez",
      title: "James Rodriguez",
      category: "DBA Lead",
      description:
        "Owns the legacy database fleet and migration scripts. Needs upskilling on cloud-native data services before cutover.",
      stakeholder: {
        role: "DBA Lead",
        department: "IT Operations",
        skill: "Basic",
        stance: "Cautious",
        ownedSystems: ["Custom .NET APIs", "Oracle Database", "SQL Server"],
      },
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
  return templates.map((t) => {
    const base: DiscoveryFinding = {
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
    };
    if (t.stakeholder) {
      return {
        ...base,
        stakeholderRole: t.stakeholder.role,
        stakeholderDepartment: t.stakeholder.department,
        stakeholderSkill: t.stakeholder.skill,
        stakeholderStance: t.stakeholder.stance,
        ownedSystems: t.stakeholder.ownedSystems,
      };
    }
    return base;
  });
}

export function interviewQuestionsFor(
  dim: DimensionId
): Array<{ id: string; topic: string; prompt: string }> {
  return INTERVIEW_QUESTION_LIBRARY[dim] ?? [];
}

/** Convert a confirmed CR row into a dim finding. CR rows that carry a
 *  stakeholder profile produce stakeholder-shaped findings; the rest become
 *  plain text findings (system-card layout). */
export function crFindingToDiscoveryFinding(
  cr: CRFinding
): DiscoveryFinding {
  const base: DiscoveryFinding = {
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
  if (cr.stakeholder) {
    return {
      ...base,
      // Override category — stakeholder cards have their own subtitle slot.
      category: cr.stakeholder.role,
      stakeholderRole: cr.stakeholder.role,
      stakeholderDepartment: cr.stakeholder.department,
      stakeholderSkill: cr.stakeholder.skill,
      stakeholderStance: cr.stakeholder.stance,
      ownedSystems: cr.stakeholder.ownedSystems,
    };
  }
  return base;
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
