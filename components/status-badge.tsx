import { BadgeCheck, CircleAlert, CircleDashed } from "lucide-react";

import { cn } from "@/lib/utils";
import type { OutcomePriority } from "@/lib/outcomes";
import type { OutcomeLifecycle } from "@/lib/phases";

const LIFECYCLE_STYLE: Record<
  OutcomeLifecycle,
  { label: string; className: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  completed: {
    label: "Completed",
    className: "bg-success/20 text-success",
    Icon: BadgeCheck,
  },
  active: {
    label: "Active",
    className: "bg-warning/20 text-warning",
    Icon: CircleDashed,
  },
  planning: {
    label: "Planning",
    className: "bg-muted text-muted-foreground",
    Icon: CircleAlert,
  },
};

export function StatusBadge({ lifecycle }: { lifecycle: OutcomeLifecycle }) {
  const conf = LIFECYCLE_STYLE[lifecycle] ?? LIFECYCLE_STYLE.planning;
  const Icon = conf.Icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        conf.className
      )}
    >
      <Icon className="size-3" />
      {conf.label}
    </span>
  );
}

const PRIORITY_STYLE: Record<OutcomePriority, { label: string; className: string }> = {
  critical: {
    label: "Critical",
    className: "bg-destructive/20 text-destructive",
  },
  high: {
    label: "High",
    className: "bg-destructive/20 text-destructive",
  },
  medium: {
    label: "Medium",
    className: "bg-warning/20 text-warning",
  },
  low: {
    label: "Low",
    className: "bg-muted text-muted-foreground",
  },
};

export function PriorityBadge({ priority }: { priority: OutcomePriority }) {
  const conf = PRIORITY_STYLE[priority];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        conf.className
      )}
    >
      {conf.label}
    </span>
  );
}
