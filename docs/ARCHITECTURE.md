# Prototype Architecture

A reference for the Ariad Zero prototype as it stands. Captures **what was built**, **how it's organized**, and **what every part is for**. Pair with [DECISIONS.md](DECISIONS.md) (why) and [PROTOTYPE_GUIDE.md](PROTOTYPE_GUIDE.md) (how to use + extend).

## Top-level shape

```
app/
  layout.tsx                    Root layout. Theme init script. Geist fonts.
  globals.css                   Token system (light + dark), @theme inline, base styles
  page.tsx                      Outcomes list (table with 5 rows)
  outcomes/[id]/
    layout.tsx                  Outcome workspace shell wrapper
    page.tsx                    Overview (home dashboard for the outcome)
    summary/                    Imported context dossier
    discovery/                  Discovery hub + dimensions + Gap tab
      [dimension]/              Per-dimension finding feed
      connectors/               Connectors page (under Discovery)
    orchestrate/                Phase proposal stack
    automate/                   Resource proposal stack
    testing/                    Validation gate stack
    plan/                       Transformation plan in document mode
    activity/                   Legacy URL — 307 → /outcomes/[id]
    collaboration/              Legacy URL — 307 → /outcomes/[id]
    transformation/             Legacy URL — 307 → /outcomes/[id]/plan
    gap/                        Legacy URL — 307 → /outcomes/[id]/discovery?tab=gap
components/
  app-shell.tsx                 TopNav + global sidebar + ActivityTray + ThemeToggle
  outcome-workspace-shell.tsx   Workspace = context bar + phase strip + rail + content + inspector
  outcome-context-bar.tsx       ~52px persistent strip: name · status · owner · progress · inspector toggle
  phase-strip.tsx               6px segmented progress + "Phase X of 5 · NAME · Next: NAME"
  workspace-rail.tsx            240px collapsible rail w/ chapter groups + status badges
  inspector-panel.tsx           320px right rail: Feedback · Co-pilot · People · Activity tabs
  approval-card.tsx             Section-level approval state card ("Needs you / Waiting / Ready")
  approval-triplet.tsx          Reusable Approve / Reject / Feedback button row
  approval-batch-bar.tsx        Page-level "X of Y approved" bar with bulk actions
  confidence-meter.tsx          3-segment Low/Medium/High bar
  trace-chip.tsx                "Closes gap: X →" linkable chip
  recommendation-card.tsx       Reusable card container for phases/resources/gates
  finding-card.tsx              Discovery finding row with origin/confidence/approval triplet
  scope-card.tsx                Standalone gap scope card (replaced by inline variant in gap-panel)
  gap-panel.tsx                 Comparative grid + dimension rows + scope cards (Gap tab)
  feedback-thread.tsx           Threaded conversation on a feedback item
  invite-dialog.tsx             Multi-field invite-collaborator dialog
  activity-tray.tsx             TopNav bell popover with cross-outcome activity
  theme-toggle.tsx              Sun/Moon button with localStorage persistence
  outcome-header.tsx            (Deprecated — replaced by outcome-context-bar)
  studio-step-placeholder.tsx   (Deprecated — replaced by per-phase pages)
  studio-stepper.tsx            (Deprecated — replaced by phase-strip + workspace-rail)
  section-status-badge.tsx      Rail item status badge (3-state)
  status-badge.tsx              Outcome lifecycle pill (Planning / Active / Completed)
  role-badge.tsx                Collaborator role pill (Owner / Approver / Contributor / Viewer)
  ui/                           shadcn/base-ui primitives (button, card, avatar, dialog, etc.)
lib/
  outcomes.ts                   Outcome type + 5 seeded outcomes
  outcome-status.ts             Section state derivation
  phases.ts                     5-phase model + progress math + lifecycle
  section-state.ts              Active-route derivation + dimensions + state union
  approval.ts                   Approval state primitive + tone helpers
  discovery.ts                  Discovery dimensions + findings + helpers
  gap.ts                        Per-dimension gap rows + scope/trade-off items
  recommendations.ts            Orchestrate phases + Automate resources + Testing gates
  collaboration.ts              Stakeholders + feedback items + roles
  connectors.ts                 Connector type + mock connectors
  utils.ts                      cn() class merger
docs/                           This documentation
tests/
  qa.spec.ts                    42-test Playwright QA suite
playwright.config.ts            Chromium, 1440×900, baseURL :3000
.claude/launch.json             Preview server config
```

## Workspace shell (anatomy)

When the user enters an outcome at `/outcomes/[id]`, this is the visual stack from top to bottom:

```
┌─────────────────────────────────────────────────────────────────────────┐
│ AppShell TopNav · 64px                                                  │
│   Brand · product tabs (Zero / Automate / Orchestrate / Validate) ·     │
│   ThemeToggle · ActivityTray · Avatar · Logout                          │
├─────────────────────────────────────────────────────────────────────────┤
│ OutcomeContextBar · 52px                                                │
│   Outcomes / Name · Lifecycle pill · Owner avatar+name ·                │
│   Progress meter (% + active phase name) · Inspector toggle             │
├─────────────────────────────────────────────────────────────────────────┤
│ PhaseStrip · ~30px                                                      │
│   5 segmented bars (green=approved · primary=active · muted=upcoming)  │
│   "Phase N of 5 · DISCOVERY · NEXT: ORCHESTRATE"                        │
├──────────┬──────────────────────────────────────────────┬───────────────┤
│ Global   │ WorkspaceRail · 240px (collapsible 48px)     │ InspectorPanel│
│ Sidebar  │  Overview                                    │ 320px         │
│ 48px     │  Context — Summary                           │ (toggleable)  │
│          │  Current state — Discovery [▾]               │               │
│          │     · Technology · Data · Process …          │   Feedback /  │
│          │     · Connectors                             │   Co-pilot /  │
│          │  Recommendations — Orchestrate / Auto / Test │   People /    │
│          │  Plan — Transformation Plan                  │   Activity    │
│          │                                              │               │
└──────────┴──────────────────────────────────────────────┴───────────────┘
```

Each region has a single responsibility:
- **TopNav** = cross-product navigation + global identity. Owned by `components/app-shell.tsx`.
- **ContextBar** = always-visible outcome identity. Owned by `components/outcome-context-bar.tsx`.
- **PhaseStrip** = where you are in the 5-phase Zero journey. Data-driven from `phasesApproved`. Owned by `components/phase-strip.tsx`.
- **WorkspaceRail** = primary in-outcome navigation, chapter-grouped, status-aware. Owned by `components/workspace-rail.tsx`.
- **Content** = the active page's body. Lives in `app/outcomes/[id]/<phase>/page.tsx`.
- **Inspector** = always-on context-aware side panel (feedback for the active section, AI co-pilot suggestions, people, activity).

## Page archetypes (5)

Each phase chose a page archetype that fits its job, instead of a single template across the board:

| Phase | Job-to-be-done | Archetype | Anchor file |
|---|---|---|---|
| Summary | Read upstream context | **Dossier** | `app/outcomes/[id]/summary/page.tsx` |
| Discovery (hub + 5 dimensions + Gap tab) | Edit current-state findings + see gaps | **Finding feed + Comparative grid** | `app/outcomes/[id]/discovery/page.tsx` · `[dimension]/page.tsx` · `gap-panel.tsx` |
| Orchestrate · Automate · Testing | Review + approve proposals | **Proposal stack** | `orchestrate-client.tsx` · `automate-client.tsx` · `testing-client.tsx` |
| Transformation Plan | Read compiled record + sign off | **Document mode** | `app/outcomes/[id]/plan/page.tsx` |
| Overview | At-a-glance home | **Dashboard** | `app/outcomes/[id]/page.tsx` (composes ActivityClient) |

Each archetype reuses the same primitives but lays them out differently.

## Status / phase / progress taxonomy (the single model)

One question matters: *is the ball in my court?* Three answers.

| State | Color | Icon | Used at |
|---|---|---|---|
| **Needs you** | amber | `CircleAlert` (with count for sub-items) | Rail items, approval cards, finding open state |
| **Waiting** | gray | `Lock` | Rail items locked by upstream, in-review by another approver |
| **Done** | green | `BadgeCheck` | Approved sections, confirmed findings, signed-off phases |

- **Red** is reserved for high-severity risks and destructive actions.
- **Blue/primary** is reserved for active-page highlight and primary actions (Approve, primary buttons), *not* for state.
- **Orange `--sidebar-accent-foreground`** is reserved for the Owner role badge and the brand mark. Not used for active state.

### Outcome-level

Stored field: `phasesApproved: 0..5`. Everything else derives:
- `getLifecycle(outcome)` → `planning` (0) / `active` (1-4) / `completed` (5)
- `getProgress(outcome)` → `phasesApproved × 20` (percent)
- `isApproved(outcome)` → `phasesApproved >= 5`

### Section-level

`getSectionStatus(outcomeId, sectionId)` in `lib/outcome-status.ts` returns one of:
- `ready` (read-only or pre-prereq)
- `needs_you` (open findings count, or active phase)
- `awaiting_upstream` (locked by an earlier phase)
- `ready_for_approval` (all open work resolved, awaiting Approve)
- `in_review` (someone else has the ball)
- `approved` (signed off)

Recommendation/plan phases lock until the upstream phase is approved. Findings tagged `approval: 'rejected'` no longer count toward `needs_you`.

### Finding-level

- `status: 'open' | 'confirmed'` — what the data says
- `aiSurfaced: boolean` — origin attribute, *not* a status
- `origin?: 'connector' | 'ai' | 'human'` — display origin chip; derived from `aiSurfaced` when absent
- `approval?: ApprovalState` — per-finding decision (`pending / approved / rejected / in_thread`)

### Approval primitive

Used everywhere a thing can be reviewed.

```ts
type ApprovalState = "pending" | "approved" | "rejected" | "in_thread";
```

Rendered by `<ApprovalTriplet />` (Approve / Reject / Feedback buttons) or its compact status variant. Aggregated by `<ApprovalBatchBar />` via `summarizeApprovalStates()` for page-level "X of Y approved" headers.

## Reusable primitives (the design system layer)

| Primitive | Responsibility |
|---|---|
| `ApprovalTriplet` | The action triplet on every reviewable thing — finding, gap row, scope item, phase, resource, gate |
| `ApprovalBatchBar` | Page-level "X of Y approved" + Approve-all / Reject-all + stacked progress bar |
| `TraceChip` | Backreference chip ("Closes gap: Core ERP migration →") that links to the originating item |
| `ConfidenceMeter` | 3-segment Low/Medium/High bar; helper `confidenceFromPercent(pct)` |
| `SectionStatusBadge` | Rail item status badge (Needs you count / Waiting lock / Done check) |
| `StatusBadge` | Outcome lifecycle pill on the list |
| `RoleBadge` | Stakeholder role pill (Owner / Approver / Contributor / Viewer) |
| `RecommendationCard` | Card chrome used for phases, resources, gates. Includes meta bar (weeks / cost / risk) and trace chips. |
| `FindingCard` | Discovery finding card with origin chip + confidence + thread + triplet |
| `FeedbackThread` | Threaded reply list + composer + accept/reject resolution |
| `InviteDialog` | Name/email/title/role/dimensions/message form |
| `ActivityTray` | TopNav bell popover with cross-outcome activity items |
| `ApprovalCard` | Section-top state card ("Discovery is waiting on upstream approval") |
| `Avatar / AvatarGroup` | Circular avatar + stacked overflow group |
| `Progress` | Single-color horizontal progress bar (primary / success / warning / destructive tones) |

All consume the same token system. Color tones flow through `--background`, `--card`, `--success`, `--warning`, `--destructive`, `--primary`, `--muted` (and the sidebar variants).

## Routes

```
/                                                  Outcomes list (5 rows)
/outcomes/[id]                                     Overview (home dashboard)
/outcomes/[id]/summary                             Imported context dossier
/outcomes/[id]/discovery                           Discovery hub (Dimensions + Gap tabs)
/outcomes/[id]/discovery?tab=gap                   Gap view inside Discovery
/outcomes/[id]/discovery/[dimension]               Per-dimension finding feed
  - dimensions: technology, data, process, people, governance
/outcomes/[id]/discovery/connectors                Connector list + config (under Discovery)
/outcomes/[id]/orchestrate                         Orchestrate proposal stack
/outcomes/[id]/automate                            Automate resource stack
/outcomes/[id]/testing                             Testing gate stack
/outcomes/[id]/plan                                Transformation plan (document mode)

Legacy redirects (307):
/outcomes/[id]/activity         → /outcomes/[id]
/outcomes/[id]/collaboration    → /outcomes/[id]
/outcomes/[id]/transformation   → /outcomes/[id]/plan
/outcomes/[id]/gap              → /outcomes/[id]/discovery?tab=gap

404s:
/outcomes/no-such-outcome       (unknown outcome id)
/outcomes/[id]/discovery/X      (unknown dimension)
```

## Data model (mock)

The prototype carries **no backend**. All data lives in `lib/*.ts` as typed mock objects keyed by `outcomeId`. To extend, add to the relevant lookup map.

```ts
Outcome {
  id, name, summary, description
  phasesApproved: 0..5            ← drives everything: lifecycle, progress, gates
  priority, ownerName, ownerTitle, department
  metrics[], acceptance[]
  timeline?, budget?, risks?
}

OutcomeDiscovery {
  dimensions: [
    { id, label, description, contributorIds[],
      findings: [
        { id, title, status (open|confirmed), aiSurfaced, origin?, approval?,
          description, contributorIds[], updatedRelative }
      ]
    }
  ]
}

OutcomeGap {
  dimensionGaps, overallGapPercent, overallAssessment
  rows: [GapRow { dimension, area, currentState, targetState, gapPercent, severity, approval }]
  scopeItems: [ScopeItem { title, exceedsScope, oneTimeCostUSD, effortWeeks,
                           summary, whyNeeded, whyOutOfScope?, ifNotIncluded, approval }]
  budget: { definedUSD, requiredUSD }
}

OrchestratePlan { agents[], phases[] }
  OrchestratePhase { number, title, description, weeks, oneTimeCostUSD, risk,
                     personnel[], agentIds[], tasks[], traceTo[], approval }
AutomatePlan    { resources[] }
  AutomateResource { name, vendor, category, description, config, monthlyCostUSD,
                     dimension, traceTo, approval }
TestingPlan     { gates[] }
  TestingGate { title, kind, description, passCriteria, cadence, traceTo, approval }

OutcomeCollaboration {
  stakeholders: [Stakeholder { id, name, title, email, role, avatarHue, lastActiveRelative }]
  feedback: [FeedbackItem { submittedBy, role, status, targetStep, targetSection, section,
                            summary, currentValue, proposedValue, rationale,
                            downstreamImpact[], decisionBy?, decisionRelative? }]
}

Connector { id, name, vendor, description, schedule, status, fields[], lastSyncRelative? }
```

Five outcomes are seeded; the canonical demo outcome is `enterprise-data-migration` (full content across every phase including discovery, gap, orchestrate, automate, testing, connectors, and collaboration). `ai-ml-platform-deployment` is a fully-completed outcome (`phasesApproved: 5`) used to demo the "all phases approved" state.

## Theme system

`globals.css` defines two token sets keyed off the `.dark` class on `<html>`:

- **Light mode** — sidebar `#ffffff`, background `#f4f4f5`, card `#ffffff`, warning `#b45309` (darker amber for contrast on white)
- **Dark mode** — sidebar `#171717`, background `#0a0a0a`, card `#171717`, warning `#facc15`

The toggle is in [components/theme-toggle.tsx](../components/theme-toggle.tsx). An inline script in `layout.tsx` reads `localStorage.ariad.theme` before hydration to avoid FOUC. The theme defaults to dark for first-time visitors.

## Approval flow (end-to-end)

The same primitive shows up at multiple scopes:

```
Finding (origin: ai)              ApprovalTriplet  → finding.approval
   ↓ rolls up to
Dimension (`discovery.X`)         section status   → needs_you count
   ↓ rolls up to
Discovery hub (`discovery`)       section status   → ready_for_approval | needs_you
   ↓ approval flips
Discovery phase                   phasesApproved += 1
   ↓ unlocks
Orchestrate phases                section status   → needs_you (was awaiting_upstream)
   ↓
Orchestrate phase cards           ApprovalTriplet  → phase.approval
   ↓ rolls up to
ApprovalBatchBar                  "5 of 5 approved" → page-level progress
```

In the prototype these are *local React state* and reset on navigation. Production wires them through a real persistence layer.

## QA

A 42-test Playwright suite lives in [tests/qa.spec.ts](../tests/qa.spec.ts) covering:

- Route status codes + redirects + 404s
- Page content presence for all 5 archetypes
- Interactions (theme toggle, invite dialog, bell tray, inspector Co-pilot, approve a finding, approve all gap items)
- Console error sweep

Run: `npx playwright test` (requires dev server at `localhost:3000`).
