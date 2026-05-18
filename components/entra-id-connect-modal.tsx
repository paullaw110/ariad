"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ExternalLink,
  FileUp,
  Info,
  Loader2,
  Plug,
  ShieldCheck,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Connect-Entra-ID modal. Gathers the credentials Microsoft requires for a
 * service-principal integration (tenant, client, secret OR certificate),
 * shows the Graph API scopes Ariad needs admin-consented, and runs a mock
 * "Test connection" probe before letting the user submit.
 *
 * Submitting calls `onConfirm()` — the parent runs the existing
 * Connecting → Scanning → Done flow.
 */

type Cloud = "public" | "usgov" | "china";
type AuthMethod = "secret" | "certificate";
type SyncSchedule = "manual" | "daily" | "weekly" | "monthly";
type SyncDepth = "full" | "stakeholders";
type TestStatus = "idle" | "testing" | "success" | "failure";

interface RequiredScope {
  scope: string;
  purpose: string;
}

const REQUIRED_SCOPES: RequiredScope[] = [
  { scope: "User.Read.All", purpose: "Directory users" },
  { scope: "Group.Read.All", purpose: "Security + Microsoft 365 groups" },
  { scope: "Directory.Read.All", purpose: "Directory structure & roles" },
  { scope: "RoleManagement.Read.Directory", purpose: "Assigned roles" },
  { scope: "Policy.Read.All", purpose: "Conditional access + identity protection" },
];

const CLOUD_OPTIONS: Array<{ value: Cloud; label: string }> = [
  { value: "public", label: "Public" },
  { value: "usgov", label: "US Government" },
  { value: "china", label: "China" },
];

const SCHEDULE_OPTIONS: Array<{ value: SyncSchedule; label: string }> = [
  { value: "manual", label: "Manual" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export function EntraIdConnectModal({
  open,
  initial,
  onClose,
  onConfirm,
}: {
  open: boolean;
  initial?: {
    tenantId?: string;
    clientId?: string;
    schedule?: SyncSchedule;
  };
  onClose: () => void;
  onConfirm: () => void;
}) {
  // Form state
  const [displayName, setDisplayName] = useState("Production tenant");
  const [cloud, setCloud] = useState<Cloud>("public");
  const [tenantId, setTenantId] = useState(
    initial?.tenantId ?? "8c4f9b22-2e7a-4e8a-9b8a-1c2d3e4f5a6b"
  );
  const [clientId, setClientId] = useState(
    initial?.clientId ?? "fe9d4c12-1234-5678-9abc-def012345678"
  );
  const [authMethod, setAuthMethod] = useState<AuthMethod>("secret");
  const [clientSecret, setClientSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [certPassword, setCertPassword] = useState("");

  const [schedule, setSchedule] = useState<SyncSchedule>(
    initial?.schedule ?? "weekly"
  );
  const [scopeFilter, setScopeFilter] = useState("");
  const [syncDepth, setSyncDepth] = useState<SyncDepth>("full");

  const [testStatus, setTestStatus] = useState<TestStatus>("idle");
  const [grantedScopes, setGrantedScopes] = useState<Set<string>>(new Set());

  // Trap Esc to close + reset state when the modal reopens.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeRef.current();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const authValid =
    authMethod === "secret" ? clientSecret.length > 0 : Boolean(certFile);
  const formValid =
    Boolean(tenantId) && Boolean(clientId) && authValid;
  // Prototype: keep the Connect & sync button visually gated on Test connection
  // (the realistic UX), but always allow the click to fire so demos never
  // dead-end on the "user skipped Test" path.
  const looksEnabled = testStatus === "success";

  function runTest() {
    if (testStatus === "testing") return;
    setTestStatus("testing");
    setGrantedScopes(new Set());
    // Stagger checkmarks so the user sees per-scope feedback.
    REQUIRED_SCOPES.forEach((s, i) => {
      window.setTimeout(() => {
        setGrantedScopes((prev) => {
          const next = new Set(prev);
          next.add(s.scope);
          return next;
        });
        if (i === REQUIRED_SCOPES.length - 1) {
          window.setTimeout(() => setTestStatus("success"), 200);
        }
      }, 600 + i * 300);
    });
  }

  function submit() {
    // Always proceed — see `looksEnabled` comment above.
    onConfirm();
  }

  const consentUrl = `https://login.microsoftonline.com/${tenantId || "{tenant}"}/adminconsent?client_id=${clientId || "{appId}"}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="entra-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-card-border bg-card shadow-2xl">
        {/* Header */}
        <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-card-border bg-background/40 text-orange-300/90">
              <ShieldCheck className="size-4" />
            </div>
            <div className="flex flex-col">
              <h2 id="entra-modal-title" className="text-sm font-semibold">
                Connect Active Directory / Entra ID
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Identity · Read-only via service principal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </header>

        {/* Body */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-4">
          {/* Connection */}
          <Section title="Connection">
            <Field label="Display name" sub="Shown in Ariad" optional>
              <TextInput
                value={displayName}
                onChange={setDisplayName}
                placeholder="Production tenant"
              />
            </Field>
            <Field label="Microsoft cloud">
              <SelectInput
                value={cloud}
                onChange={(v) => setCloud(v as Cloud)}
                options={CLOUD_OPTIONS}
              />
            </Field>
          </Section>

          {/* Authentication */}
          <Section title="Authentication">
            <Field
              label="Tenant ID"
              sub="Entra ID → Overview → Tenant ID"
              required
            >
              <TextInput
                value={tenantId}
                onChange={setTenantId}
                placeholder="00000000-0000-0000-0000-000000000000"
                mono
              />
            </Field>
            <Field
              label="Application (client) ID"
              sub="App registration → Overview"
              required
            >
              <TextInput
                value={clientId}
                onChange={setClientId}
                placeholder="00000000-0000-0000-0000-000000000000"
                mono
              />
            </Field>

            <Field label="Authentication method" required>
              <div className="flex gap-2">
                <RadioPill
                  selected={authMethod === "secret"}
                  onClick={() => setAuthMethod("secret")}
                >
                  Client secret
                </RadioPill>
                <RadioPill
                  selected={authMethod === "certificate"}
                  onClick={() => setAuthMethod("certificate")}
                >
                  Certificate
                </RadioPill>
              </div>
            </Field>

            {authMethod === "secret" ? (
              <Field
                label="Client secret"
                sub="Encrypted at rest. Rotate when prompted."
                required
              >
                <div className="flex gap-2">
                  <TextInput
                    value={clientSecret}
                    onChange={setClientSecret}
                    placeholder="••••••••"
                    type={showSecret ? "text" : "password"}
                    mono
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret((v) => !v)}
                    className="rounded-md border border-card-border bg-card/40 px-3 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    {showSecret ? "Hide" : "Show"}
                  </button>
                </div>
              </Field>
            ) : (
              <>
                <Field label="Certificate (.pfx)" required>
                  <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border bg-background/40 px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-accent/30">
                    <FileUp className="size-4" />
                    {certFile ? certFile.name : "Choose .pfx file…"}
                    <input
                      type="file"
                      accept=".pfx,.p12"
                      onChange={(e) =>
                        setCertFile(e.target.files?.[0] ?? null)
                      }
                      className="sr-only"
                    />
                  </label>
                </Field>
                <Field label="Certificate password" sub="Optional" optional>
                  <TextInput
                    value={certPassword}
                    onChange={setCertPassword}
                    placeholder="••••••••"
                    type="password"
                    mono
                  />
                </Field>
              </>
            )}
          </Section>

          {/* Permissions */}
          <Section
            title="Permissions"
            note="Graph API scopes that need admin consent. Ariad uses these read-only."
          >
            <ul className="flex flex-col gap-1 rounded-lg border border-border bg-background/40 p-3">
              {REQUIRED_SCOPES.map((s) => {
                const granted = grantedScopes.has(s.scope);
                const checking = testStatus === "testing" && !granted;
                return (
                  <li
                    key={s.scope}
                    className="flex items-center justify-between gap-3 py-1 text-xs"
                  >
                    <div className="flex min-w-0 flex-col">
                      <span className="font-mono text-[11px] text-foreground">
                        {s.scope}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {s.purpose}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                        granted
                          ? "bg-success/15 text-success"
                          : checking
                          ? "bg-primary/15 text-primary"
                          : testStatus === "failure"
                          ? "bg-destructive/15 text-destructive"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {granted ? (
                        <>
                          <Check className="size-2.5" /> Granted
                        </>
                      ) : checking ? (
                        <>
                          <Loader2 className="size-2.5 animate-spin" /> Checking
                        </>
                      ) : testStatus === "failure" ? (
                        <>
                          <AlertCircle className="size-2.5" /> Failed
                        </>
                      ) : (
                        "Not yet consented"
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            <a
              href={consentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1 text-[11px] text-primary hover:underline"
            >
              Open admin-consent URL
              <ExternalLink className="size-3" />
            </a>
          </Section>

          {/* Sync */}
          <Section title="Sync">
            <Field label="Sync schedule" required>
              <div className="flex flex-wrap gap-1.5">
                {SCHEDULE_OPTIONS.map((s) => (
                  <RadioPill
                    key={s.value}
                    selected={schedule === s.value}
                    onClick={() => setSchedule(s.value)}
                  >
                    {s.label}
                  </RadioPill>
                ))}
              </div>
            </Field>
            <Field
              label="Scope filter"
              sub="Leave blank to sync everything"
              optional
            >
              <TextInput
                value={scopeFilter}
                onChange={setScopeFilter}
                placeholder='Only members of "Engineering" group'
              />
            </Field>
            <Field label="Initial sync depth">
              <div className="flex gap-2">
                <RadioPill
                  selected={syncDepth === "full"}
                  onClick={() => setSyncDepth("full")}
                >
                  Full directory
                </RadioPill>
                <RadioPill
                  selected={syncDepth === "stakeholders"}
                  onClick={() => setSyncDepth("stakeholders")}
                >
                  Just stakeholder groups
                </RadioPill>
              </div>
            </Field>
          </Section>
        </div>

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card/60 px-5 py-3">
          <button
            type="button"
            onClick={runTest}
            disabled={!formValid || testStatus === "testing"}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors",
              testStatus === "success"
                ? "border-success/40 bg-success/10 text-success"
                : "border-card-border bg-card/40 text-foreground hover:bg-accent/40",
              "disabled:cursor-not-allowed disabled:opacity-50"
            )}
          >
            {testStatus === "testing" ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Testing…
              </>
            ) : testStatus === "success" ? (
              <>
                <Check className="size-3.5" />
                {grantedScopes.size} of {REQUIRED_SCOPES.length} scopes granted
              </>
            ) : (
              <>
                <Info className="size-3.5" />
                Test connection
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submit}
              aria-disabled={!looksEnabled}
              title={
                looksEnabled
                  ? undefined
                  : "Run Test connection first (prototype: clicking still proceeds)"
              }
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors",
                looksEnabled
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-muted text-muted-foreground opacity-60 hover:opacity-80"
              )}
            >
              <Plug className="size-3.5" />
              Connect &amp; sync
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

/* ─── Field primitives ────────────────────────────────────────────────────── */

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <header className="flex flex-col gap-0.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {title}
        </h3>
        {note ? (
          <p className="text-[11px] text-muted-foreground/80">{note}</p>
        ) : null}
      </header>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

function Field({
  label,
  sub,
  required,
  optional,
  children,
}: {
  label: string;
  sub?: string;
  required?: boolean;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label className="text-xs font-medium text-foreground">
          {label}
          {required ? (
            <span className="ml-1 text-destructive">*</span>
          ) : optional ? (
            <span className="ml-1 text-[10px] font-normal text-muted-foreground/70">
              optional
            </span>
          ) : null}
        </label>
        {sub ? (
          <span className="text-[10px] text-muted-foreground/70">{sub}</span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  type = "text",
  mono = false,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: "text" | "password";
  mono?: boolean;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={cn(
        "h-8 w-full flex-1 rounded-md border border-input bg-card/40 px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        mono && "font-mono"
      )}
    />
  );
}

function SelectInput<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="h-8 w-full rounded-md border border-input bg-card/40 px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function RadioPill({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
        selected
          ? "border-primary/40 bg-primary/10 text-primary"
          : "border-card-border bg-card/40 text-muted-foreground hover:bg-accent/40 hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}
