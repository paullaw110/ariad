"use client";

import {
  AlertTriangle,
  Award,
  CircleAlert,
  GraduationCap,
  Layers,
  Link2,
  ThumbsDown,
  Users,
} from "lucide-react";

import { DimensionFindingsList } from "@/components/dimension-findings-list";
import type { Stakeholder } from "@/lib/collaboration";
import type { DiscoveryFinding, StakeholderSkillLevel } from "@/lib/discovery";
import { effectiveFinding, useDiscoveryState } from "@/lib/discovery-state";
import { cn } from "@/lib/utils";

type Confirmation = "pending" | "confirmed" | "rejected";

export interface DimensionDetailsClientProps {
  findings: DiscoveryFinding[];
  stakeholders: Stakeholder[];
  dependencyCount: number;
  dependenciesNeedInfo: number;
}

export function DimensionDetailsClient({
  findings,
  stakeholders,
  dependencyCount,
  dependenciesNeedInfo,
}: DimensionDetailsClientProps) {
  const state = useDiscoveryState();

  // Apply correction patches so the list reflects any inline edits the user
  // has made since the seed was loaded.
  const effective = findings.map((f) => effectiveFinding(f, state));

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
      <section className="grid grid-cols-2 gap-2 md:grid-cols-5">
        {isStakeholderDim ? (
          <PeopleStatTiles
            findings={effective}
            confirmations={confirmations}
            total={total}
            confirmedCount={confirmedCount}
          />
        ) : (
          <SystemStatTiles
            total={total}
            dependencyCount={dependencyCount}
            criticalCount={criticalCount}
            dependenciesNeedInfo={dependenciesNeedInfo}
            confirmedCount={confirmedCount}
          />
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">
          {isStakeholderDim ? "Key Stakeholders" : "Discovered Systems"}
        </h2>
        <DimensionFindingsList
          findings={effective}
          stakeholders={stakeholders}
          confirmations={confirmations}
          onStatusChange={setStatus}
        />
      </section>
    </>
  );
}

function SystemStatTiles({
  total,
  dependencyCount,
  criticalCount,
  dependenciesNeedInfo,
  confirmedCount,
}: {
  total: number;
  dependencyCount: number;
  criticalCount: number;
  dependenciesNeedInfo: number;
  confirmedCount: number;
}) {
  return (
    <>
      <StatTile
        icon={<Layers className="size-3.5" />}
        tone="primary"
        label="Systems"
        value={total}
      />
      <StatTile
        icon={<Link2 className="size-3.5" />}
        tone="primary"
        label="Dependencies"
        value={dependencyCount}
      />
      <StatTile
        icon={<AlertTriangle className="size-3.5" />}
        tone="destructive"
        label="Critical"
        value={criticalCount}
      />
      <StatTile
        icon={<CircleAlert className="size-3.5" />}
        tone="warning"
        label="Deps need info"
        value={dependenciesNeedInfo}
      />
      <StatTile
        tone={confirmedCount === total && total > 0 ? "success" : "muted"}
        label="Confirmed"
        value={`${confirmedCount}/${total}`}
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
  confirmedCount,
}: {
  findings: DiscoveryFinding[];
  confirmations: Record<string, "pending" | "confirmed" | "rejected">;
  total: number;
  confirmedCount: number;
}) {
  // Skills Gap % — average inverse of skill scores. Higher = bigger gap.
  const skillScores = findings
    .map((f) => f.stakeholderSkill && SKILL_SCORE[f.stakeholderSkill])
    .filter((n): n is number => typeof n === "number");
  const avgSkill =
    skillScores.length === 0
      ? 0
      : skillScores.reduce((s, n) => s + n, 0) / skillScores.length;
  const skillsGapPct = Math.round(100 - avgSkill);

  // Change resistance label — based on stance distribution, ignoring rejected.
  const activeFindings = findings.filter(
    (f) => confirmations[f.id] !== "rejected"
  );
  const resistantCount = activeFindings.filter(
    (f) => f.stakeholderStance === "Resistant"
  ).length;
  const cautiousCount = activeFindings.filter(
    (f) => f.stakeholderStance === "Cautious"
  ).length;
  const resistanceScore =
    activeFindings.length === 0
      ? 0
      : (resistantCount * 2 + cautiousCount) / activeFindings.length;
  const resistanceLabel =
    resistanceScore >= 1.2 ? "High" : resistanceScore >= 0.5 ? "Moderate" : "Low";
  const resistanceTone =
    resistanceScore >= 1.2 ? "destructive" : resistanceScore >= 0.5 ? "warning" : "success";

  const championCount = activeFindings.filter(
    (f) => f.stakeholderStance === "Champion"
  ).length;

  return (
    <>
      <StatTile
        icon={<Users className="size-3.5" />}
        tone="primary"
        label="Key Stakeholders"
        value={total}
      />
      <StatTile
        icon={<GraduationCap className="size-3.5" />}
        tone={skillsGapPct >= 60 ? "destructive" : skillsGapPct >= 35 ? "warning" : "success"}
        label="Skills Gap"
        value={`${skillsGapPct}%`}
      />
      <StatTile
        icon={<Award className="size-3.5" />}
        tone="success"
        label="Champions"
        value={championCount}
      />
      <StatTile
        icon={<ThumbsDown className="size-3.5" />}
        tone={resistanceTone}
        label={`${resistanceLabel} resistance`}
        value={resistantCount + cautiousCount}
      />
      <StatTile
        tone={confirmedCount === total && total > 0 ? "success" : "muted"}
        label="Confirmed"
        value={`${confirmedCount}/${total}`}
      />
    </>
  );
}

function StatTile({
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
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg border bg-card/60 px-3 py-2.5",
        toneClass
      )}
    >
      {icon}
      <span className="text-sm font-semibold text-foreground">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
