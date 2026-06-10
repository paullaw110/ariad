// Skeleton matching the dim-page shell (approval card → header → sources →
// confidence card → stat row → cards list). Renders on initial nav / data
// fetch before the server-rendered page is ready.
export default function DimensionLoading() {
  return (
    <div className="flex flex-col gap-6">
      {/* Approval card stand-in */}
      <div className="h-20 rounded-xl border border-card-border bg-card/40" />

      {/* Header */}
      <div className="flex flex-col gap-3">
        <div className="h-3 w-20 rounded bg-muted/60" />
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="h-7 w-40 rounded bg-muted/60" />
            <div className="h-3 w-80 rounded bg-muted/40" />
          </div>
          <div className="h-8 w-28 rounded-md bg-muted/40" />
        </div>
        <div className="h-14 rounded-lg border border-card-border bg-card/40" />
      </div>

      {/* Confidence card */}
      <div className="flex flex-col gap-3 rounded-xl border border-card-border bg-card/40 p-4">
        <div className="h-4 w-40 rounded bg-muted/60" />
        <div className="h-1.5 w-full rounded bg-muted/40" />
        <div className="h-3 w-3/4 rounded bg-muted/30" />
      </div>

      {/* Stat row */}
      <div className="flex flex-wrap items-center gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-6 w-24 rounded-full bg-muted/40" />
        ))}
      </div>

      {/* Cards list — three placeholders */}
      <div className="flex flex-col gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-14 rounded-lg border border-card-border bg-card/40"
          />
        ))}
      </div>
    </div>
  );
}
