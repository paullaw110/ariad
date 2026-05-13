import Link from "next/link";
import { ArrowRight, GitBranch } from "lucide-react";

import { cn } from "@/lib/utils";

export type TraceKind = "gap" | "finding" | "criterion" | "phase";

export interface TraceTarget {
  kind: TraceKind;
  label: string;
  /** Optional href — when provided the chip becomes a link. */
  href?: string;
  /** Tone override; falls back to neutral. */
  tone?: "neutral" | "warning" | "success" | "primary";
}

const KIND_LABEL: Record<TraceKind, string> = {
  gap: "Closes gap",
  finding: "From finding",
  criterion: "Drives criterion",
  phase: "Belongs to phase",
};

const TONE_CLASS: Record<NonNullable<TraceTarget["tone"]>, string> = {
  neutral: "bg-muted text-muted-foreground border-card-border",
  warning: "bg-warning/10 text-warning border-warning/30",
  success: "bg-success/10 text-success border-success/30",
  primary: "bg-primary/10 text-primary border-primary/30",
};

export function TraceChip({ target }: { target: TraceTarget }) {
  const tone = target.tone ?? "neutral";
  const className = cn(
    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
    TONE_CLASS[tone]
  );

  const inner = (
    <>
      <GitBranch className="size-2.5 shrink-0" />
      <span className="opacity-70">{KIND_LABEL[target.kind]}:</span>
      <span className="truncate">{target.label}</span>
      {target.href ? <ArrowRight className="size-2.5 shrink-0" /> : null}
    </>
  );

  if (target.href) {
    return (
      <Link href={target.href} className={cn(className, "hover:bg-accent transition-colors")}>
        {inner}
      </Link>
    );
  }
  return <span className={className}>{inner}</span>;
}
