import type { StudioStepId } from "./outcomes";

export type Role = "owner" | "approver" | "contributor" | "viewer";

export interface RoleDefinition {
  id: Role;
  label: string;
  short: string;
  description: string;
  permissions: string[];
}

export const ROLE_DEFINITIONS: Record<Role, RoleDefinition> = {
  owner: {
    id: "owner",
    label: "Outcome Owner",
    short: "Owner",
    description: "Broad control and accountability over this outcome.",
    permissions: [
      "Edit any section of the outcome",
      "Approve or reject feedback from any role",
      "Invite and assign roles",
      "Sign off the transformation plan",
    ],
  },
  approver: {
    id: "approver",
    label: "Approver",
    short: "Approver",
    description: "Validates feedback before it changes the source of truth.",
    permissions: [
      "Approve or reject contributor feedback",
      "Re-approve affected downstream items",
      "Comment on any section",
      "Cannot edit content directly",
    ],
  },
  contributor: {
    id: "contributor",
    label: "Contributor",
    short: "Contributor",
    description: "Adds information and submits feedback for review.",
    permissions: [
      "Add new findings to Discovery",
      "Submit feedback on any section",
      "Comment on any section",
      "Cannot overwrite approved content",
    ],
  },
  viewer: {
    id: "viewer",
    label: "Viewer",
    short: "Viewer",
    description: "Read-only stakeholder kept in the loop.",
    permissions: [
      "View the outcome and all sections",
      "Subscribe to notifications",
      "Cannot edit or submit feedback",
    ],
  },
};

export interface Stakeholder {
  id: string;
  name: string;
  title: string;
  email: string;
  role: Role;
  avatarHue: number;
  lastActiveRelative: string;
}

export type FeedbackStatus = "pending" | "accepted" | "rejected";

export interface FeedbackImpact {
  step: StudioStepId;
  label: string;
  hint: string;
}

export interface FeedbackItem {
  id: string;
  submittedBy: string;
  submittedByRole: Role;
  submittedRelative: string;
  status: FeedbackStatus;
  targetStep: StudioStepId;
  targetStepLabel: string;
  targetSection: string;
  /** Section anchor matching rail item ids — drives inspector filtering. e.g. "overview", "discovery", "discovery.governance", "orchestrate". */
  section: string;
  summary: string;
  currentValue: string;
  proposedValue: string;
  rationale: string;
  downstreamImpact: FeedbackImpact[];
  decisionBy?: string;
  decisionRelative?: string;
}

export interface OutcomeCollaboration {
  outcomeId: string;
  stakeholders: Stakeholder[];
  feedback: FeedbackItem[];
}

export const COLLABORATION: Record<string, OutcomeCollaboration> = {
  "ai-ml-platform-deployment": {
    outcomeId: "ai-ml-platform-deployment",
    stakeholders: [
      {
        id: "anika-patel",
        name: "Anika Patel",
        title: "Director of Data Science",
        email: "anika.patel@broadcom.com",
        role: "owner",
        avatarHue: 150,
        lastActiveRelative: "1w ago",
      },
      {
        id: "ravi-mehra",
        name: "Ravi Mehra",
        title: "Principal ML Engineer",
        email: "ravi.mehra@broadcom.com",
        role: "approver",
        avatarHue: 250,
        lastActiveRelative: "1w ago",
      },
      {
        id: "sarah-chen",
        name: "Sarah Chen",
        title: "VP of Data Engineering",
        email: "sarah.chen@broadcom.com",
        role: "approver",
        avatarHue: 200,
        lastActiveRelative: "1w ago",
      },
      {
        id: "priya-balan",
        name: "Priya Balan",
        title: "Platform Operations Lead",
        email: "priya.balan@broadcom.com",
        role: "contributor",
        avatarHue: 90,
        lastActiveRelative: "1w ago",
      },
      {
        id: "lee-watanabe",
        name: "Lee Watanabe",
        title: "VP, Customer Engineering",
        email: "lee.watanabe@broadcom.com",
        role: "viewer",
        avatarHue: 100,
        lastActiveRelative: "2w ago",
      },
    ],
    feedback: [
      {
        id: "aiml-fb-1",
        submittedBy: "Ravi Mehra",
        submittedByRole: "approver",
        submittedRelative: "5w ago",
        status: "accepted",
        decisionBy: "Anika Patel",
        decisionRelative: "5w ago",
        targetStep: "automate",
        targetStepLabel: "Automate → Inference fleet",
        targetSection: "Reserved capacity",
        section: "automate",
        summary: "Reserve 4× H100s on top of the 12× A100 baseline",
        currentValue: "Reserved: 12× A100, 0× H100",
        proposedValue: "Reserved: 12× A100, 4× H100",
        rationale:
          "H100 reservation closes the latency margin on the two largest-context agents and protects us through Q4.",
        downstreamImpact: [],
      },
      {
        id: "aiml-fb-2",
        submittedBy: "Sarah Chen",
        submittedByRole: "approver",
        submittedRelative: "3w ago",
        status: "accepted",
        decisionBy: "Anika Patel",
        decisionRelative: "3w ago",
        targetStep: "testing",
        targetStepLabel: "Testing → Eval coverage",
        targetSection: "Adversarial set",
        section: "testing",
        summary: "Expand the red-team adversarial set to 100% intent coverage",
        currentValue: "Adversarial set covers 78% of intents",
        proposedValue: "Adversarial set covers 100% of intents",
        rationale: "Required for Governance sign-off on agent registry.",
        downstreamImpact: [],
      },
    ],
  },
  "security-compliance-overhaul": {
    outcomeId: "security-compliance-overhaul",
    stakeholders: [
      {
        id: "maria-thompson",
        name: "Maria Thompson",
        title: "Head of Security",
        email: "maria.thompson@broadcom.com",
        role: "owner",
        avatarHue: 340,
        lastActiveRelative: "4h ago",
      },
      {
        id: "evan-okafor",
        name: "Evan Okafor",
        title: "GRC Manager",
        email: "evan.okafor@broadcom.com",
        role: "approver",
        avatarHue: 20,
        lastActiveRelative: "8h ago",
      },
      {
        id: "yuki-tanaka",
        name: "Yuki Tanaka",
        title: "VP, Legal & Privacy",
        email: "yuki.tanaka@broadcom.com",
        role: "approver",
        avatarHue: 310,
        lastActiveRelative: "1d ago",
      },
      {
        id: "marcus-li",
        name: "Marcus Li",
        title: "Senior Security Engineer",
        email: "marcus.li@broadcom.com",
        role: "contributor",
        avatarHue: 60,
        lastActiveRelative: "2h ago",
      },
      {
        id: "rebecca-osei",
        name: "Rebecca Osei",
        title: "IT Operations Manager",
        email: "rebecca.osei@broadcom.com",
        role: "contributor",
        avatarHue: 130,
        lastActiveRelative: "6h ago",
      },
      {
        id: "lee-watanabe",
        name: "Lee Watanabe",
        title: "VP, Customer Engineering",
        email: "lee.watanabe@broadcom.com",
        role: "viewer",
        avatarHue: 100,
        lastActiveRelative: "3d ago",
      },
    ],
    feedback: [
      {
        id: "sec-fb-1",
        submittedBy: "Evan Okafor",
        submittedByRole: "approver",
        submittedRelative: "12h ago",
        status: "pending",
        targetStep: "plan",
        targetStepLabel: "Transformation Plan → Attestation window",
        targetSection: "External auditor schedule",
        section: "plan",
        summary: "Lock the auditor's final review window to June 22-26",
        currentValue: "Final review TBD (within audit window 2026-06-30)",
        proposedValue: "Final review confirmed: 2026-06-22 to 2026-06-26",
        rationale:
          "Auditor confirmed availability. Locking it in protects our 2026-06-30 deadline against further slippage.",
        downstreamImpact: [
          {
            step: "plan",
            label: "Transformation Plan",
            hint: "GRC sign-off scheduled the day after auditor exit interview",
          },
        ],
      },
      {
        id: "sec-fb-2",
        submittedBy: "Marcus Li",
        submittedByRole: "contributor",
        submittedRelative: "2d ago",
        status: "accepted",
        decisionBy: "Maria Thompson",
        decisionRelative: "1d ago",
        targetStep: "automate",
        targetStepLabel: "Automate → Identity",
        targetSection: "Privileged MFA coverage",
        section: "automate",
        summary: "Document legacy carve-outs for the 6% of privileged accounts without MFA",
        currentValue: "Privileged MFA coverage: 94% (6% on EOL systems)",
        proposedValue: "Document carve-outs + EOL plan; treat as a control exception",
        rationale: "Auditors will ask. Better to lead with the carve-out documentation than be discovered.",
        downstreamImpact: [],
      },
    ],
  },
  "customer-experience-modernization": {
    outcomeId: "customer-experience-modernization",
    stakeholders: [
      {
        id: "james-rodriguez",
        name: "James Rodriguez",
        title: "Head of Digital Experience",
        email: "james.rodriguez@broadcom.com",
        role: "owner",
        avatarHue: 30,
        lastActiveRelative: "1d ago",
      },
      {
        id: "ana-velez",
        name: "Ana Velez",
        title: "VP, Brand",
        email: "ana.velez@broadcom.com",
        role: "approver",
        avatarHue: 340,
        lastActiveRelative: "2d ago",
      },
      {
        id: "yuki-tanaka",
        name: "Yuki Tanaka",
        title: "VP, Legal & Privacy",
        email: "yuki.tanaka@broadcom.com",
        role: "approver",
        avatarHue: 310,
        lastActiveRelative: "3d ago",
      },
      {
        id: "kofi-asare",
        name: "Kofi Asare",
        title: "Principal Frontend Engineer",
        email: "kofi.asare@broadcom.com",
        role: "contributor",
        avatarHue: 220,
        lastActiveRelative: "4h ago",
      },
    ],
    feedback: [
      {
        id: "cx-fb-1",
        submittedBy: "Kofi Asare",
        submittedByRole: "contributor",
        submittedRelative: "3h ago",
        status: "pending",
        targetStep: "discovery",
        targetStepLabel: "Discovery → Data",
        targetSection: "Third-party tags",
        section: "discovery.data",
        summary: "Open a tag rationalization track with Marketing before Discovery sign-off",
        currentValue: "47 third-party tags across the 4 frontends",
        proposedValue:
          "Target ≤ 12 tags; sequence the pruning before the edge migration so we measure the right baseline.",
        rationale:
          "If we measure performance after the platform swap but before tag pruning, the numbers won't tell us much.",
        downstreamImpact: [
          {
            step: "orchestrate",
            label: "Orchestrate",
            hint: "Adds a Marketing coordination workstream",
          },
          {
            step: "testing",
            label: "Testing & Validation",
            hint: "Performance baselines need a redo after pruning",
          },
        ],
      },
    ],
  },
  "process-automation-initiative": {
    outcomeId: "process-automation-initiative",
    stakeholders: [
      {
        id: "david-park",
        name: "David Park",
        title: "Operations Lead",
        email: "david.park@broadcom.com",
        role: "owner",
        avatarHue: 280,
        lastActiveRelative: "3d ago",
      },
      {
        id: "evan-okafor",
        name: "Evan Okafor",
        title: "GRC Manager",
        email: "evan.okafor@broadcom.com",
        role: "approver",
        avatarHue: 20,
        lastActiveRelative: "5d ago",
      },
      {
        id: "rebecca-osei",
        name: "Rebecca Osei",
        title: "IT Operations Manager",
        email: "rebecca.osei@broadcom.com",
        role: "contributor",
        avatarHue: 130,
        lastActiveRelative: "1d ago",
      },
    ],
    feedback: [],
  },
  "enterprise-data-migration": {
    outcomeId: "enterprise-data-migration",
    stakeholders: [
      {
        id: "sarah-chen",
        name: "Sarah Chen",
        title: "VP of Data Engineering",
        email: "sarah.chen@broadcom.com",
        role: "owner",
        avatarHue: 200,
        lastActiveRelative: "2h ago",
      },
      {
        id: "james-rodriguez",
        name: "James Rodriguez",
        title: "Senior Engineering Manager",
        email: "james.rodriguez@broadcom.com",
        role: "approver",
        avatarHue: 30,
        lastActiveRelative: "5h ago",
      },
      {
        id: "david-park",
        name: "David Park",
        title: "Cloud Architecture Lead",
        email: "david.park@broadcom.com",
        role: "approver",
        avatarHue: 280,
        lastActiveRelative: "1d ago",
      },
      {
        id: "maria-thompson",
        name: "Maria Thompson",
        title: "Security Engineer",
        email: "maria.thompson@broadcom.com",
        role: "contributor",
        avatarHue: 340,
        lastActiveRelative: "30m ago",
      },
      {
        id: "anika-patel",
        name: "Anika Patel",
        title: "Senior Data Engineer",
        email: "anika.patel@broadcom.com",
        role: "contributor",
        avatarHue: 150,
        lastActiveRelative: "1h ago",
      },
      {
        id: "lee-watanabe",
        name: "Lee Watanabe",
        title: "VP, Customer Engineering",
        email: "lee.watanabe@broadcom.com",
        role: "viewer",
        avatarHue: 100,
        lastActiveRelative: "3d ago",
      },
    ],
    feedback: [
      {
        id: "fb-1",
        submittedBy: "Maria Thompson",
        submittedByRole: "contributor",
        submittedRelative: "30m ago",
        status: "pending",
        targetStep: "discovery",
        targetStepLabel: "Discovery → Governance",
        targetSection: "Encryption controls",
        section: "discovery.governance",
        summary:
          "Add encryption-at-rest requirement to Governance findings",
        currentValue:
          "Encryption at rest is not currently listed as a discovery finding under Governance.",
        proposedValue:
          "Add: ‘Encryption at rest required on all 47 source databases (AES-256, customer-managed keys) — currently enforced on 31/47.’",
        rationale:
          "SOC 2 Type II auditors flagged this gap last quarter. Without it surfaced in Discovery, the Automate recommendation will under-scope KMS setup.",
        downstreamImpact: [
          {
            step: "gap",
            label: "Gap Analysis",
            hint: "Adds 1 new gap row (Encryption coverage 66% → 100%)",
          },
          {
            step: "automate",
            label: "Automate",
            hint: "Triggers regen of KMS / key-rotation recommendations",
          },
          {
            step: "testing",
            label: "Testing & Validation",
            hint: "Adds an encryption-coverage validation test",
          },
        ],
      },
      {
        id: "fb-disc-tech-1",
        submittedBy: "David Park",
        submittedByRole: "approver",
        submittedRelative: "2h ago",
        status: "pending",
        targetStep: "discovery",
        targetStepLabel: "Discovery → Technology",
        targetSection: "Source system inventory",
        section: "discovery.technology",
        summary: "Include the 4 Oracle RAC clusters missing from source inventory",
        currentValue: "Inventory lists 43 standalone databases.",
        proposedValue:
          "Inventory lists 43 standalone databases + 4 Oracle RAC clusters (12 nodes total) — bringing the total to 47.",
        rationale:
          "The connector scan from yesterday surfaced 4 RAC clusters that were excluded from the original count because the auto-discovery script only counted primary listeners. The RAC topology materially changes the cutover plan.",
        downstreamImpact: [
          {
            step: "automate",
            label: "Automate",
            hint: "Regenerates failover topology recommendations for clustered sources",
          },
          {
            step: "transformation",
            label: "Transformation Plan",
            hint: "Adds cluster-aware cutover sequencing (~+2h to plan)",
          },
        ],
      },
      {
        id: "fb-disc-data-1",
        submittedBy: "Anika Patel",
        submittedByRole: "contributor",
        submittedRelative: "3h ago",
        status: "pending",
        targetStep: "discovery",
        targetStepLabel: "Discovery → Data",
        targetSection: "PII column classification",
        section: "discovery.data",
        summary: "Flag 12 additional PII columns missed by the auto-classifier",
        currentValue:
          "Auto-classifier identified 184 PII columns across the source databases.",
        proposedValue:
          "184 auto-classified + 12 manually-flagged PII columns (free-text notes fields containing customer identifiers).",
        rationale:
          "The auto-classifier only looks at column names and inferred types. Free-text notes columns in the CRM schema contain customer IDs that need the same masking treatment.",
        downstreamImpact: [
          {
            step: "automate",
            label: "Automate",
            hint: "Adds 12 masking rules to the data pipeline",
          },
          {
            step: "testing",
            label: "Testing & Validation",
            hint: "Adds PII-leak regression tests for the new columns",
          },
        ],
      },
      {
        id: "fb-disc-process-1",
        submittedBy: "James Rodriguez",
        submittedByRole: "approver",
        submittedRelative: "5h ago",
        status: "pending",
        targetStep: "discovery",
        targetStepLabel: "Discovery → Process",
        targetSection: "Change-freeze windows",
        section: "discovery.process",
        summary: "Add quarter-end financial close as a hard freeze window",
        currentValue:
          "Process section lists weekend maintenance windows only.",
        proposedValue:
          "Adds the 5 business days bracketing quarter-end as a hard freeze (no schema changes, no cutover).",
        rationale:
          "Finance ops won't sign off on a cutover during close. We hit this on the last platform migration and lost 2 weeks rescheduling.",
        downstreamImpact: [
          {
            step: "orchestrate",
            label: "Orchestrate",
            hint: "Removes 5 calendar weeks from the cutover-window candidates",
          },
        ],
      },
      {
        id: "fb-2",
        submittedBy: "Anika Patel",
        submittedByRole: "contributor",
        submittedRelative: "1h ago",
        status: "pending",
        targetStep: "overview",
        targetStepLabel: "Outcome Overview → Key Metrics",
        targetSection: "Data volume transferred",
        section: "overview",
        summary: "Update data volume baseline based on latest scan",
        currentValue: "12.4 TB",
        proposedValue: "14.2 TB",
        rationale:
          "Latest connector scan from 2026-05-10 picked up two additional Oracle schemas (HR and Procurement) that weren’t in the original estimate.",
        downstreamImpact: [
          {
            step: "automate",
            label: "Automate",
            hint: "Infrastructure cost estimate updates (~+$11K/mo)",
          },
          {
            step: "transformation",
            label: "Transformation Plan",
            hint: "Cutover window estimate increases by ~45 min",
          },
        ],
      },
      {
        id: "fb-3",
        submittedBy: "David Park",
        submittedByRole: "approver",
        submittedRelative: "1d ago",
        status: "accepted",
        decisionBy: "Sarah Chen",
        decisionRelative: "20h ago",
        targetStep: "orchestrate",
        targetStepLabel: "Orchestrate → Coordination",
        targetSection: "Migration agent ownership",
        section: "orchestrate",
        summary: "Assign the migration coordinator agent to Cloud Architecture",
        currentValue: "Owner: unassigned",
        proposedValue: "Owner: Cloud Architecture Lead (David Park)",
        rationale:
          "Cloud Arch already owns the equivalent in adjacent outcomes; centralizing keeps escalation paths simple.",
        downstreamImpact: [],
      },
    ],
  },
};

export function getCollaboration(
  outcomeId: string
): OutcomeCollaboration | undefined {
  return COLLABORATION[outcomeId];
}

/**
 * Organisation-wide directory of people who have appeared on any outcome.
 * Used by the "Add member" dialog to pick existing team members (the common
 * case) before falling back to inviting someone new by email. De-duplicated
 * by stakeholder id; first occurrence wins for title/role/avatar.
 */
export function getOrgDirectory(): Stakeholder[] {
  const byId = new Map<string, Stakeholder>();
  for (const outcome of Object.values(COLLABORATION)) {
    for (const s of outcome.stakeholders) {
      if (!byId.has(s.id)) byId.set(s.id, s);
    }
  }
  return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
}
