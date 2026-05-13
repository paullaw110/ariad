"use client";

import { useEffect, useState } from "react";
import { Send, UserPlus, X } from "lucide-react";

import { RoleBadge } from "@/components/role-badge";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ROLE_DEFINITIONS,
  type Role,
  type Stakeholder,
} from "@/lib/collaboration";
import { DISCOVERY_DIMENSIONS, type DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

const ROLES: Role[] = ["owner", "approver", "contributor", "viewer"];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface InviteSubmission {
  stakeholder: Stakeholder;
  dimensions: DimensionId[];
  message: string;
}

export function InviteDialog({
  open,
  onOpenChange,
  outcomeName,
  onInvite,
  defaultRole = "contributor",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  outcomeName: string;
  onInvite: (submission: InviteSubmission) => void;
  defaultRole?: Role;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [role, setRole] = useState<Role>(defaultRole);
  const [dimensions, setDimensions] = useState<DimensionId[]>([]);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) {
      setName("");
      setEmail("");
      setTitle("");
      setRole(defaultRole);
      setDimensions([]);
      setMessage("");
      setSubmitted(false);
    }
  }, [open, defaultRole]);

  const nameError = submitted && name.trim().length < 2 ? "Enter a name" : null;
  const emailError =
    submitted && !EMAIL_RE.test(email.trim()) ? "Enter a valid email" : null;
  const canSubmit = name.trim().length >= 2 && EMAIL_RE.test(email.trim());

  function toggleDimension(d: DimensionId) {
    setDimensions((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (!canSubmit) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const stakeholder: Stakeholder = {
      id: `${slug}-${Date.now().toString(36).slice(-4)}`,
      name: cleanName,
      title: title.trim() || ROLE_DEFINITIONS[role].label,
      email: cleanEmail,
      role,
      avatarHue: Math.floor(Math.random() * 360),
      lastActiveRelative: "Pending invite",
    };

    onInvite({
      stakeholder,
      dimensions: role === "contributor" ? dimensions : [],
      message: message.trim(),
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md"
        render={
          <form onSubmit={handleSubmit} />
        }
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <UserPlus className="size-4" />
            Invite collaborator
          </DialogTitle>
          <DialogDescription>
            Add someone to{" "}
            <span className="text-foreground">{outcomeName}</span> and assign
            their role.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <Field label="Name" error={nameError}>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jamie Cole"
              autoFocus
              aria-invalid={!!nameError}
            />
          </Field>

          <Field label="Email" error={emailError}>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jamie.cole@broadcom.com"
              aria-invalid={!!emailError}
            />
          </Field>

          <Field label="Title (optional)">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Senior Data Engineer"
            />
          </Field>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Role
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ROLES.map((r) => {
                const def = ROLE_DEFINITIONS[r];
                const active = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    aria-pressed={active}
                    className={cn(
                      "flex flex-col items-start gap-1 rounded-lg border p-2.5 text-left transition-colors",
                      active
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-card-border bg-card/40 text-muted-foreground hover:bg-accent/40 hover:text-foreground"
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <RoleBadge role={r} size="sm" />
                      {active ? (
                        <span className="text-[10px] uppercase tracking-wide text-primary">
                          Selected
                        </span>
                      ) : null}
                    </div>
                    <span className="text-[11px] leading-snug text-muted-foreground">
                      {def.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {role === "contributor" ? (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Scope to dimensions (optional)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DISCOVERY_DIMENSIONS.map((d) => {
                  const active = dimensions.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => toggleDimension(d.id)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "bg-success/15 text-success"
                          : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Leave empty to give access to all dimensions.
              </p>
            </div>
          ) : null}

          <Field label="Message (optional)">
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="A short note for the invitee."
              rows={2}
            />
          </Field>
        </div>

        <DialogFooter>
          <DialogClose
            render={
              <button
                type="button"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="size-3.5" />
                Cancel
              </button>
            }
          />
          <button
            type="submit"
            disabled={submitted && !canSubmit}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="size-3.5" />
            Send invite
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </label>
      {children}
      {error ? <span className="text-[11px] text-destructive">{error}</span> : null}
    </div>
  );
}
