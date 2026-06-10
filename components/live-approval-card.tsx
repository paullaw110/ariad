"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Check, CheckCircle2, CircleAlert, Flag, Lock, MessageSquare } from "lucide-react";

import { useDiscoveryState } from "@/lib/discovery-state";
import { useFeedbackThreadActions } from "@/lib/feedback-threads-store";
import { getOutcome } from "@/lib/outcomes";
import { useEffectiveSectionStatus, nextPhaseAfter } from "@/lib/outcome-status-live";
import { PHASES, getPhase, type PhaseId } from "@/lib/phases";
import { getDiscovery } from "@/lib/discovery";

/**
 * Live, client-side approval card that drives the full phase flow:
 *   - reads effective status (server seed + in-session confirmations)
 *   - on Approve: confirm-all for Discovery, advance phasesApproved, navigate
 *     to next phase
 *   - on the final phase (Plan): mark project complete and return to Overview
 */
export function LiveApprovalCard({
  outcomeId,
  phaseId,
}: {
  outcomeId: string;
  phaseId: PhaseId;
}) {
  const router = useRouter();
  const phase = getPhase(phaseId);
  const sectionLabel = phase?.label ?? phaseId;
  const status = useEffectiveSectionStatus(outcomeId, phaseId);
  const { signOffOutcomePhase } = useFeedbackThreadActions();
  const discoveryState = useDiscoveryState();
  const [busy, setBusy] = useState(false);

  const nextId = nextPhaseAfter(phaseId);
  const nextPhase = nextId ? getPhase(nextId) : null;
  const isFinalPhase = phaseId === "plan";

  function approve() {
    if (busy) return;
    setBusy(true);

    // For Discovery, auto-confirm any remaining open findings so the user
    // can advance without clicking every individual Confirm during the demo.
    if (phaseId === "discovery") {
      const discovery = getDiscovery(outcomeId);
      discovery?.dimensions.forEach((d) =>
        d.findings.forEach((f) => {
          if (f.status === "open") {
            const conf = discoveryState.findingConfirmation.get(f.id);
            if (!conf) discoveryState.setFindingConfirmation(f.id, "confirmed");
          }
        })
      );
    }

    signOffOutcomePhase(outcomeId, phaseId);

    // Navigate to the next phase, or back to overview when finishing.
    const dest = isFinalPhase
      ? `/outcomes/${outcomeId}`
      : nextPhase
      ? `/outcomes/${outcomeId}/${nextPhase.path}`
      : `/outcomes/${outcomeId}`;
    router.push(dest);
  }

  if (status.state === "approved") {
    if (isFinalPhase) {
      return (
        <div className="flex items-start gap-3 rounded-xl border border-success/30 bg-success/5 p-4">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-success/15 text-success">
            <CheckCircle2 className="size-4" />
          </div>
          <div className="flex flex-1 flex-col gap-1">
            <p className="text-sm font-semibold">Project complete</p>
            <p className="text-xs text-muted-foreground">
              All five phases are signed off. The {getOutcome(outcomeId)?.name ?? "outcome"} now lives in execution.
            </p>
          </div>
        </div>
      );
    }
    return (
      <div className="flex items-start gap-3 rounded-xl border border-success/30 bg-success/5 p-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-success/15 text-success">
          <Check className="size-4" />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm font-semibold">{sectionLabel} signed off</p>
          <p className="text-xs text-muted-foreground">
            {nextPhase ? `${nextPhase.label} is unlocked.` : "Downstream phases unlocked."}
          </p>
        </div>
        {nextPhase ? (
          <button
            type="button"
            onClick={() =>
              router.push(`/outcomes/${outcomeId}/${nextPhase.path}`)
            }
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-card-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go to {nextPhase.label}
            <ArrowRight className="size-3" />
          </button>
        ) : null}
      </div>
    );
  }

  if (status.state === "awaiting_upstream") {
    // Find which phase blocks this one — the first not-yet-approved phase
    // before this one.
    return (
      <div className="flex items-start gap-3 rounded-xl border border-card-border bg-card p-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Lock className="size-4" />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm font-semibold">{sectionLabel} is locked</p>
          <p className="text-xs text-muted-foreground">
            Upstream phases need to be signed off before this one unlocks.
          </p>
        </div>
      </div>
    );
  }

  const approveLabel = isFinalPhase
    ? "Complete project"
    : `Approve & generate ${nextPhase?.label ?? "next phase"}`;
  const ApproveIcon = isFinalPhase ? Flag : Check;

  if (status.state === "needs_you") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-warning">
          <CircleAlert className="size-4" />
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <div>
            <p className="text-sm font-semibold">
              {status.count} item{status.count === 1 ? "" : "s"} need your input
            </p>
            <p className="text-xs text-muted-foreground">
              {phaseId === "discovery"
                ? "Approve or reject each finding, or approve the whole phase to auto-approve what's left and continue."
                : `Review and approve to generate ${nextPhase?.label ?? "the next phase"}.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={approve}
              disabled={busy}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              <ApproveIcon className="size-3.5" />
              {approveLabel}
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <MessageSquare className="size-3.5" />
              Request changes
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status.state === "ready_for_approval") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <Check className="size-4" />
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <div>
            <p className="text-sm font-semibold">
              {sectionLabel} is ready for approval
            </p>
            <p className="text-xs text-muted-foreground">
              {isFinalPhase
                ? "Approving will mark the project complete."
                : `Approving will generate ${nextPhase?.label ?? "downstream"} recommendations.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={approve}
              disabled={busy}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              <ApproveIcon className="size-3.5" />
              {approveLabel}
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <MessageSquare className="size-3.5" />
              Request changes
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Fallback — keep the simple stat line so the user always sees the phase
  // header rather than nothing.
  void PHASES;
  return null;
}
