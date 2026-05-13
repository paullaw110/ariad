import { cn } from "@/lib/utils";

export type ConfidenceLevel = "low" | "medium" | "high";

export function confidenceFromPercent(pct: number): ConfidenceLevel {
  if (pct >= 75) return "high";
  if (pct >= 40) return "medium";
  return "low";
}

const TONE: Record<ConfidenceLevel, { label: string; fill: string; text: string; segments: number }> = {
  low: { label: "Low", fill: "bg-destructive", text: "text-destructive", segments: 1 },
  medium: { label: "Medium", fill: "bg-warning", text: "text-warning", segments: 2 },
  high: { label: "High", fill: "bg-success", text: "text-success", segments: 3 },
};

export function ConfidenceMeter({
  level,
  showLabel = true,
  size = "default",
}: {
  level: ConfidenceLevel;
  showLabel?: boolean;
  size?: "default" | "sm";
}) {
  const conf = TONE[level];
  const barWidth = size === "sm" ? "w-12" : "w-16";
  const labelSize = size === "sm" ? "text-[9px]" : "text-[10px]";

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className={cn("flex items-center gap-0.5", barWidth)}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-sm",
              i < conf.segments ? conf.fill : "bg-muted"
            )}
          />
        ))}
      </div>
      {showLabel ? (
        <span
          className={cn(
            "font-medium uppercase tracking-wide tabular-nums",
            labelSize,
            conf.text
          )}
        >
          {conf.label}
        </span>
      ) : null}
    </div>
  );
}
