import Link from "next/link";
import { Hexagon, LayoutDashboard, Settings, Target } from "lucide-react";

import { ActivityTray } from "@/components/activity-tray";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const TOP_PRODUCTS = [
  { id: "zero", label: "Zero", href: "/", active: true },
  { id: "automate", label: "Automate", href: "#", active: false },
  { id: "orchestrate", label: "Orchestrate", href: "#", active: false },
  { id: "validate", label: "Validate", href: "#", active: false },
];

interface SidebarLink {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
}

const PRIMARY_LINKS: SidebarLink[] = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { id: "outcomes", label: "Outcomes", href: "/", icon: Target, matchPrefix: "/" },
];

const SECONDARY_LINKS: SidebarLink[] = [
  { id: "settings", label: "Settings", href: "/settings", icon: Settings },
];

export function AppShell({
  children,
  activeSidebar = "outcomes",
}: {
  children: React.ReactNode;
  activeSidebar?: string;
}) {
  return (
    <div className="flex h-screen w-full flex-col bg-background text-foreground">
      <TopNav />
      <div className="flex flex-1 min-h-0">
        <LeftSidebar activeId={activeSidebar} />
        <main className="flex flex-1 min-w-0 flex-col">{children}</main>
      </div>
    </div>
  );
}

function TopNav() {
  return (
    <header className="flex h-16 w-full shrink-0 items-center justify-between border-b border-sidebar-border bg-sidebar px-6">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2">
          <BrandMark />
          <span className="font-semibold tracking-tight text-foreground">
            Ariad <span className="text-muted-foreground">Zero</span>
          </span>
        </Link>
      </div>

      <nav className="flex items-center gap-6">
        {TOP_PRODUCTS.map((p) => (
          <Link
            key={p.id}
            href={p.href}
            className={cn(
              "text-sm font-medium transition-colors",
              p.active
                ? "text-primary"
                : "text-sidebar-foreground/70 hover:text-sidebar-foreground"
            )}
          >
            {p.label}
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-3">
        <ThemeToggle />
        <ActivityTray />
        <Avatar size="sm">
          <AvatarFallback>PL</AvatarFallback>
        </Avatar>
        <button
          type="button"
          className="text-sm font-light text-sidebar-foreground/80 transition-colors hover:text-sidebar-foreground"
        >
          Logout
        </button>
      </div>
    </header>
  );
}

function LeftSidebar({ activeId }: { activeId: string }) {
  return (
    <aside className="flex w-12 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
      <div className="flex flex-col gap-1 p-2">
        {PRIMARY_LINKS.map((link) => (
          <SidebarIconLink
            key={link.id}
            link={link}
            active={activeId === link.id}
          />
        ))}
      </div>
      <div className="mx-2 my-1 h-px bg-sidebar-border" />
      <div className="flex flex-col gap-1 p-2">
        {SECONDARY_LINKS.map((link) => (
          <SidebarIconLink
            key={link.id}
            link={link}
            active={activeId === link.id}
            muted
          />
        ))}
      </div>
    </aside>
  );
}

function SidebarIconLink({
  link,
  active,
  muted,
}: {
  link: SidebarLink;
  active: boolean;
  muted?: boolean;
}) {
  const Icon = link.icon;
  return (
    <Link
      href={link.href}
      title={link.label}
      aria-label={link.label}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-md transition-colors",
        active
          ? "bg-primary/15 text-primary"
          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
        muted && !active && "opacity-60 hover:opacity-100"
      )}
    >
      <Icon className="size-4" />
    </Link>
  );
}

function BrandMark() {
  return (
    <Hexagon
      className="size-5 text-sidebar-accent-foreground"
      strokeWidth={1.75}
      aria-hidden="true"
    />
  );
}
