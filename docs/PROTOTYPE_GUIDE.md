# Prototype Guide

Quick reference for someone opening the repo cold. For depth, see [ARCHITECTURE.md](ARCHITECTURE.md). For rationale, see [DECISIONS.md](DECISIONS.md).

## Run it

```bash
npm install            # one-time
npm run dev            # http://localhost:3000
```

Default theme is dark. Toggle in the TopNav top-right (Sun/Moon icon). Theme persists per browser via `localStorage.ariad.theme`.

## What to look at first

Start at `/`, then drill into **Enterprise Data Migration** — that's the canonical fully-seeded outcome. Tour roughly in this order to follow the natural flow:

1. **`/`** — Outcomes list. Five outcomes with Owner + Team + derived Progress columns.
2. **`/outcomes/enterprise-data-migration`** — Overview (home dashboard). Pending feedback queue, stakeholders, decisions.
3. **`/outcomes/enterprise-data-migration/summary`** — Imported context dossier (description, owner, key metrics, acceptance, timeline, budget, risks).
4. **`/outcomes/enterprise-data-migration/discovery`** — Discovery hub. 5 dimension cards with confidence meters.
5. **`/outcomes/enterprise-data-migration/discovery/governance`** — A single dimension. Notice origin chips (Human / AI / Connector), confidence per finding, ApprovalTriplet per finding.
6. **`/outcomes/enterprise-data-migration/discovery?tab=gap`** — Gap tab. 53% overall gap, 5 per-dimension breakdowns, 15 gap rows with Current → Target, 5 scope cards.
7. **`/outcomes/enterprise-data-migration/discovery/connectors`** — Connector list. Click a card to expand its config + schedule.
8. **`/outcomes/enterprise-data-migration/orchestrate`** — 5 phase cards with tasks, agents, personnel. Trace chips link back to Gap rows.
9. **`/outcomes/enterprise-data-migration/automate`** — 10 cloud resources grouped by category, $16.9K/mo run-rate.
10. **`/outcomes/enterprise-data-migration/testing`** — 5 validation gates by cadence (Pre / During / Post).
11. **`/outcomes/enterprise-data-migration/plan`** — Document-mode compiled plan with anchor TOC and Sign-off CTA.

## What to demo (interaction-wise)

- **Theme toggle** in the TopNav — flips dark ↔ light with no flash.
- **Bell tray** in the TopNav — recent activity across all outcomes.
- **Inspector toggle** (right side of context bar) — toggles the 320px panel. Tabs: Feedback / Co-pilot / People / Activity. The Co-pilot tab lists AI-surfaced findings scoped to the active section.
- **Invite collaborator** — from the Overview page, or from the Inspector's People tab. Multi-field dialog with role selection + per-dimension scoping for Contributors.
- **Approve a finding** — on any dimension page, click Approve on a finding's triplet. Card border flips green; dimension status updates.
- **Approve all gap items** — on Gap tab, hit "Approve all pending" in the batch bar; counters update reactively.
- **Threaded feedback** — on Overview's feedback queue, scroll into a feedback item; the FeedbackThread has a reply composer (Cmd+Enter to send).
- **Per-outcome state cascade** — bump `phasesApproved` on `enterprise-data-migration` in `lib/outcomes.ts` from `0` to `3` and reload to see the lifecycle pill flip to Active, progress to 60%, three rail items go green, and Testing/Plan unlock.

## Which outcomes show what

| Outcome | `phasesApproved` | What it demos |
|---|---|---|
| Enterprise Data Migration | 0 | Active discovery work — pending feedback, AI-surfaced findings, mixed open/confirmed state. The canonical demo. |
| AI/ML Platform Deployment | 5 | Fully completed — all phases green, "All phases approved", acceptance 6/6 verified. |
| Customer Experience Modernization | 0 | Light Discovery seed; demos a Planning-state outcome with some AI-surfaced items. |
| Process Automation Initiative | 0 | Planning state, minimal Discovery seed. |
| Security & Compliance Overhaul | 4 | Active, 80% complete, on Transformation Plan phase. Discovery + collaboration seeded. |

## Where to add or edit content

All data is **mock and lives in `lib/`** — there is no backend.

| Want to … | Edit |
|---|---|
| Add an outcome | `lib/outcomes.ts` — push to `OUTCOMES[]`. Most fields are optional; only `phasesApproved` is required for derivations. |
| Add discovery dimensions/findings to an outcome | `lib/discovery.ts` → `DISCOVERY_DATA[outcomeId]` |
| Add gap rows / scope items | `lib/gap.ts` → `GAP_DATA[outcomeId]` |
| Add orchestrate phases / automate resources / testing gates | `lib/recommendations.ts` → `ORCHESTRATE_PLANS[outcomeId]` / `AUTOMATE_PLANS[outcomeId]` / `TESTING_PLANS[outcomeId]` |
| Add stakeholders + feedback items | `lib/collaboration.ts` → `COLLABORATION[outcomeId]` |
| Add connectors | `lib/connectors.ts` → `CONNECTORS[outcomeId]` |
| Tune light/dark theme colors | `app/globals.css` — `:root` (light) and `.dark` (dark) blocks |

## QA

A 42-test Playwright suite is included.

```bash
npx playwright test                # headless run
npx playwright test --ui           # interactive runner
npx playwright test --reporter=html  # generate HTML report
```

Requires the dev server to be running at `localhost:3000`. The suite covers:
- All 15 routes return 200
- 4 legacy redirects work
- Invalid outcome / dimension return 404
- Each page archetype renders its expected content
- Interactions: theme toggle, bell tray, invite dialog, inspector Co-pilot tab, approve a finding, approve all gap items
- No runtime console errors across all visited pages

## What's *not* in the prototype

- Real authentication or RBAC (would gate Owner-only outcomes)
- Real connector ingestion (the Connectors page only mutates local state)
- Per-item approval persistence across navigation (state resets on page change)
- PDF export of the Transformation Plan (button is visual-only)
- Mind-map or architecture-diagram visualizations (deliberately dropped)
- AI Interview as a primary page (lives as inspector co-pilot)

See [DECISIONS.md](DECISIONS.md) → "Out of scope (this pass)" for the complete list.

## File map (where to look)

- **Routes** — `app/outcomes/[id]/*/page.tsx`
- **Workspace shell** — `components/outcome-workspace-shell.tsx`
- **Rail** — `components/workspace-rail.tsx` (chapters built in `buildChapters()`)
- **Phase math + derivations** — `lib/phases.ts` and `lib/outcome-status.ts`
- **Approval primitive** — `lib/approval.ts`, `components/approval-triplet.tsx`, `components/approval-batch-bar.tsx`
- **Token system** — `app/globals.css`
- **Theme toggle** — `components/theme-toggle.tsx` + the inline script in `app/layout.tsx`

For deeper inventory, see [ARCHITECTURE.md](ARCHITECTURE.md).
