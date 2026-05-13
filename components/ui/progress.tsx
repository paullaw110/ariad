import * as React from "react"

import { cn } from "@/lib/utils"

function Progress({
  value = 0,
  className,
  trackClassName,
  tone = "primary",
  ...props
}: React.ComponentProps<"div"> & {
  value?: number
  trackClassName?: string
  tone?: "primary" | "success" | "warning" | "destructive"
}) {
  const clamped = Math.max(0, Math.min(100, value))
  const toneClass =
    tone === "success"
      ? "bg-success"
      : tone === "warning"
      ? "bg-warning"
      : tone === "destructive"
      ? "bg-destructive"
      : "bg-primary"

  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "relative h-1 w-full overflow-hidden rounded-full bg-muted",
        className
      )}
      {...props}
    >
      <div
        data-slot="progress-track"
        className={cn("h-full transition-[width]", toneClass, trackClassName)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}

export { Progress }
