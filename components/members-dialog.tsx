"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, MoreHorizontal, Trash2, UserPlus, Users } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RoleBadge } from "@/components/role-badge";
import { ROLE_DEFINITIONS, type Role, type Stakeholder } from "@/lib/collaboration";
import { cn } from "@/lib/utils";

type MemberRow = Stakeholder & { invited?: boolean };

const ROLE_ORDER: Role[] = ["owner", "approver", "contributor", "viewer"];

export function MembersDialog({
  open,
  onOpenChange,
  outcomeName,
  members,
  onAddMember,
  onRoleChange,
  onRemove,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  outcomeName: string;
  members: MemberRow[];
  /** Called when the user clicks "Add member" — caller is expected to open the InviteDialog. */
  onAddMember?: () => void;
  /** Called when a row's role is changed. */
  onRoleChange?: (id: string, role: Role) => void;
  /** Called when a row is removed. */
  onRemove?: (id: string) => void;
}) {
  const ordered = useMemo(
    () =>
      [...members].sort((a, b) => {
        const roleDelta = ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role);
        if (roleDelta !== 0) return roleDelta;
        return a.name.localeCompare(b.name);
      }),
    [members]
  );

  const ownerCount = useMemo(
    () => members.filter((m) => m.role === "owner").length,
    [members]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Users className="size-4" />
            Team members
            <span className="text-xs font-normal text-muted-foreground">
              {members.length}
            </span>
          </DialogTitle>
          <DialogDescription>
            Everyone with access to{" "}
            <span className="text-foreground">{outcomeName}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="-mx-1 max-h-[60vh] overflow-y-auto overflow-x-visible">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-popover">
              <tr className="border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">Person</th>
                <th className="px-3 py-2 text-left font-medium">Role</th>
                <th className="px-3 py-2 text-left font-medium">Email</th>
                <th className="px-3 py-2 text-left font-medium">Last active</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {ordered.map((s) => {
                const initials = s.name
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2);
                const isLastOwner = s.role === "owner" && ownerCount <= 1;
                return (
                  <tr
                    key={s.id}
                    className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                  >
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar size="sm" className="size-7">
                          <AvatarFallback
                            style={{
                              backgroundColor: `hsl(${s.avatarHue}, 35%, 30%)`,
                            }}
                            className="text-[10px] text-foreground"
                          >
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex min-w-0 flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-medium leading-tight">
                              {s.name}
                            </span>
                            {s.invited ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-1.5 py-0 text-[10px] font-medium text-primary">
                                <UserPlus className="size-2.5" />
                                Pending
                              </span>
                            ) : null}
                          </div>
                          <span className="truncate text-[11px] text-muted-foreground">
                            {s.title}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <RoleBadge role={s.role} size="sm" />
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      <span className="truncate">{s.email}</span>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {s.lastActiveRelative}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {onRoleChange || onRemove ? (
                        <RowMenu
                          member={s}
                          isLastOwner={isLastOwner}
                          onRoleChange={onRoleChange}
                          onRemove={onRemove}
                        />
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <DialogFooter>
          {onAddMember ? (
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onAddMember();
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <UserPlus className="size-3.5" />
              Add member
            </button>
          ) : null}
          <DialogClose
            render={
              <button
                type="button"
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Done
              </button>
            }
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RowMenu({
  member,
  isLastOwner,
  onRoleChange,
  onRemove,
}: {
  member: MemberRow;
  isLastOwner: boolean;
  onRoleChange?: (id: string, role: Role) => void;
  onRemove?: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function handleRoleClick(nextRole: Role) {
    if (nextRole === member.role) {
      setOpen(false);
      return;
    }
    // Guardrail: can't demote the only owner — they must promote someone else first.
    if (isLastOwner && member.role === "owner" && nextRole !== "owner") return;
    onRoleChange?.(member.id, nextRole);
    setOpen(false);
  }

  function handleRemoveClick() {
    if (isLastOwner) return;
    onRemove?.(member.id);
    setOpen(false);
  }

  return (
    <div className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Manage ${member.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <MoreHorizontal className="size-3.5" />
      </button>

      {open ? (
        <>
          {/* Click-outside backdrop */}
          <button
            type="button"
            aria-hidden
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div
            role="menu"
            className="absolute right-0 z-50 mt-1 w-56 overflow-hidden rounded-lg border border-card-border bg-popover p-1 text-sm shadow-lg ring-1 ring-foreground/10"
          >
            <div className="px-2 py-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Change role
            </div>
            {ROLE_ORDER.map((r) => {
              const def = ROLE_DEFINITIONS[r];
              const current = r === member.role;
              const blocked =
                isLastOwner && member.role === "owner" && r !== "owner";
              return (
                <button
                  key={r}
                  type="button"
                  role="menuitemradio"
                  aria-checked={current}
                  disabled={blocked}
                  title={
                    blocked
                      ? "Promote another member to Owner before changing this role."
                      : undefined
                  }
                  onClick={() => handleRoleClick(r)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                    blocked
                      ? "cursor-not-allowed opacity-50"
                      : "hover:bg-accent",
                    current ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <RoleBadge role={r} size="sm" />
                    <span>{def.short}</span>
                  </span>
                  {current ? <Check className="size-3 text-primary" /> : null}
                </button>
              );
            })}

            <div className="mx-1 my-1 h-px bg-border" />

            <button
              type="button"
              role="menuitem"
              disabled={isLastOwner}
              title={
                isLastOwner
                  ? "Promote another member to Owner before removing this person."
                  : undefined
              }
              onClick={handleRemoveClick}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                isLastOwner
                  ? "cursor-not-allowed text-muted-foreground opacity-50"
                  : "text-destructive hover:bg-destructive/10"
              )}
            >
              <Trash2 className="size-3" />
              Remove from outcome
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
