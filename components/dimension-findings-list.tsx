"use client";

import { Fragment, useState } from "react";
import {
  AlertTriangle,
  Check,
  MessageSquare,
  Server,
  Sparkles,
  X,
} from "lucide-react";

import { CorrectionImpactPreview } from "@/components/correction-impact-preview";
import { FindingExpandedDetail } from "@/components/finding-expanded-detail";
import { ProcessCard } from "@/components/process-card";
import { StakeholderCard } from "@/components/stakeholder-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Stakeholder } from "@/lib/collaboration";
import { computeCorrectionImpact } from "@/lib/correction-impact";
import type {
  DiscoveryFinding,
  FindingPatch,
  FindingSeverity,
} from "@/lib/discovery";
import { useDiscoveryState } from "@/lib/discovery-state";
import {
  useEditFindingRequest,
  useRevealFindingThreadRequest,
} from "@/lib/finding-events";
import { useFindingHistory } from "@/lib/use-finding-history";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

export type Confirmation = "pending" | "confirmed" | "rejected";

const SEVERITY_BADGE: Record<FindingSeverity, { label: string; className: string }> = {
  attention: {
    label: "Attention",
    className: "border-warning/40 bg-warning/10 text-warning",
  },
  critical: {
    label: "Critical",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
};

export function DimensionFindingsList({
  outcomeId,
  findings,
  stakeholders,
  confirmations,
  onStatusChange,
  dimensionId,
  dimensionLabel,
}: {
  outcomeId: string;
  findings: DiscoveryFinding[];
  stakeholders: Stakeholder[];
  confirmations: Record<string, Confirmation>;
  onStatusChange: (id: string, next: Confirmation) => void;
  dimensionId: DimensionId;
  dimensionLabel: string;
}) {
  // Detail expands inline in the main content — one item open at a time.
  const [expandedId, setExpandedId] = useState<string | null>(null);
  // When a card is expanded via its "Comment" button, remember which one so
  // the detail mounts with the comment composer already open.
  const [autoCommentsId, setAutoCommentsId] = useState<string | null>(null);

  // The Inspector's "Open thread →" asks us to expand the finding and open its
  // comments so the thread is actually mounted and visible. (No-op for cards
  // not in this list.)
  useRevealFindingThreadRequest(({ findingId }) => {
    if (!findings.some((f) => f.id === findingId)) return;
    setExpandedId(findingId);
    setAutoCommentsId(findingId);
  });

  void outcomeId;
  return (
    <ul className="flex flex-col gap-2">
      {findings.map((f) => {
        const shared = {
          finding: f,
          stakeholders,
          dimensionId,
          dimensionLabel,
          status: confirmations[f.id] ?? "pending",
          onStatusChange: (next: Confirmation) => onStatusChange(f.id, next),
          expanded: expandedId === f.id,
          autoOpenComments: autoCommentsId === f.id,
          onToggle: () => {
            setExpandedId((cur) => (cur === f.id ? null : f.id));
            setAutoCommentsId(null);
          },
          onOpenComments: () => {
            setExpandedId(f.id);
            setAutoCommentsId(f.id);
          },
        };
        return (
          <li key={f.id}>
            {f.processSteps ? (
              <ProcessCard {...shared} />
            ) : f.stakeholderRole ? (
              <StakeholderCard {...shared} />
            ) : (
              <SystemCard {...shared} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function SystemCard({
  finding,
  stakeholders,
  dimensionId,
  dimensionLabel,
  status,
  onStatusChange,
  expanded,
  onToggle,
  autoOpenComments,
  onOpenComments,
}: {
  finding: DiscoveryFinding;
  stakeholders: Stakeholder[];
  dimensionId: DimensionId;
  dimensionLabel: string;
  status: Confirmation;
  onStatusChange: (next: Confirmation) => void;
  expanded: boolean;
  onToggle: () => void;
  autoOpenComments: boolean;
  onOpenComments: () => void;
}) {
  const state = useDiscoveryState();
  const history = useFindingHistory(finding.id);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<FindingPatch>({});
  const [contextNote, setContextNote] = useState<string | null>(null);

  // Listen for "open edit mode for finding X" requests from the Inspector
  // (Apply-as-correction button on a thread). Match by id; only AI-surfaced
  // findings are editable.
  useEditFindingRequest((detail) => {
    if (detail.findingId !== finding.id) return;
    if (!finding.aiSurfaced) return;
    setDraft({
      title: finding.title,
      version: finding.version,
      location: finding.location,
      description: finding.description,
      category: finding.category,
      severity: finding.severity,
    });
    setContextNote(detail.contextNote ?? null);
    setEditing(true);
  });

  const contributors = stakeholders.filter((s) =>
    finding.contributorIds.includes(s.id)
  );
  // Compact metadata line — category · version · location, divider-separated.
  const metaParts = [
    finding.category,
    finding.version,
    finding.location,
  ].filter(Boolean) as string[];
  const severity = finding.severity;
  const isConfirmed = status === "confirmed";
  const isRejected = status === "rejected";
  const isCorrected = finding.origin === "ai-corrected";
  // Any finding can be conversationally corrected. The pencil/structural edit
  // path is also open to every finding now — the legacy `aiSurfaced` gate is
  // dropped per the conversational-primary plan.
  const canEdit = true;
  // Quiet the unused-binding linter for `canEdit` — the variable is still
  // useful as a single switch if we re-introduce per-finding edit gating.
  void canEdit;

  function startEditing() {
    setDraft({
      title: finding.title,
      version: finding.version,
      location: finding.location,
      description: finding.description,
      category: finding.category,
      severity: finding.severity,
    });
    setEditing(true);
  }

  function cancelEditing() {
    setDraft({});
    setEditing(false);
    setContextNote(null);
  }

  function saveCorrection() {
    state.correctFinding(finding.id, draft);
    setDraft({});
    setEditing(false);
    setContextNote(null);
  }

  // The whole card is the expand/collapse target. Skip clicks on interactive
  // children, on the edit form, and — once expanded — on the detail body, so
  // interacting with the open card doesn't collapse it. Only the header row
  // (data-card-header) toggles when expanded.
  function onRowClick(e: React.MouseEvent<HTMLElement>) {
    if (editing) return;
    const target = e.target as HTMLElement;
    if (target.closest("button, input, textarea, select, a, label")) return;
    if (expanded && !target.closest("[data-card-header]")) return;
    onToggle();
  }

  // Comment / tag / start-a-thread on this exact item, straight from the card.
  // Collapsed only — once expanded, the detail's Tell Assistant + Comment pair
  // takes over (no duplicate). Sits between Reject and Approve to match the
  // product-wide Reject · Comment · Approve order.
  const commentButton = !expanded ? (
    <button
      type="button"
      onClick={onOpenComments}
      title="Comment, tag a teammate, or start a thread on this finding"
      aria-label="Comment on this finding"
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-2.5 text-xs font-medium transition-colors hover:bg-accent hover:text-foreground",
        history.pendingCorrections > 0 ? "text-warning" : "text-muted-foreground"
      )}
    >
      <MessageSquare className="size-3.5" />
      {history.total > 0 ? (
        <span>
          {history.total}
          {history.pendingCorrections > 0 ? " · Pending" : ""}
        </span>
      ) : (
        <span>Comment</span>
      )}
      {history.total > 0 && contributors[0] ? (
        <Avatar size="sm" className="size-5">
          <AvatarFallback
            style={{ backgroundColor: `hsl(${contributors[0].avatarHue}, 35%, 30%)` }}
            className="text-foreground text-[9px]"
          >
            {contributors[0].name
              .split(" ")
              .map((p) => p[0])
              .join("")
              .slice(0, 2)}
          </AvatarFallback>
        </Avatar>
      ) : null}
    </button>
  ) : null;

  return (
    <article
      data-finding={finding.id}
      data-status={status}
      onClick={onRowClick}
      className={cn(
        "flex flex-col gap-3 rounded-lg border bg-card px-4 py-3 transition-colors",
        !expanded && !editing ? "cursor-pointer hover:border-primary/30" : null,
        editing
          ? "border-primary/50 ring-1 ring-primary/30"
          : expanded
          ? "border-primary/40"
          : isConfirmed
          ? "border-success/40"
          : isRejected
          ? "border-card-border opacity-60"
          : "border-card-border"
      )}
    >
      {editing ? (
        // ---- EDIT FORM ----------------------------------------------------
        // The full description still lives here so corrections can touch it,
        // even though the read view no longer shows it inline.
        <>
          {contextNote ? (
            <div className="flex items-start gap-2 rounded-md border border-primary/30 bg-primary/[0.06] px-3 py-2">
              <MessageSquare className="mt-0.5 size-3.5 shrink-0 text-primary" />
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-medium uppercase tracking-wide text-primary/80">
                  Based on the team&apos;s response
                </span>
                <p className="text-xs leading-snug text-foreground/90">
                  {contextNote}
                </p>
              </div>
            </div>
          ) : null}

          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-card-border bg-background/40 text-primary">
                <Server className="size-4" />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <input
                  type="text"
                  value={draft.title ?? ""}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, title: e.target.value }))
                  }
                  className="rounded-md border border-input bg-card/40 px-2 py-1 text-base font-semibold leading-tight outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                />
                <input
                  type="text"
                  value={draft.category ?? ""}
                  placeholder="Category (e.g. Relational Database)"
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, category: e.target.value }))
                  }
                  className="rounded-md border border-input bg-card/40 px-2 py-0.5 text-xs text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                />
                <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                  <input
                    type="text"
                    value={draft.version ?? ""}
                    placeholder="Version"
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, version: e.target.value }))
                    }
                    className="w-32 rounded-sm border border-input bg-muted px-1.5 py-0.5 text-[10px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  />
                  <input
                    type="text"
                    value={draft.location ?? ""}
                    placeholder="Location"
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, location: e.target.value }))
                    }
                    className="flex-1 min-w-[8rem] rounded-sm border border-input bg-transparent px-1.5 py-0.5 text-[11px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  />
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {isCorrected ? (
                <span
                  className="inline-flex size-4 items-center justify-center rounded-full bg-primary/15 text-primary"
                  title="This finding was originally surfaced by Ariad and has since been corrected by a human."
                >
                  <Sparkles className="size-2.5" />
                </span>
              ) : null}
              <select
                value={draft.severity ?? ""}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    severity: (e.target.value || undefined) as
                      | FindingSeverity
                      | undefined,
                  }))
                }
                className="rounded-md border border-input bg-card/40 px-2 py-1 text-[10px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <option value="">No severity</option>
                <option value="attention">Attention</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </header>

          <div className="rounded-lg border border-border bg-background/40 px-4 py-3">
            <textarea
              value={draft.description ?? ""}
              onChange={(e) =>
                setDraft((d) => ({ ...d, description: e.target.value }))
              }
              rows={3}
              className="w-full resize-none rounded-md border-0 bg-transparent text-sm leading-relaxed text-foreground/90 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </div>

          {/* Live impact preview while editing — updates as the user types so
              they can see what their correction will touch BEFORE they commit. */}
          {(() => {
            const dimension = state.dimensions.find((d) =>
              d.findings.some((f) => f.id === finding.id)
            );
            if (!dimension) return null;
            // Build the live patch by diffing draft against the finding.
            const patch: FindingPatch = {};
            for (const key of Object.keys(draft) as Array<keyof FindingPatch>) {
              const next = draft[key];
              const prev = finding[key];
              if (next === undefined) continue;
              if (next === prev) continue;
              // @ts-expect-error — heterogeneous keys
              patch[key] = next;
            }
            if (Object.keys(patch).length === 0) return null;
            const impact = computeCorrectionImpact(finding, dimension, patch);
            return <CorrectionImpactPreview impact={impact} />;
          })()}

          <footer className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={cancelEditing}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveCorrection}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Check className="size-3.5" />
              Save correction
            </button>
          </footer>
        </>
      ) : (
        // ---- COMPACT ROW --------------------------------------------------
        // Single scannable row; clicking it expands the detail inline below.
        <>
        <div data-card-header className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-card-border bg-background/40 text-primary">
              <Server className="size-4" />
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h3 className="truncate text-sm font-semibold leading-tight">
                  {finding.title}
                </h3>
                {isCorrected ? (
                  <span
                    className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"
                    title="This finding was originally surfaced by Ariad and has since been corrected by a human."
                  >
                    <Sparkles className="size-2.5" />
                  </span>
                ) : null}
                {/* Confirm/reject status is a distinct circular marker — it
                    sits alongside the info badge instead of replacing it, so
                    severity stays visible after an item is confirmed. */}
                {isConfirmed ? (
                  <span
                    title="Approved"
                    className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-success/15 text-success"
                  >
                    <Check className="size-2.5" />
                  </span>
                ) : isRejected ? (
                  <span
                    title="Rejected"
                    className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive"
                  >
                    <X className="size-2.5" />
                  </span>
                ) : null}
                {severity ? (
                  <SeverityBadge
                    label={SEVERITY_BADGE[severity].label}
                    className={SEVERITY_BADGE[severity].className}
                    icon={severity === "critical" ? <AlertTriangle className="size-3" /> : undefined}
                  />
                ) : null}
              </div>
              {metaParts.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {metaParts.map((part, i) => (
                    <Fragment key={i}>
                      {i > 0 ? (
                        <span className="h-2.5 w-px bg-border" aria-hidden />
                      ) : null}
                      <span className="truncate">{part}</span>
                    </Fragment>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Verdict cluster — Reject · Comment · Approve, matching the
                product-wide ApprovalTriplet order. */}
            {isConfirmed || isRejected ? (
              <>
                {commentButton}
                <button
                  type="button"
                  onClick={() => onStatusChange("pending")}
                  className="inline-flex h-7 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  Undo
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onStatusChange("rejected")}
                  className="inline-flex h-7 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                  <X className="size-3.5" />
                  Reject
                </button>
                {commentButton}
                <button
                  type="button"
                  onClick={() => onStatusChange("confirmed")}
                  className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  <Check className="size-3.5" />
                  Approve
                </button>
              </>
            )}
            {expanded ? (
              <button
                type="button"
                onClick={onToggle}
                aria-label="Close"
                title="Close"
                className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>
        {expanded ? (
          <div className="-mx-4">
            <FindingExpandedDetail
              finding={finding}
              stakeholders={stakeholders}
              dimensionId={dimensionId}
              dimensionLabel={dimensionLabel}
              autoOpenComments={autoOpenComments}
            />
          </div>
        ) : null}
        </>
      )}
    </article>
  );
}

function SeverityBadge({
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
