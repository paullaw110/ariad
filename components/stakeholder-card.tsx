"use client";

import { useState } from "react";
import {
  Award,
  Briefcase,
  Check,
  GraduationCap,
  MessageSquare,
  ShieldOff,
  Sprout,
  ThumbsDown,
  User,
  X,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type {
  DiscoveryFinding,
  StakeholderSkillLevel,
  StakeholderStance,
} from "@/lib/discovery";
import { cn } from "@/lib/utils";

import type { Confirmation } from "./dimension-findings-list";

const SKILL_TONE: Record<StakeholderSkillLevel, string> = {
  None: "border-destructive/40 bg-destructive/10 text-destructive",
  Basic: "border-warning/40 bg-warning/10 text-warning",
  Intermediate: "border-card-border bg-muted text-foreground",
  Advanced: "border-success/40 bg-success/10 text-success",
};

const STANCE_META: Record<
  StakeholderStance,
  {
    label: string;
    className: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  Champion: {
    label: "Champion",
    className: "border-success/40 bg-success/10 text-success",
    Icon: Award,
  },
  Cautious: {
    label: "Cautious",
    className: "border-warning/40 bg-warning/10 text-warning",
    Icon: Sprout,
  },
  Neutral: {
    label: "Neutral",
    className: "border-card-border bg-muted text-muted-foreground",
    Icon: User,
  },
  Resistant: {
    label: "Resistant",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
    Icon: ThumbsDown,
  },
};

export function StakeholderCard({
  finding,
  status,
  feedback,
  onStatusChange,
  onFeedbackChange,
}: {
  finding: DiscoveryFinding;
  status: Confirmation;
  feedback: string;
  onStatusChange: (next: Confirmation) => void;
  onFeedbackChange: (body: string) => void;
}) {
  const [showFeedback, setShowFeedback] = useState(false);
  const isConfirmed = status === "confirmed";
  const isRejected = status === "rejected";

  const skill = finding.stakeholderSkill;
  const stance = finding.stakeholderStance;
  const StanceIcon = stance ? STANCE_META[stance].Icon : null;

  const initials = finding.title
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  return (
    <article
      data-finding={finding.id}
      data-status={status}
      data-stakeholder={finding.title}
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-5 transition-colors",
        isConfirmed
          ? "border-success/40"
          : isRejected
          ? "border-destructive/30 opacity-60"
          : stance === "Resistant"
          ? "border-destructive/30"
          : stance === "Cautious"
          ? "border-warning/30"
          : "border-card-border"
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar size="sm" className="size-10">
            <AvatarFallback className="text-sm">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col">
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="text-base font-semibold leading-tight">
                {finding.title}
              </h3>
              {finding.stakeholderRole ? (
                <span className="text-xs text-muted-foreground">
                  {finding.stakeholderRole}
                </span>
              ) : null}
            </div>
            {finding.stakeholderDepartment ? (
              <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <Briefcase className="size-3" />
                {finding.stakeholderDepartment}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {skill ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium",
                SKILL_TONE[skill]
              )}
              title="Cloud-readiness self-assessment"
            >
              <GraduationCap className="size-3" />
              Cloud: {skill}
            </span>
          ) : null}
          {isConfirmed ? (
            <StatusBadge
              label="Confirmed"
              className="border-success/40 bg-success/10 text-success"
              icon={<Check className="size-3" />}
            />
          ) : isRejected ? (
            <StatusBadge
              label="Rejected"
              className="border-destructive/40 bg-destructive/10 text-destructive"
              icon={<X className="size-3" />}
            />
          ) : stance ? (
            <StatusBadge
              label={STANCE_META[stance].label}
              className={STANCE_META[stance].className}
              icon={
                StanceIcon ? <StanceIcon className="size-3" /> : undefined
              }
            />
          ) : null}
        </div>
      </header>

      {/* Body */}
      <p className="rounded-lg border border-border bg-background/40 px-4 py-3 text-sm leading-relaxed text-foreground/90">
        {finding.description}
      </p>

      {/* Owned systems */}
      {finding.ownedSystems && finding.ownedSystems.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
            Owns
          </span>
          {finding.ownedSystems.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 rounded-md border border-card-border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
            >
              {s}
            </span>
          ))}
        </div>
      ) : null}

      {/* Feedback (collapsed by default to keep the card compact) */}
      {!isConfirmed && !isRejected ? (
        showFeedback ? (
          <div className="flex flex-col gap-2">
            <label
              htmlFor={`feedback-${finding.id}`}
              className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
            >
              <MessageSquare className="size-3" />
              Your feedback
            </label>
            <textarea
              id={`feedback-${finding.id}`}
              value={feedback}
              onChange={(e) => onFeedbackChange(e.target.value)}
              rows={2}
              placeholder="Correct role, skills, or add missing stakeholders…"
              className="w-full resize-none rounded-md border border-input bg-card/40 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowFeedback(true)}
            className="inline-flex w-fit items-center gap-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <MessageSquare className="size-3" />
            Add feedback
          </button>
        )
      ) : null}

      <footer className="flex flex-wrap items-center justify-end gap-2">
        {isConfirmed || isRejected ? (
          <button
            type="button"
            onClick={() => onStatusChange("pending")}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            Undo
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onStatusChange("rejected")}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <ShieldOff className="size-3.5" />
              Remove
            </button>
            <button
              type="button"
              onClick={() => onStatusChange("confirmed")}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Check className="size-3.5" />
              Confirm
            </button>
          </>
        )}
      </footer>
    </article>
  );
}

function StatusBadge({
  label,
  className,
  icon,
}: {
  label: string;
  className: string;
  icon?: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium",
        className
      )}
    >
      {icon}
      {label}
    </span>
  );
}
