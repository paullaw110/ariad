"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bot,
  Check,
  ChevronUp,
  Clipboard,
  Cloud,
  Database,
  GitBranch,
  Loader2,
  Plug,
  Send,
  Server,
  ShieldCheck,
  Workflow,
  X,
} from "lucide-react";

import { EntraIdConnectModal } from "@/components/entra-id-connect-modal";
import type {
  Connector,
  ConnectorCategory,
} from "@/lib/connectors";
import { CATEGORY_LABEL } from "@/lib/connectors";
import type { CRFinding } from "@/lib/cr-findings";
import {
  crFindingToDiscoveryFinding,
  interviewQuestionsFor,
  scanFindingsFor,
} from "@/lib/dimension-flow-data";
import type { DiscoveryFinding } from "@/lib/discovery";
import { VENDOR_MAP, useDiscoveryState } from "@/lib/discovery-state";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

const CONNECTOR_ICON: Record<
  ConnectorCategory,
  React.ComponentType<{ className?: string }>
> = {
  cloud: Cloud,
  enterprise: Server,
  database: Database,
  code: GitBranch,
  process: Workflow,
  identity: ShieldCheck,
};

/**
 * Shown when a dimension has zero findings. Three input paths
 * (Connector / Customer Relations / AI Interview), each with an inline flow
 * that completes by appending findings to `state.discoveredFindings[dim]`.
 * Once any flow lands findings, the parent `DimensionBody` transitions away
 * from the empty state.
 */
export function DimensionEmptyState({
  dimensionId,
  dimensionLabel,
  variant = "initial",
}: {
  dimensionId: DimensionId;
  dimensionLabel: string;
  /** "initial" = first-render when dim has zero findings; "more" = rendered
   *  below a populated dim to surface any still-incomplete inputs. */
  variant?: "initial" | "more";
}) {
  const state = useDiscoveryState();

  const vendors = VENDOR_MAP[dimensionId] ?? [];
  const dimConnectors = vendors
    .map((v) => state.connectors.find((c) => c.vendor === v))
    .filter((c): c is Connector => Boolean(c));

  const crForDim = state.crFindings.filter((c) => c.dimension === dimensionId);
  const interviewQuestions = interviewQuestionsFor(dimensionId);

  // Per-input "remaining" counts so we know which cards still have work, and
  // whether the whole panel should render at all (when "more" variant).
  const unsyncedConnectors = dimConnectors.filter(
    (c) => c.status !== "synced"
  );
  const unresolvedCr = crForDim.filter(
    (i) =>
      !state.crConfirmation.has(i.id) ||
      state.crConfirmation.get(i.id) === "pending"
  );
  const unansweredInterview = interviewQuestions.filter(
    (q) => !state.interviewAnswers.has(q.id)
  );
  const hasAnyRemaining =
    unsyncedConnectors.length > 0 ||
    unresolvedCr.length > 0 ||
    unansweredInterview.length > 0;

  // In the "more" variant, suppress the whole panel when nothing's left to do.
  if (variant === "more" && !hasAnyRemaining) return null;

  // Filter cards: in "more" variant, only show cards that have remaining work.
  const showConnectorCard = (c: Connector) =>
    variant === "initial" || c.status !== "synced";
  const showCrCard = variant === "initial" || unresolvedCr.length > 0;
  const showInterviewCard =
    variant === "initial" || unansweredInterview.length > 0;

  return (
    <section
      data-empty-state-for={dimensionId}
      data-empty-state-variant={variant}
      className={cn(
        "flex flex-col gap-4 rounded-2xl border bg-card/40 p-6",
        variant === "initial"
          ? "border-dashed border-card-border"
          : "border-card-border"
      )}
    >
      <header className="flex flex-col gap-1">
        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {variant === "initial" ? "Awaiting input" : "More to baseline"}
        </span>
        <h2 className="text-base font-semibold">
          {variant === "initial"
            ? `${dimensionLabel} hasn't been baselined yet`
            : `Keep going on ${dimensionLabel}`}
        </h2>
        <p className="text-xs text-muted-foreground">
          {variant === "initial"
            ? "Pick the cheapest path to start — you can always come back to the others. Findings appear here as inputs flow in."
            : "Optional next steps to raise confidence. Findings appear above as you complete each."}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {dimConnectors.filter(showConnectorCard).map((c) => (
          <ConnectorInputCard
            key={c.id}
            connector={c}
            dimensionId={dimensionId}
          />
        ))}

        {crForDim.length > 0 && showCrCard ? (
          <CustomerRelationsCard
            dimensionId={dimensionId}
            dimensionLabel={dimensionLabel}
            items={crForDim}
          />
        ) : null}

        {interviewQuestions.length > 0 && showInterviewCard ? (
          <InterviewCard
            dimensionId={dimensionId}
            dimensionLabel={dimensionLabel}
            questions={interviewQuestions}
          />
        ) : null}
      </div>
    </section>
  );
}

/* ─── Connector input card with Scanning → findings transition ───────────── */

type ConnectorPhase = "idle" | "connecting" | "scanning" | "done";

function ConnectorInputCard({
  connector,
  dimensionId,
}: {
  connector: Connector;
  dimensionId: DimensionId;
}) {
  const state = useDiscoveryState();
  const Icon = CONNECTOR_ICON[connector.category];

  // If the connector was already synced when we landed here, treat as done.
  const initialPhase: ConnectorPhase =
    connector.status === "synced" ? "done" : "idle";
  const [phase, setPhase] = useState<ConnectorPhase>(initialPhase);
  const [scanProgress, setScanProgress] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);

  // Entra ID is the first connector with a real onboarding modal. Other
  // vendors fall through to the quick mock flow until they get one too.
  const hasModal = connector.vendor === "Entra ID";

  // If the connector was already synced before the user landed on this dim
  // (e.g. they connected it on the connectors page), assume the scan already
  // ran and auto-append the findings. The store de-dupes by id so navigating
  // away and back is harmless.
  useEffect(() => {
    if (initialPhase !== "done") return;
    const findings = scanFindingsFor(dimensionId, connector.vendor);
    if (findings.length > 0) {
      state.appendDiscoveredFindings(dimensionId, findings);
    }
    // Run once per mount per (dim, vendor) combo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startConnect() {
    if (phase !== "idle") return;
    setPhase("connecting");
    window.setTimeout(() => {
      state.syncConnector(connector.id);
      setPhase("scanning");
      // Simulate scan progress over ~2.5s.
      const start = Date.now();
      const total = 2500;
      const tick = window.setInterval(() => {
        const elapsed = Date.now() - start;
        const pct = Math.min(100, Math.round((elapsed / total) * 100));
        setScanProgress(pct);
        if (pct >= 100) {
          window.clearInterval(tick);
          const findings = scanFindingsFor(dimensionId, connector.vendor);
          state.appendDiscoveredFindings(dimensionId, findings);
          setPhase("done");
        }
      }, 80);
    }, 700);
  }

  const isDone = phase === "done";
  const isWorking = phase === "connecting" || phase === "scanning";

  function handleConnectClick() {
    if (hasModal) {
      setModalOpen(true);
    } else {
      startConnect();
    }
  }

  return (
    <>
      <InputCard
        icon={<Icon className="size-5" />}
        eyebrow={CATEGORY_LABEL[connector.category]}
        title={connector.name}
        description={connector.description}
        status={isDone ? "ready" : "idle"}
        statusLabel={
          isDone
            ? "Connected"
            : phase === "scanning"
            ? "Scanning…"
            : phase === "connecting"
            ? "Connecting…"
            : "Not connected"
        }
        action={
          isDone ? null : isWorking ? (
            <div className="flex flex-col gap-2 rounded-md border border-primary/30 bg-primary/[0.04] p-3">
              <div className="flex items-center gap-2 text-xs text-primary">
                <Loader2 className="size-3.5 animate-spin" />
                {phase === "connecting"
                  ? `Connecting to ${connector.vendor}…`
                  : `Scanning ${connector.vendor}…`}
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary transition-[width] duration-100"
                  style={{
                    width: `${phase === "connecting" ? 30 : scanProgress}%`,
                  }}
                />
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleConnectClick}
              className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Plug className="size-3.5" />
              Connect now
            </button>
          )
        }
      />

      {hasModal ? (
        <EntraIdConnectModal
          open={modalOpen}
          initial={{
            tenantId: connector.fields.find((f) => f.id === "tenant-id")?.value,
            clientId: connector.fields.find((f) => f.id === "client-id")?.value,
            schedule: connector.schedule,
          }}
          onClose={() => setModalOpen(false)}
          onConfirm={() => {
            setModalOpen(false);
            startConnect();
          }}
        />
      ) : null}
    </>
  );
}

/* ─── Customer Relations inline review ───────────────────────────────────── */

function CustomerRelationsCard({
  dimensionId,
  dimensionLabel,
  items,
}: {
  dimensionId: DimensionId;
  dimensionLabel: string;
  items: CRFinding[];
}) {
  const state = useDiscoveryState();
  const [expanded, setExpanded] = useState(false);

  const total = items.length;
  const confirmed = items.filter(
    (i) => state.crConfirmation.get(i.id) === "confirmed"
  ).length;
  const rejected = items.filter(
    (i) => state.crConfirmation.get(i.id) === "rejected"
  ).length;
  const remaining = total - confirmed - rejected;
  const isDone = remaining === 0;

  // When the user resolves the last row, promote the confirmed ones to
  // discovered findings so the dim transitions out of the empty state.
  useEffect(() => {
    if (!isDone || total === 0) return;
    if (confirmed === 0) return;
    const findings = items
      .filter((i) => state.crConfirmation.get(i.id) === "confirmed")
      .map(crFindingToDiscoveryFinding);
    if (findings.length > 0) {
      state.appendDiscoveredFindings(dimensionId, findings);
    }
    // appendDiscoveredFindings is stable + de-duped by id, so this can fire
    // again without harm when the user changes their mind.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDone, confirmed, total]);

  function handleConfirm(id: string) {
    state.setCrFindingState(id, "confirmed");
  }
  function handleReject(id: string) {
    state.setCrFindingState(id, "rejected");
  }

  return (
    <InputCard
      icon={<Clipboard className="size-5" />}
      eyebrow="Inherited"
      title="Customer Relations"
      description={`${total} ${dimensionLabel.toLowerCase()} ${
        total === 1 ? "item" : "items"
      } carried over from CR — ready to confirm.`}
      status={isDone ? "ready" : "idle"}
      statusLabel={
        isDone
          ? rejected > 0
            ? `${confirmed} kept · ${rejected} rejected`
            : `${confirmed} confirmed`
          : `${remaining} pending review`
      }
      action={
        isDone ? null : (
          <>
            {!expanded ? (
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent/40"
              >
                Review ({remaining})
                <ArrowRight className="size-3" />
              </button>
            ) : (
              <CrReviewList
                items={items}
                state={state.crConfirmation}
                onConfirm={handleConfirm}
                onReject={handleReject}
                onCollapse={() => setExpanded(false)}
              />
            )}
          </>
        )
      }
    />
  );
}

function CrReviewList({
  items,
  state,
  onConfirm,
  onReject,
  onCollapse,
}: {
  items: CRFinding[];
  state: Map<string, "pending" | "confirmed" | "rejected">;
  onConfirm: (id: string) => void;
  onReject: (id: string) => void;
  onCollapse: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-md border border-border bg-background/40 p-3">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wide text-muted-foreground">
        <span>Inherited items</span>
        <button
          type="button"
          onClick={onCollapse}
          aria-label="Collapse review"
          className="rounded-md p-0.5 transition-colors hover:bg-accent hover:text-foreground"
        >
          <ChevronUp className="size-3.5" />
        </button>
      </div>
      <ul className="flex flex-col gap-2">
        {items.map((it) => {
          const s = state.get(it.id) ?? "pending";
          const isConfirmed = s === "confirmed";
          const isRejected = s === "rejected";
          return (
            <li
              key={it.id}
              className={cn(
                "flex flex-col gap-1.5 rounded-md border bg-card/60 p-2",
                isConfirmed
                  ? "border-success/30"
                  : isRejected
                  ? "border-destructive/30 opacity-60"
                  : "border-border"
              )}
            >
              <span className="text-xs font-medium">{it.title}</span>
              <p className="line-clamp-2 text-[11px] text-muted-foreground">
                {it.body}
              </p>
              {s === "pending" ? (
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onReject(it.id)}
                    className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-[10px] text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="size-2.5" />
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => onConfirm(it.id)}
                    className="inline-flex h-6 items-center gap-1 rounded bg-primary px-1.5 text-[10px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    <Check className="size-2.5" />
                    Confirm
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-end">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                      isConfirmed
                        ? "bg-success/15 text-success"
                        : "bg-destructive/15 text-destructive"
                    )}
                  >
                    {isConfirmed ? (
                      <Check className="size-2.5" />
                    ) : (
                      <X className="size-2.5" />
                    )}
                    {isConfirmed ? "Confirmed" : "Rejected"}
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ─── AI Interview inline Q&A ────────────────────────────────────────────── */

function InterviewCard({
  dimensionId,
  dimensionLabel,
  questions,
}: {
  dimensionId: DimensionId;
  dimensionLabel: string;
  questions: Array<{ id: string; topic: string; prompt: string }>;
}) {
  const state = useDiscoveryState();
  const [expanded, setExpanded] = useState(false);
  const total = questions.length;
  const answered = questions.filter((q) =>
    state.interviewAnswers.has(q.id)
  ).length;
  const remaining = total - answered;
  const isDone = remaining === 0;

  return (
    <InputCard
      icon={<Bot className="size-5" />}
      eyebrow="Conversational"
      title="AI Interview"
      description={`Answer ${total} ${
        total === 1 ? "question" : "questions"
      } about ${dimensionLabel.toLowerCase()} the connectors can't reach.`}
      status={isDone ? "ready" : "idle"}
      statusLabel={
        isDone
          ? "Complete"
          : `${remaining} ${remaining === 1 ? "question" : "questions"} left`
      }
      action={
        isDone ? null : !expanded ? (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-3 text-xs font-medium text-primary transition-colors hover:bg-primary/15"
          >
            <Bot className="size-3.5" />
            Start interview
          </button>
        ) : (
          <InterviewFlow
            dimensionId={dimensionId}
            dimensionLabel={dimensionLabel}
            questions={questions}
            onCollapse={() => setExpanded(false)}
          />
        )
      }
    />
  );
}

function InterviewFlow({
  dimensionId,
  dimensionLabel,
  questions,
  onCollapse,
}: {
  dimensionId: DimensionId;
  dimensionLabel: string;
  questions: Array<{ id: string; topic: string; prompt: string }>;
  onCollapse: () => void;
}) {
  const state = useDiscoveryState();
  const [activeIdx, setActiveIdx] = useState(() => {
    // Start at the first unanswered question.
    const firstUnanswered = questions.findIndex(
      (q) => !state.interviewAnswers.has(q.id)
    );
    return firstUnanswered >= 0 ? firstUnanswered : 0;
  });
  const [draft, setDraft] = useState("");
  const active = questions[activeIdx];

  function submit() {
    if (!draft.trim() || !active) return;
    state.saveInterviewAnswer(active.id, draft);

    // Append a finding for the answered question.
    const finding: DiscoveryFinding = {
      id: `interview-${dimensionId}-${active.id}`,
      title: active.topic,
      status: "open",
      aiSurfaced: false,
      origin: "human",
      description: draft.trim(),
      contributorIds: [],
      updatedRelative: "just now",
      category: `${dimensionLabel} · interview answer`,
    };
    state.appendDiscoveredFindings(dimensionId, [finding]);

    setDraft("");
    if (activeIdx < questions.length - 1) {
      setActiveIdx((i) => i + 1);
    }
  }

  if (!active) {
    return (
      <p className="text-xs text-success">
        All questions answered for this dimension.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border border-primary/30 bg-primary/[0.04] p-3">
      <header className="flex items-center justify-between text-[10px] uppercase tracking-wide text-muted-foreground">
        <span>
          Question {activeIdx + 1} of {questions.length} · {active.topic}
        </span>
        <button
          type="button"
          onClick={onCollapse}
          aria-label="Collapse interview"
          className="rounded-md p-0.5 transition-colors hover:bg-accent hover:text-foreground"
        >
          <ChevronUp className="size-3.5" />
        </button>
      </header>
      <p className="flex items-start gap-2 text-sm text-foreground">
        <Bot className="mt-0.5 size-4 shrink-0 text-primary" />
        <span>{active.prompt}</span>
      </p>
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Type your answer… (Cmd+Enter to submit)"
        rows={3}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
        className="w-full resize-none rounded-md border border-input bg-card/40 px-2 py-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          {questions.map((q, i) => (
            <span
              key={q.id}
              className={cn(
                "size-2 rounded-full transition-colors",
                i === activeIdx
                  ? "bg-primary"
                  : state.interviewAnswers.has(q.id)
                  ? "bg-success/60"
                  : "bg-muted-foreground/30"
              )}
              aria-label={
                state.interviewAnswers.has(q.id)
                  ? `Question ${i + 1} answered`
                  : `Question ${i + 1} pending`
              }
            />
          ))}
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={!draft.trim()}
          className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="size-3" />
          {activeIdx < questions.length - 1 ? "Submit & next" : "Submit"}
        </button>
      </div>
    </div>
  );
}

/* ─── Shared card shell ───────────────────────────────────────────────────── */

function InputCard({
  icon,
  eyebrow,
  title,
  description,
  status,
  statusLabel,
  action,
}: {
  icon: React.ReactNode;
  eyebrow: string;
  title: string;
  description: string;
  status: "idle" | "ready";
  statusLabel: string;
  action: React.ReactNode;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-card-border bg-card p-4">
      <header className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-card-border bg-background/40 text-muted-foreground">
            {icon}
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {eyebrow}
            </span>
            <h3 className="text-sm font-semibold leading-tight">{title}</h3>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
            status === "ready"
              ? "bg-success/15 text-success"
              : "bg-muted text-muted-foreground"
          )}
        >
          {status === "ready" ? <Check className="size-2.5" /> : null}
          {statusLabel}
        </span>
      </header>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>

      {action}
    </article>
  );
}

