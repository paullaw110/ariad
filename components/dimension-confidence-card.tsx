import { ConfidenceMeter, type ConfidenceLevel } from "@/components/confidence-meter";

export function DimensionConfidenceCard({
  dimensionLabel,
  level,
  summary,
}: {
  dimensionLabel: string;
  level: ConfidenceLevel;
  summary?: string;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-card-border bg-card px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">
          {dimensionLabel} Confidence
        </span>
      </div>
      <ConfidenceMeter
        level={level}
        segments={5}
        size="block"
        fullWidth
        labelPosition="split"
      />
      {summary ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {summary}
        </p>
      ) : null}
    </section>
  );
}
