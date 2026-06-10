"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";

export default function DimensionError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error("[dimension page error]", error);
  }, [error]);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-6">
      <div className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-destructive/15 text-destructive">
          <AlertTriangle className="size-4" />
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold">Couldn&apos;t load this dimension</h2>
          <p className="text-xs text-muted-foreground">
            Something went wrong rendering this view. The error has been logged
            — you can retry, or pick a different dimension from the rail.
          </p>
          {error.digest ? (
            <p className="font-mono text-[10px] text-muted-foreground/70">
              digest: {error.digest}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <RotateCw className="size-3" />
          Retry
        </button>
      </div>
    </div>
  );
}
