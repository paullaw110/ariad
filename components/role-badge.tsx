import { cn } from "@/lib/utils";
import { ROLE_DEFINITIONS, type Role } from "@/lib/collaboration";

const ROLE_STYLE: Record<Role, string> = {
  owner: "bg-sidebar-accent-foreground/15 text-sidebar-accent-foreground",
  approver: "bg-primary/15 text-primary",
  contributor: "bg-success/15 text-success",
  viewer: "bg-muted text-muted-foreground",
};

export function RoleBadge({
  role,
  size = "default",
}: {
  role: Role;
  size?: "default" | "sm";
}) {
  const def = ROLE_DEFINITIONS[role];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-medium",
        size === "sm" ? "px-1.5 py-0 text-[10px]" : "px-2 py-0.5 text-xs",
        ROLE_STYLE[role]
      )}
    >
      {def.short}
    </span>
  );
}
