"use client";

import {
  Bot,
  Building2,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Database,
  GitBranch,
  Network,
  ShieldCheck,
  Users as UsersIcon,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import type { OrchestratePhase, OrchestratePlan } from "@/lib/recommendations";
import { DISCOVERY_DIMENSIONS, type DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

const DIMENSION_ICONS: Record<DimensionId, LucideIcon> = {
  technology: Database,
  data: GitBranch,
  process: Building2,
  people: UsersIcon,
  governance: ShieldCheck,
};

const DIMENSION_LABELS: Record<DimensionId, string> = Object.fromEntries(
  DISCOVERY_DIMENSIONS.map((d) => [d.id, d.label])
) as Record<DimensionId, string>;

const DIMENSION_ORDER: DimensionId[] = [
  "data",
  "technology",
  "process",
  "people",
  "governance",
];

interface TreeNode {
  id: string;
  label: string;
  icon?: LucideIcon;
  tone: "root" | "phase" | "dim" | "task" | "agent" | "workflow" | "team";
  children?: TreeNode[];
}

export function OrchestrateMindMap({
  plan,
  outcomeName,
}: {
  plan: OrchestratePlan;
  outcomeName: string;
}) {
  const root: TreeNode = useMemo(() => {
    const agentById = Object.fromEntries(plan.agents.map((a) => [a.id, a]));
    return {
      id: "root",
      label: outcomeName,
      icon: Network,
      tone: "root",
      children: plan.phases.map((phase) => phaseToNode(phase, agentById)),
    };
  }, [plan, outcomeName]);

  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());

  const toggle = useCallback((id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const allIds = useMemo(() => collectIds(root), [root]);
  const allCollapsed = collapsed.size === allIds.length;

  const expandAll = () => setCollapsed(new Set());
  const collapseAll = () => setCollapsed(new Set(allIds));

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-card-border bg-card/40 p-4">
      <div className="flex items-center justify-end gap-1 text-[11px]">
        <button
          type="button"
          onClick={expandAll}
          disabled={collapsed.size === 0}
          className="rounded px-2 py-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-default disabled:opacity-40"
        >
          Expand all
        </button>
        <button
          type="button"
          onClick={collapseAll}
          disabled={allCollapsed}
          className="rounded px-2 py-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-default disabled:opacity-40"
        >
          Collapse all
        </button>
      </div>
      <div className="overflow-x-auto">
        <div className="inline-block min-w-full">
          <TreeNodeView node={root} collapsed={collapsed} onToggle={toggle} />
        </div>
      </div>
    </div>
  );
}

function collectIds(node: TreeNode): string[] {
  const ids: string[] = [];
  const walk = (n: TreeNode) => {
    if (n.children?.length) {
      ids.push(n.id);
      n.children.forEach(walk);
    }
  };
  walk(node);
  return ids;
}

function phaseToNode(
  phase: OrchestratePhase,
  agentById: Record<string, OrchestratePlan["agents"][number]>
): TreeNode {
  const agentsForPhase = phase.agentIds
    .map((id) => agentById[id])
    .filter(Boolean);

  const byDimension = new Map<DimensionId, TreeNode[]>();
  for (const t of phase.tasks) {
    const arr = byDimension.get(t.dimension) ?? [];
    arr.push({
      id: `${phase.id}:${t.id}`,
      label: t.title,
      icon: CircleDot,
      tone: "task",
    });
    byDimension.set(t.dimension, arr);
  }
  for (const a of agentsForPhase) {
    const arr = byDimension.get(a.dimension) ?? [];
    arr.push({
      id: `${phase.id}:${a.id}`,
      label: a.name,
      icon: a.kind === "workflow" ? Workflow : a.kind === "team" ? UsersIcon : Bot,
      tone: a.kind === "workflow" ? "workflow" : a.kind === "team" ? "team" : "agent",
    });
    byDimension.set(a.dimension, arr);
  }

  const dimChildren: TreeNode[] = DIMENSION_ORDER.filter((d) =>
    byDimension.has(d)
  ).map((d) => ({
    id: `${phase.id}:${d}`,
    label: DIMENSION_LABELS[d],
    icon: DIMENSION_ICONS[d],
    tone: "dim",
    children: byDimension.get(d),
  }));

  return {
    id: phase.id,
    label: phase.title,
    tone: "phase",
    children: dimChildren,
  };
}

const TONE_STYLES: Record<TreeNode["tone"], string> = {
  root: "border-primary/40 bg-primary/10 text-primary font-semibold",
  phase: "border-card-border bg-card text-foreground font-medium",
  dim: "border-card-border bg-card/60 text-foreground",
  task: "border-card-border bg-background text-muted-foreground",
  agent: "border-success/40 bg-success/10 text-success",
  workflow: "border-primary/40 bg-primary/10 text-primary",
  team: "border-warning/40 bg-warning/10 text-warning",
};

function TreeNodeView({
  node,
  collapsed,
  onToggle,
}: {
  node: TreeNode;
  collapsed: Set<string>;
  onToggle: (id: string) => void;
}) {
  const Icon = node.icon;
  const hasChildren = !!node.children?.length;
  const isOpen = hasChildren && !collapsed.has(node.id);

  return (
    <div className="flex items-center">
      <div
        className={cn(
          "relative z-10 inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border pr-3 text-xs",
          hasChildren ? "pl-1.5" : "pl-3",
          TONE_STYLES[node.tone]
        )}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggle(node.id)}
            aria-label={isOpen ? "Collapse" : "Expand"}
            aria-expanded={isOpen}
            className="inline-flex size-5 items-center justify-center rounded-full text-current opacity-70 transition-colors hover:bg-current/10 hover:opacity-100"
          >
            {isOpen ? (
              <ChevronDown className="size-3" />
            ) : (
              <ChevronRight className="size-3" />
            )}
          </button>
        ) : null}
        {Icon ? <Icon className="size-3.5 opacity-80" /> : null}
        <span>{node.label}</span>
        {!isOpen && hasChildren ? (
          <span className="ml-1 rounded-full bg-current/10 px-1.5 text-[10px] font-medium tabular-nums opacity-80">
            {node.children!.length}
          </span>
        ) : null}
      </div>

      {isOpen ? (
        <div className="relative ml-6 flex flex-col gap-1.5 before:pointer-events-none before:absolute before:left-[-12px] before:top-[18px] before:bottom-[18px] before:border-l before:border-card-border">
          {node.children!.map((child) => (
            <div
              key={child.id}
              className="relative before:pointer-events-none before:absolute before:left-[-12px] before:top-[18px] before:h-px before:w-3 before:bg-card-border"
            >
              <TreeNodeView
                node={child}
                collapsed={collapsed}
                onToggle={onToggle}
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
