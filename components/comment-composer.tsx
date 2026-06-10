"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, MessageSquare, Send, UserPlus, X } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Stakeholder } from "@/lib/collaboration";
import type { DiscoveryFinding } from "@/lib/discovery";
import { useFeedbackThreadActions } from "@/lib/feedback-threads-store";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

/**
 * Inline comment box anchored to a finding. Comment-first: the textarea is the
 * primary control, and directing the comment at a teammate is an *optional*
 * secondary action (Assign to…). Submitting opens / appends to the finding's
 * thread, which surfaces in Inspector → Requests scoped to the dimension.
 *
 * When an assignee is picked, the thread summary is prefixed "Ask {name}: …"
 * so FindingThreadBlock can show "waiting on @name". An unassigned comment
 * carries no prefix and reads as a plain note.
 */
export function CommentComposer({
  finding,
  dimensionId,
  dimensionLabel,
  stakeholders,
  onClose,
}: {
  finding: DiscoveryFinding;
  dimensionId: DimensionId;
  dimensionLabel: string;
  stakeholders: Stakeholder[];
  onClose: () => void;
}) {
  const { open, appendMessage } = useFeedbackThreadActions();

  const [text, setText] = useState("");
  // Assigning is optional — start unassigned so the box reads as a comment,
  // not a directed question.
  const [assigneeId, setAssigneeId] = useState<string | undefined>(undefined);
  const [pickerOpen, setPickerOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const assignee = stakeholders.find((s) => s.id === assigneeId);

  useEffect(() => {
    // Auto-focus the textarea on mount so the user can type immediately.
    textareaRef.current?.focus();
  }, []);

  function submit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    open({
      itemId: finding.id,
      anchor: "discovery.finding",
      summary: assignee ? `Ask ${assignee.name}: ${trimmed}` : trimmed,
      currentValue: finding.title,
      proposedValue: trimmed,
      section: `discovery.${dimensionId}`,
      targetStep: "discovery",
      targetStepLabel: `Discovery → ${dimensionLabel}`,
      targetSection: `${dimensionLabel} · finding`,
    });
    // Push the comment into messages[] so the thread reads as a conversation,
    // not just metadata. Subsequent replies append via the inline thread block.
    appendMessage(finding.id, trimmed);
    setText("");
    onClose();
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-primary/30 bg-primary/[0.04] p-3">
      <header className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary">
          <MessageSquare className="size-3" />
          Add a comment
        </span>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex size-5 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label="Close composer"
        >
          <X className="size-3" />
        </button>
      </header>

      <textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            submit();
          }
        }}
        rows={2}
        placeholder="Leave a comment on this finding…"
        className="w-full resize-none rounded-md border border-input bg-card/40 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      />

      <footer className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative">
          {assignee ? (
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
            >
              <span className="text-muted-foreground">Assigned to</span>
              <span className="inline-flex items-center gap-1">
                <Avatar size="sm" className="size-4">
                  <AvatarFallback
                    style={{
                      backgroundColor: `hsl(${assignee.avatarHue}, 35%, 30%)`,
                    }}
                    className="text-foreground text-[8px]"
                  >
                    {assignee.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                @{assignee.name}
              </span>
              <ChevronDown className="size-3 text-muted-foreground" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <UserPlus className="size-3" />
              Assign to…
              <span className="text-muted-foreground/60">optional</span>
            </button>
          )}
          {pickerOpen ? (
            <ul className="absolute bottom-full left-0 z-10 mb-1 flex min-w-[14rem] flex-col gap-0.5 rounded-md border border-card-border bg-popover p-1 shadow-lg">
              {assignee ? (
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setAssigneeId(undefined);
                      setPickerOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-sm px-2 py-1 text-left text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <X className="size-3.5" />
                    Unassign
                  </button>
                </li>
              ) : null}
              {stakeholders.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setAssigneeId(s.id);
                      setPickerOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-sm px-2 py-1 text-left text-[11px] transition-colors hover:bg-accent",
                      s.id === assigneeId ? "bg-accent" : null
                    )}
                  >
                    <Avatar size="sm" className="size-5">
                      <AvatarFallback
                        style={{
                          backgroundColor: `hsl(${s.avatarHue}, 35%, 30%)`,
                        }}
                        className="text-foreground text-[9px]"
                      >
                        {s.name
                          .split(" ")
                          .map((p) => p[0])
                          .join("")
                          .slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="flex flex-col">
                      <span className="font-medium">{s.name}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {s.title}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground/70">
            ⌘↵ to send
          </span>
          <button
            type="button"
            onClick={submit}
            disabled={!text.trim()}
            className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="size-3" />
            Post
          </button>
        </div>
      </footer>
    </div>
  );
}
