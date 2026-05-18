import Link from "next/link";
import { CircleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

export function NeedsYouPill({
  count,
  href,
  size = "default",
}: {
  count: number;
  /** When provided the pill becomes a link to the outcome's queue. */
  href?: string;
  size?: "default" | "sm";
}) {
  if (count <= 0) return null;

  const className = cn(
    "inline-flex items-center gap-1 rounded-full bg-warning/15 font-semibold text-warning tabular-nums transition-colors",
    href && "hover:bg-warning/25",
    size === "sm" ? "h-5 px-1.5 text-[10px]" : "h-6 px-2 text-xs"
  );
  const iconSize = size === "sm" ? "size-2.5" : "size-3";

  const inner = (
    <>
      <CircleAlert className={iconSize} />
      <span>{count}</span>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={className}
        aria-label={`${count} item${count === 1 ? "" : "s"} need your attention`}
      >
        {inner}
      </Link>
    );
  }
  return (
    <span
      className={className}
      aria-label={`${count} item${count === 1 ? "" : "s"} need your attention`}
    >
      {inner}
    </span>
  );
}
