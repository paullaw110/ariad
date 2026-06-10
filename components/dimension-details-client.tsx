"use client";

import {
  AlertTriangle,
  Award,
  GraduationCap,
  Layers,
  Link2,
  ThumbsDown,
  Users,
} from "lucide-react";

import { ApprovalGates } from "@/components/approval-gates";
import { AuditFindings } from "@/components/audit-findings";
import { BusinessProcesses } from "@/components/business-processes";
import { ComplianceFrameworks } from "@/components/compliance-frameworks";
import { DataFlows } from "@/components/data-flows";
import { DimensionFindingsList } from "@/components/dimension-findings-list";
import { GovernanceGaps } from "@/components/governance-gaps";
import { SkillGaps } from "@/components/skill-gaps";
import { SystemDependencies } from "@/components/system-dependencies";
import type { Stakeholder } from "@/lib/collaboration";
import type {
  ApprovalGate,
  AuditFinding,
  ComplianceFramework,
  DataFlow,
  DiscoveryFinding,
  GovernanceGap,
  SkillGap,
  StakeholderSkillLevel,
  SystemDependency,
} from "@/lib/discovery";
import { effectiveFinding, useDiscoveryState } from "@/lib/discovery-state";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

type Confirmation = "pending" | "confirmed" | "rejected";

export interface DimensionDetailsClientProps {
  outcomeId: string;
  findings: DiscoveryFinding[];
  stakeholders: Stakeholder[];
  dependencyCount: number;
  dependenciesNeedInfo: number;
  dependencies: SystemDependency[];
  dataFlows: DataFlow[];
  skillGaps: SkillGap[];
  governanceGaps: GovernanceGap[];
  complianceFrameworks: ComplianceFramework[];
  approvalGates: ApprovalGate[];
  auditFindings: AuditFinding[];
  dimensionId: DimensionId;
  dimensionLabel: string;
}

export function DimensionDetailsClient({
  outcomeId,
  findings,
  stakeholders,
  dependencyCount,
  dependenciesNeedInfo,
  dependencies,
  dataFlows,
  skillGaps,
  governanceGaps,
  complianceFrameworks,
  approvalGates,
  auditFindings,
  dimensionId,
  dimensionLabel,
}: DimensionDetailsClientProps) {
  const state = useDiscoveryState();

  const effective = findings.map((f) => effectiveFinding(f, state));

  // Processes are composite objects — pull them into their own section rather
  // than mixing a 7-step flow into the atomic findings list.
  const isProcess = (f: DiscoveryFinding) =>
    Boolean(f.processSteps && f.processSteps.length > 0);
  const processFindings = effective.filter(isProcess);
  const listFindings = effective.filter((f) => !isProcess(f));

  const confirmations: Record<string, Confirmation> = Object.fromEntries(
    effective.map((f) => [
      f.id,
      state.findingConfirmation.get(f.id) ??
        (f.status === "confirmed" ? "confirmed" : "pending"),
    ])
  );

  function setStatus(id: string, next: Confirmation) {
    state.setFindingConfirmation(id, next);
  }

  const total = effective.length;
  const confirmedCount = effective.filter(
    (f) => confirmations[f.id] === "confirmed"
  ).length;
  const criticalCount = effective.filter(
    (f) => f.severity === "critical" && confirmations[f.id] !== "rejected"
  ).length;

  // People dim flips into a stakeholder view: heading is "Key Stakeholders",
  // tiles report stakeholder-relevant signals (skill gap %, change resistance)
  // instead of Systems / Dependencies / Critical.
  const isStakeholderDim = effective.some((f) => Boolean(f.stakeholderRole));

  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {isStakeholderDim ? (
            <PeopleStatTiles
              findings={effective}
              confirmations={confirmations}
              total={total}
            />
          ) : (
            <SystemStatTiles
              total={total}
              dependencyCount={dependencyCount}
              criticalCount={criticalCount}
            />
          )}
        </div>
        <span className="text-xs font-medium tabular-nums text-muted-foreground">
          {confirmedCount}/{total} Approved
        </span>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">
          {isStakeholderDim ? "Key Stakeholders" : "Discovered Systems"}
        </h2>
        <DimensionFindingsList
          outcomeId={outcomeId}
          findings={listFindings}
          stakeholders={stakeholders}
          confirmations={confirmations}
          onStatusChange={setStatus}
          dimensionId={dimensionId}
          dimensionLabel={dimensionLabel}
        />
      </section>

      {processFindings.length > 0 ? (
        <BusinessProcesses
          processes={processFindings}
          stakeholders={stakeholders}
          confirmations={confirmations}
          onStatusChange={setStatus}
          dimensionId={dimensionId}
          dimensionLabel={dimensionLabel}
        />
      ) : null}

      {dependencies.length > 0 ? (
        <SystemDependencies dependencies={dependencies} />
      ) : null}

      {dataFlows.length > 0 ? <DataFlows dataFlows={dataFlows} /> : null}

      {skillGaps.length > 0 ? <SkillGaps skillGaps={skillGaps} /> : null}

      {governanceGaps.length > 0 ? <GovernanceGaps gaps={governanceGaps} /> : null}

      {complianceFrameworks.length > 0 ? (
        <ComplianceFrameworks frameworks={complianceFrameworks} />
      ) : null}

      {approvalGates.length > 0 ? <ApprovalGates gates={approvalGates} /> : null}

      {auditFindings.length > 0 ? <AuditFindings findings={auditFindings} /> : null}
    </>
  );
}

function SystemStatTiles({
  total,
  dependencyCount,
  criticalCount,
}: {
  total: number;
  dependencyCount: number;
  criticalCount: number;
}) {
  return (
    <>
      <StatChip
        icon={<Layers className="size-3" />}
        tone="primary"
        label="Systems"
        value={total}
      />
      <StatChip
        icon={<Link2 className="size-3" />}
        tone="primary"
        label="Dependencies"
        value={dependencyCount}
      />
      <StatChip
        icon={<AlertTriangle className="size-3" />}
        tone={criticalCount > 0 ? "destructive" : "muted"}
        label="Critical"
        value={criticalCount}
      />

    </>
  );
}

const SKILL_SCORE: Record<StakeholderSkillLevel, number> = {
  None: 0,
  Basic: 33,
  Intermediate: 66,
  Advanced: 100,
};

function PeopleStatTiles({
  findings,
  confirmations,
  total,
}: {
  findings: DiscoveryFinding[];
  confirmations: Record<string, "pending" | "confirmed" | "rejected">;
  total: number;
}) {
  const skillScores = findings
    .map((f) => f.stakeholderSkill && SKILL_SCORE[f.stakeholderSkill])
    .filter((n): n is number => typeof n === "number");
  const avgSkill =
    skillScores.length === 0
      ? 0
      : skillScores.reduce((s, n) => s + n, 0) / skillScores.length;
  const skillsGapPct = Math.round(100 - avgSkill);

  const activeFindings = findings.filter(
    (f) => confirmations[f.id] !== "rejected"
  );
  const championCount = activeFindings.filter(
    (f) => f.stakeholderStance === "Champion"
  ).length;
  const resistantCount = activeFindings.filter(
    (f) => f.stakeholderStance === "Resistant"
  ).length;

  return (
    <>
      <StatChip
        icon={<Users className="size-3" />}
        tone="primary"
        label="Stakeholders"
        value={total}
      />
      <StatChip
        icon={<GraduationCap className="size-3" />}
        tone={skillsGapPct >= 60 ? "destructive" : skillsGapPct >= 35 ? "warning" : "success"}
        label="Skills gap"
        value={`${skillsGapPct}%`}
      />
      <StatChip
        icon={<Award className="size-3" />}
        tone={championCount > 0 ? "success" : "muted"}
        label="Champions"
        value={championCount}
      />
      <StatChip
        icon={<ThumbsDown className="size-3" />}
        tone={resistantCount > 0 ? "destructive" : "muted"}
        label="Resistant"
        value={resistantCount}
      />
    </>
  );
}

function StatChip({
  icon,
  tone,
  label,
  value,
}: {
  icon?: React.ReactNode;
  tone: "primary" | "destructive" | "warning" | "muted" | "success";
  label: string;
  value: number | string;
}) {
  const toneClass =
    tone === "destructive"
      ? "border-destructive/40 text-destructive"
      : tone === "warning"
      ? "border-warning/40 text-warning"
      : tone === "primary"
      ? "border-primary/30 text-primary"
      : tone === "success"
      ? "border-success/40 text-success"
      : "border-card-border text-muted-foreground";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border bg-card/60 px-2.5 py-0.5 text-xs",
        toneClass
      )}
    >
      {icon}
      <span className="font-semibold text-foreground">{value}</span>
      <span className="text-muted-foreground">{label}</span>
    </span>
  );
}
