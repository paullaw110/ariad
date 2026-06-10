import { cn } from "@/lib/utils";

export type ConfidenceLevel = "low" | "medium" | "high";

export function confidenceFromPercent(pct: number): ConfidenceLevel {
  if (pct >= 75) return "high";
  if (pct >= 40) return "medium";
  return "low";
}

type Tone = {
  label: string;
  fill: string;
  text: string;
  /** Filled segments out of `totalSegments`. */
  fillCount: (totalSegments: number) => number;
};

const TONE: Record<ConfidenceLevel, Tone> = {
  low: {
    label: "Low",
    fill: "bg-destructive",
    text: "text-destructive",
    fillCount: (n) => Math.max(1, Math.round(n * 0.2)),
  },
  medium: {
    label: "Medium",
    fill: "bg-warning",
    text: "text-warning",
    fillCount: (n) => Math.max(2, Math.round(n * 0.6)),
  },
  high: {
    label: "High",
    fill: "bg-success",
    text: "text-success",
    fillCount: (n) => n,
  },
};

export function ConfidenceMeter({
  level,
  showLabel = true,
  size = "default",
  segments = 3,
  fullWidth = false,
  labelPosition = "right",
}: {
  level: ConfidenceLevel;
  showLabel?: boolean;
  size?: "default" | "sm" | "block";
  /** Number of segments. Figma "block" style uses 5; inline meters use 3. */
  segments?: number;
  /** When true, the bar stretches to fill its container. */
  fullWidth?: boolean;
  /** "right" inline, "split" → label sits opposite the meter on the same row. */
  labelPosition?: "right" | "split";
}) {
  const conf = TONE[level];
  const filled = conf.fillCount(segments);
  const barHeight = size === "block" ? "h-1.5" : "h-1.5";
  const barWidth = fullWidth
    ? "w-full"
    : size === "sm"
    ? "w-12"
    : size === "block"
    ? "w-full"
    : "w-16";
  const labelSize = size === "block" ? "text-xs" : size === "sm" ? "text-[9px]" : "text-[10px]";

  const label = showLabel ? (
    <span
      className={cn(
        "font-medium uppercase tracking-wide tabular-nums",
        labelSize,
        conf.text
      )}
    >
      {conf.label}
    </span>
  ) : null;

  return (
    <div
      className={cn(
        "inline-flex",
        labelPosition === "split"
          ? "w-full flex-col gap-1.5"
          : "items-center gap-1.5"
      )}
    >
      {labelPosition === "split" && showLabel ? (
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">Confidence</span>
          {label}
        </div>
      ) : null}
      <div className={cn("flex items-center gap-1", barWidth)}>
        {Array.from({ length: segments }).map((_, i) => (
          <div
            key={i}
            className={cn(
              barHeight,
              "flex-1 rounded-sm",
              i < filled ? conf.fill : "bg-muted"
            )}
          />
        ))}
      </div>
      {labelPosition === "right" && showLabel ? label : null}
    </div>
  );
}
