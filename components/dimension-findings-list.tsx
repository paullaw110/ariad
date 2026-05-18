"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  Cpu,
  MessageSquare,
  Pencil,
  Sparkles,
  X,
} from "lucide-react";

import { StakeholderCard } from "@/components/stakeholder-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Stakeholder } from "@/lib/collaboration";
import type {
  DiscoveryFinding,
  FindingPatch,
  FindingSeverity,
} from "@/lib/discovery";
import { useDiscoveryState } from "@/lib/discovery-state";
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
  findings,
  stakeholders,
  confirmations,
  onStatusChange,
}: {
  findings: DiscoveryFinding[];
  stakeholders: Stakeholder[];
  confirmations: Record<string, Confirmation>;
  onStatusChange: (id: string, next: Confirmation) => void;
}) {
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  function setNote(id: string, body: string) {
    setFeedback((prev) => ({ ...prev, [id]: body }));
  }

  return (
    <ul className="flex flex-col gap-3">
      {findings.map((f) => (
        <li key={f.id}>
          {f.stakeholderRole ? (
            <StakeholderCard
              finding={f}
              status={confirmations[f.id] ?? "pending"}
              feedback={feedback[f.id] ?? ""}
              onStatusChange={(next) => onStatusChange(f.id, next)}
              onFeedbackChange={(body) => setNote(f.id, body)}
            />
          ) : (
            <SystemCard
              finding={f}
              stakeholders={stakeholders}
              status={confirmations[f.id] ?? "pending"}
              feedback={feedback[f.id] ?? ""}
              onStatusChange={(next) => onStatusChange(f.id, next)}
              onFeedbackChange={(body) => setNote(f.id, body)}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

function SystemCard({
  finding,
  stakeholders,
  status,
  feedback,
  onStatusChange,
  onFeedbackChange,
}: {
  finding: DiscoveryFinding;
  stakeholders: Stakeholder[];
  status: Confirmation;
  feedback: string;
  onStatusChange: (next: Confirmation) => void;
  onFeedbackChange: (body: string) => void;
}) {
  const state = useDiscoveryState();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<FindingPatch>({});

  const contributors = stakeholders.filter((s) =>
    finding.contributorIds.includes(s.id)
  );
  const severity = finding.severity;
  const isConfirmed = status === "confirmed";
  const isRejected = status === "rejected";
  const isCorrected = finding.origin === "ai-corrected";
  const canEdit = finding.aiSurfaced;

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
  }

  function saveCorrection() {
    state.correctFinding(finding.id, draft);
    setDraft({});
    setEditing(false);
  }

  return (
    <article
      data-finding={finding.id}
      data-status={status}
      className={cn(
        "flex flex-col gap-4 rounded-xl border bg-card p-5 transition-colors",
        editing
          ? "border-primary/50 ring-1 ring-primary/30"
          : isConfirmed
          ? "border-success/40"
          : isRejected
          ? "border-destructive/30 opacity-60"
          : severity === "critical"
          ? "border-destructive/30"
          : severity === "attention"
          ? "border-warning/30"
          : "border-card-border"
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-card-border bg-background/40 text-primary">
            <Cpu className="size-4" />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            {editing ? (
              <div className="flex flex-col gap-1.5">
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
            ) : (
              <>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="text-base font-semibold leading-tight">
                    {finding.title}
                  </h3>
                  {finding.category ? (
                    <span className="text-xs text-muted-foreground">
                      {finding.category}
                    </span>
                  ) : null}
                </div>
                {finding.version || finding.location ? (
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                    {finding.version ? (
                      <span className="rounded-sm bg-muted px-1.5 py-0 text-[10px]">
                        {finding.version}
                      </span>
                    ) : null}
                    {finding.location ? <span>· {finding.location}</span> : null}
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {isCorrected ? (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary"
              title="This finding was originally surfaced by Ariad and has since been corrected by a human."
            >
              <Sparkles className="size-2.5" />
              AI · corrected
            </span>
          ) : finding.aiSurfaced ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
              <Bot className="size-2.5" />
              AI surfaced
            </span>
          ) : null}
          {!editing && canEdit ? (
            <button
              type="button"
              onClick={startEditing}
              title="Correct this finding"
              className="inline-flex size-7 items-center justify-center rounded-md border border-card-border bg-card/40 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Pencil className="size-3.5" />
            </button>
          ) : null}
          {!editing ? (
            isConfirmed ? (
              <SeverityBadge label="Confirmed" className="border-success/40 bg-success/10 text-success" />
            ) : isRejected ? (
              <SeverityBadge label="Rejected" className="border-destructive/40 bg-destructive/10 text-destructive" />
            ) : severity ? (
              <SeverityBadge
                label={SEVERITY_BADGE[severity].label}
                className={SEVERITY_BADGE[severity].className}
                icon={severity === "critical" ? <AlertTriangle className="size-3" /> : undefined}
              />
            ) : null
          ) : (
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
          )}
        </div>
      </header>

      {/* Body / description */}
      <div className="rounded-lg border border-border bg-background/40 px-4 py-3">
        {editing ? (
          <textarea
            value={draft.description ?? ""}
            onChange={(e) =>
              setDraft((d) => ({ ...d, description: e.target.value }))
            }
            rows={3}
            className="w-full resize-none rounded-md border-0 bg-transparent text-sm leading-relaxed text-foreground/90 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        ) : (
          <p className="text-sm leading-relaxed text-foreground/90">
            {finding.description}
          </p>
        )}
      </div>

      {/* Your feedback (hidden while editing — correction IS the feedback) */}
      {!editing ? (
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
            placeholder="Correct or add details about this system…"
            className="w-full resize-none rounded-md border border-input bg-card/40 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        </div>
      ) : null}

      <footer className="flex flex-wrap items-center justify-between gap-2">
        {contributors.length > 0 ? (
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <span>Contributors:</span>
            <div className="flex items-center gap-1">
              {contributors.map((c) => (
                <Avatar key={c.id} size="sm" className="size-5">
                  <AvatarFallback
                    style={{ backgroundColor: `hsl(${c.avatarHue}, 35%, 30%)` }}
                    className="text-foreground text-[9px]"
                  >
                    {c.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
              ))}
            </div>
          </div>
        ) : (
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
            Updated {finding.updatedRelative}
          </span>
        )}
        <div className="flex items-center gap-2">
          {editing ? (
            <>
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
            </>
          ) : isConfirmed || isRejected ? (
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
                <X className="size-3.5" />
                Reject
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
        </div>
      </footer>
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
