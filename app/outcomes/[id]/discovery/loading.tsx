// Skeleton for the Discovery overview (approval card → header → connector
// strip → dim grid).
export default function DiscoveryLoading() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-20 rounded-xl border border-card-border bg-card/40" />
      <div className="flex flex-col gap-2">
        <div className="h-7 w-40 rounded bg-muted/60" />
        <div className="h-3 w-80 rounded bg-muted/40" />
      </div>
      <div className="h-16 rounded-xl border border-card-border bg-card/40" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-44 rounded-xl border border-card-border bg-card/40"
          />
        ))}
      </div>
    </div>
  );
}
