"use client";

import {
  Activity,
  FileCheck,
  Flag,
  Link2,
  ShieldCheck,
  Workflow,
  Zap,
} from "lucide-react";

import type {
  CorrectionImpact,
  DownstreamPhase,
} from "@/lib/correction-impact";
import { cn } from "@/lib/utils";

/**
 * Inline impact preview. Shows the user what their correction will affect
 * BEFORE they commit: which other findings in this dimension may need
 * review, and which downstream phases would regenerate. Used in the Tell
 * Ariad proposal, the pencil edit form, and the Ariad noted strip.
 *
 * Renders nothing when there's no impact — corrections to a finding with
 * no connections shouldn't yell about a clean slate.
 */
export function CorrectionImpactPreview({
  impact,
  tone = "neutral",
}: {
  impact: CorrectionImpact;
  /**
   * "neutral" (default) — pre-apply preview, muted blue
   * "applied" — post-apply ack, success-tinted
   */
  tone?: "neutral" | "applied";
}) {
  const hasRelated = impact.relatedFindings.length > 0;
  const hasDownstream = impact.downstreamSections.length > 0;

  if (!hasRelated && !hasDownstream) return null;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-md border px-3 py-2",
        tone === "applied"
          ? "border-success/30 bg-success/[0.06]"
          : "border-primary/25 bg-background/40"
      )}
    >
      <header className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide">
        <Zap
          className={cn(
            "size-3",
            tone === "applied" ? "text-success" : "text-primary"
          )}
        />
        <span
          className={cn(
            tone === "applied" ? "text-success/90" : "text-primary/80"
          )}
        >
          {tone === "applied" ? "Knock-on effects" : "Applying will affect"}
        </span>
      </header>

      {hasRelated ? (
        <div className="flex flex-col gap-1">
          <p className="text-[10px] text-muted-foreground">
            {impact.relatedFindings.length} finding
            {impact.relatedFindings.length === 1 ? "" : "s"} in this dimension
            {tone === "applied" ? " flagged" : " would be flagged"} for review
          </p>
          <ul className="flex flex-wrap gap-1">
            {impact.relatedFindings.map((r) => (
              <li
                key={r.id}
                className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
              >
                <Link2 className="size-2.5" />
                {r.title}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {hasDownstream ? (
        <div className="flex flex-col gap-1">
          <p className="text-[10px] text-muted-foreground">
            {impact.downstreamSections.length} downstream section
            {impact.downstreamSections.length === 1 ? "" : "s"}
            {tone === "applied" ? " queued to regenerate" : " would regenerate"}
          </p>
          <ul className="flex flex-col gap-0.5">
            {impact.downstreamSections.map((s) => {
              const Icon = PHASE_ICON[s.phase];
              return (
                <li
                  key={s.phase + s.label}
                  className="flex items-start gap-1.5 text-[10px] leading-snug text-muted-foreground"
                >
                  <Icon
                    className={cn(
                      "mt-0.5 size-3 shrink-0",
                      tone === "applied" ? "text-success/80" : "text-primary/80"
                    )}
                  />
                  <span>
                    <span className="font-medium text-foreground/80">
                      {s.label}
                    </span>{" "}
                    — {s.reason}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

const PHASE_ICON: Record<
  DownstreamPhase,
  React.ComponentType<{ className?: string }>
> = {
  orchestrate: Workflow,
  automate: Activity,
  testing: ShieldCheck,
  plan: Flag,
};

// Unused but kept available for future per-phase iconography:
void FileCheck;
