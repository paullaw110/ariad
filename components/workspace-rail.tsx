"use client";

import Link from "next/link";
import {
  Book,
  ChevronLeft,
  ChevronRight,
  FileText,
  Flag,
  Home,
  Layers,
  Milestone,
  Plug,
  TestTube,
  TrendingUp,
  Workflow,
  Zap,
} from "lucide-react";
import { useState } from "react";

import { SectionStatusBadge } from "@/components/section-status-badge";
import { useEffectivePhasesApproved } from "@/lib/feedback-threads-store";
import { getOutcome } from "@/lib/outcomes";
import { getSectionStatus } from "@/lib/outcome-status";
import { DISCOVERY_DIMENSIONS } from "@/lib/section-state";
import { cn } from "@/lib/utils";

interface RailItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: RailSubItem[];
}

interface RailSubItem {
  id: string;
  label: string;
  href: string;
}

interface RailChapter {
  id: string;
  label: string | null;
  icon: React.ComponentType<{ className?: string }>;
  items: RailItem[];
}

function buildChapters(outcomeId: string): RailChapter[] {
  const base = `/outcomes/${outcomeId}`;
  return [
    {
      id: "home",
      label: null,
      icon: Home,
      items: [
        {
          id: "overview",
          label: "Overview",
          href: base,
          icon: Home,
        },
      ],
    },
    {
      id: "context",
      label: "Context",
      icon: Book,
      items: [
        {
          id: "summary",
          label: "Summary",
          href: `${base}/summary`,
          icon: FileText,
        },
      ],
    },
    {
      id: "current",
      label: "Current state",
      icon: Layers,
      items: [
        {
          id: "discovery",
          label: "Discovery",
          href: `${base}/discovery`,
          icon: Layers,
          children: [
            {
              id: "discovery.connectors",
              label: "Sources",
              href: `${base}/discovery/connectors`,
            },
            ...DISCOVERY_DIMENSIONS.map((d) => ({
              id: `discovery.${d.id}`,
              label: d.label,
              href: `${base}/discovery/${d.id}`,
            })),
            {
              id: "discovery.gap",
              label: "Gap analysis",
              href: `${base}/discovery/gap`,
            },
          ],
        },
      ],
    },
    {
      id: "recs",
      label: "Recommendations",
      icon: Milestone,
      items: [
        {
          id: "orchestrate",
          label: "Orchestrate",
          href: `${base}/orchestrate`,
          icon: Workflow,
        },
        {
          id: "automate",
          label: "Automate",
          href: `${base}/automate`,
          icon: Zap,
        },
        {
          id: "testing",
          label: "Testing & Validation",
          href: `${base}/testing`,
          icon: TestTube,
        },
      ],
    },
    {
      id: "plan",
      label: "Plan",
      icon: Flag,
      items: [
        {
          id: "plan",
          label: "Transformation Plan",
          href: `${base}/plan`,
          icon: Flag,
        },
      ],
    },
  ];
}

function extractOutcomeId(href: string): string {
  const m = href.match(/\/outcomes\/([^/?]+)/);
  return m?.[1] ?? "";
}

function RailStatus({
  outcomeId,
  sectionId,
  size = "default",
}: {
  outcomeId: string;
  sectionId: string;
  size?: "default" | "sm";
}) {
  const serverValue = getOutcome(outcomeId)?.phasesApproved ?? 0;
  const phasesApproved = useEffectivePhasesApproved(outcomeId, serverValue);
  if (!outcomeId) return null;
  const status = getSectionStatus(outcomeId, sectionId, phasesApproved);
  if (status.state === "ready") return null;
  return <SectionStatusBadge status={status} size={size} />;
}

export function WorkspaceRail({
  outcomeId,
  activeItemId,
}: {
  outcomeId: string;
  activeItemId: string;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const chapters = buildChapters(outcomeId);

  return (
    <aside
      data-collapsed={collapsed}
      className={cn(
        "flex shrink-0 flex-col border-r border-sidebar-border bg-sidebar/40 transition-[width]",
        collapsed ? "w-12" : "w-60"
      )}
    >
      <div className="flex h-9 shrink-0 items-center justify-end border-b border-sidebar-border px-2">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand rail" : "Collapse rail"}
          className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {collapsed ? (
            <ChevronRight className="size-3.5" />
          ) : (
            <ChevronLeft className="size-3.5" />
          )}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-3">
        {chapters.map((ch) => (
          <Chapter
            key={ch.id}
            chapter={ch}
            collapsed={collapsed}
            activeItemId={activeItemId}
          />
        ))}
      </nav>
    </aside>
  );
}

function Chapter({
  chapter,
  collapsed,
  activeItemId,
}: {
  chapter: RailChapter;
  collapsed: boolean;
  activeItemId: string;
}) {
  return (
    <div className="mb-4 flex flex-col gap-0.5">
      {!collapsed && chapter.label ? (
        <div className="flex items-center gap-1.5 px-3 pb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">
          <chapter.icon className="size-3" />
          {chapter.label}
        </div>
      ) : collapsed ? (
        <div className="mx-2 mb-1 h-px bg-sidebar-border" />
      ) : null}
      {chapter.items.map((item) => (
        <RailItemRow
          key={item.id}
          item={item}
          collapsed={collapsed}
          activeItemId={activeItemId}
        />
      ))}
    </div>
  );
}

function RailItemRow({
  item,
  collapsed,
  activeItemId,
}: {
  item: RailItem;
  collapsed: boolean;
  activeItemId: string;
}) {
  const isActive = activeItemId === item.id;
  const childActive = item.children?.some((c) => c.id === activeItemId);
  const showChildren = !collapsed && !!item.children && (isActive || childActive);
  const Icon = item.icon;

  return (
    <div className="flex flex-col">
      <Link
        href={item.href}
        title={item.label}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "mx-2 flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
          collapsed && "justify-center px-0",
          isActive
            ? "bg-primary/15 text-primary"
            : childActive
            ? "text-foreground"
            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        )}
      >
        <Icon className="size-4 shrink-0" />
        {!collapsed ? (
          <>
            <span className="flex-1 truncate">{item.label}</span>
            <RailStatus
              outcomeId={extractOutcomeId(item.href)}
              sectionId={item.id}
            />
          </>
        ) : null}
      </Link>

      {showChildren ? (
        <div className="ml-7 mt-1 flex flex-col border-l border-sidebar-border/60 pl-2">
          {item.children!.map((c) => {
            const subActive = activeItemId === c.id;
            const ChildIcon =
              c.id === "discovery.connectors"
                ? Plug
                : c.id === "discovery.gap"
                ? TrendingUp
                : null;
            return (
              <Link
                key={c.id}
                href={c.href}
                aria-current={subActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1 text-xs transition-colors",
                  subActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {ChildIcon ? <ChildIcon className="size-3 shrink-0" /> : null}
                <span className="flex-1 truncate">{c.label}</span>
                <RailStatus
                  outcomeId={extractOutcomeId(c.href)}
                  sectionId={c.id}
                  size="sm"
                />
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
