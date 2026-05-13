# Decisions Log

The "why" behind the prototype as built. Listed roughly in the order they were made. Pair with [ARCHITECTURE.md](ARCHITECTURE.md) (the what).

## Foundation

### D1 · Use Next.js 16 + React 19 + Tailwind v4 (already chosen before this work)

This stack is bleeding-edge — `params` and `searchParams` are now Promises in dynamic routes, Tailwind v4 has the `@theme inline` mechanism, the shadcn flavor used is `base-nova` over base-ui (not Radix). Treat training-data assumptions about Next 14/15 patterns as stale; check `node_modules/next/dist/docs/` when reaching for an API.

### D2 · Dark mode by default; light mode is a peer (not an afterthought)

Stakeholders demo from the dark Figma; light is needed for stakeholder accessibility prefs. The toggle is in the TopNav. An inline script reads `localStorage.ariad.theme` *before* hydration to avoid a flash of wrong-theme content. Light-mode tokens were tuned separately so chrome (`--sidebar: #ffffff`) reads as lighter than content (`--background: #f4f4f5`).

### D3 · Geist font as the single typeface

Already loaded in the original scaffold but broken (self-referencing `--font-sans` chain). Fixed by setting `font-family` directly on `<html>` from `var(--font-geist-sans)` and on `<code/kbd/samp/pre>` for monospace.

## Information architecture

### D4 · Workspace shell, not a wizard stepper

Lovable's prototype used a horizontal "Step 1 of 7" stepper at the top of every page (~150px). We replaced it with a left-rail workspace navigation grouped into chapters (Context · Current state · Recommendations · Plan), a 52px context bar, and a 6px segmented phase strip.

**Why:** Steppers are for one-time linear flows. Ariad Zero is a long-running editable workspace where work happens non-linearly. Stakeholders revisit prior phases to revise. The rail makes that motion legible without making it feel illicit. The phase strip preserves the sequential story without the chrome cost.

### D5 · Gap lives inside Discovery (as a tab), not as its own phase

Lovable had Gap as its own "Step 3". We made it `/discovery?tab=gap`.

**Why:** Gap is *computed* from Discovery findings — it isn't authored. Showing it as a peer of Discovery suggests it's a separate editing surface; making it a tab honors the actual data dependency. The rail item count drops from 7 to 6, the data dependency becomes visually honest, and one click navigates between cause and effect.

### D6 · Overview (cross-cutting home) replaces Collaboration page as the landing route

Originally `/outcomes/[id]` was the imported-context page and a separate `/outcomes/[id]/collaboration` showed the feedback queue + stakeholders + decision history. After the May 12 mockup review, Khane pointed out that the "Collaboration & Roles" content was actually the natural landing view for an outcome — it's the at-a-glance "what's happening" dashboard.

**Resolution:** renamed the imported-context page to `/summary`. Promoted the cross-cutting view to `/outcomes/[id]` (the new Overview / home). Old `/activity` and `/collaboration` URLs 307 to the new home.

### D7 · Three-state taxonomy for everything reviewable

Reduced from a 6-state internal model to three user-facing states: **Needs you · Waiting · Done**. One question matters: *is the ball in my court?*

- Amber `CircleAlert` for **Needs you** (with count for sub-items)
- Gray `Lock` for **Waiting** (upstream block, or someone else has the ball)
- Green `BadgeCheck` for **Done**

Internally we keep the richer union (`pending / approved / rejected / in_thread / ready_for_approval / awaiting_upstream`) because the copy on the approval card needs the granularity. But the rail badge and the at-a-glance UI surface only three states.

### D8 · Reserve color semantics strictly

- **Red** = high-severity risks + destructive actions only
- **Primary blue** = active page + primary action only (not status)
- **Amber** = needs you (not "in progress")
- **Green** = done / confirmed
- **Orange `--sidebar-accent-foreground`** = Owner role badge + brand mark only (previously also used for active-state, which conflicted with amber-means-needs-you; reverted in token cleanup)

### D9 · Approve / Reject / Feedback is a *primitive*, not a per-page feature

Lovable scattered Approve/Reject buttons across pages with subtly different shapes. We formalized `<ApprovalTriplet />` as a reusable component. It drops onto findings, gap rows, scope items, phases, resources, and gates. Aggregated by `<ApprovalBatchBar />` for page-level "X of Y approved" headers.

**Why:** stakeholders learn the action language once. Per-item, per-section, per-phase — same shape, same colors.

## Phase math

### D10 · 5 phases for MVP, not 6+1

Per Khane in the May 12 review: *"if we just do, was there five phases in total, 20% to each phase and say, hey, you completed phase three. You're at 60% done"*.

**Phases:** Discovery → Orchestrate → Automate → Testing → Transformation Plan. **Summary is not a phase** — it's imported context. **Overview is not a phase** — it's the home dashboard.

This collapses 6 visual rail items into a clean 5-step phase math: `progress = phasesApproved × 20%`.

### D11 · Drop `outcome.status` / `progress` / `approved` / `completion` as stored fields — derive

Previously these were independent fields that could drift. Now `phasesApproved: 0..5` is the single stored signal and everything derives:
- Lifecycle (Planning / Active / Completed)
- Progress percent
- isApproved flag
- Dimension completion (`confirmed / total` findings)

Fewer fields, no drift, one place to bump for a demo cascade test.

### D12 · Progress shows percentage AND current phase name

`60% · Orchestrate`, not just `60%`. The number alone is opaque; the phase name answers Khane's *"yes I'm 75% done, but where am I truly at?"*

## Collaboration & roles

### D13 · Roles confirmed: Owner / Approver / Contributor / Viewer (per-outcome, not global)

Per the May 12 review:
- Outcome roster is **per-outcome** (not org-wide)
- 8-10 stakeholders maximum per outcome
- Typically leadership/manager/VP-level, not engineers
- Owner sees only outcomes they own; assignees see only outcomes they're assigned to (RBAC noted for future implementation)

### D14 · Hybrid invite model: low friction + just-in-time gates

We don't force a "setup team" wizard up front. Instead:
1. Owner is set at outcome creation (often passed in from upstream)
2. Soft prompts to add SMEs on Discovery entry (per-dimension)
3. **Hard gate** at the Discovery → Gap transition: need at least one Approver to approve anything
4. Always-on management via the **Collaborators chip** in the context bar / Overview header

The InviteDialog supports role-at-invite and dimension scoping for Contributors. Invited stakeholders show with a "Pending invite" pill until acceptance (which is mocked).

### D15 · Threaded feedback at the field level — not one-way Accept/Reject

Per the May 12 review: stakeholders need to **talk through** feedback before resolving it, not just thumbs-up/down. The `<FeedbackThread />` component supports a running message list with reply composer (`Cmd+Enter` to send), capped by the existing Reject / Accept-and-regenerate action triplet at the bottom.

The thread starts seeded with the rationale as message 0. New replies append. Resolution = Accept or Reject — the conversation persists in Decision history.

## Inspector & navigation

### D16 · Persistent right inspector for context-aware collaboration

The May 12 review confirmed the inspector pattern: a 320px right panel with **Feedback · Co-pilot · People · Activity** tabs, scoped to whatever rail item is active. On `/discovery/governance` you see only governance feedback; on `/orchestrate` you see orchestrate-scoped feedback.

Inspector visibility persists in localStorage. The Co-pilot tab surfaces `aiSurfaced` discovery findings as accept-into-feed suggestions.

### D17 · TopNav bell tray for cross-outcome activity

The bell is the global escape hatch — clicking it pops a small tray with recent feedback items across *all* outcomes. The "View all activity →" link navigates to the active outcome's Overview (which IS its activity surface).

### D18 · "How do I get back to the table" — breadcrumb in context bar

When we slimmed the giant outcome header, we accidentally lost the breadcrumb. The context bar's "Outcomes / Name" pattern restores it. The Ariad Zero brand logo and the Outcomes icon in the global sidebar both also return to `/`.

## Content shape per phase

### D19 · Discovery uses a finding-feed archetype, not chat

Lovable's Discovery led with an AI Interview chat. We dropped the chat as a primary page and reframed it as a **contextual co-pilot in the inspector** that surfaces findings the user can accept into the dimension feed.

**Why:** chat is a poor primary surface for hours-of-work content. The interview metaphor implies the AI is solving everything, when in reality the system is **AI + connector data + human confirmation**. A finding feed shows all three origins (Connector / AI / Human) honestly.

### D20 · Gap uses a comparative grid + scope cards

Per-dimension rows showing Current → Target → Gap % → Severity with an inline ApprovalTriplet. Below the rows: scope cards for items that exceed the originally defined budget/timeline, using Lovable's excellent "Why needed / Why out of scope / If not included" template (kept verbatim — it's the best UX pattern in their export).

### D21 · Orchestrate / Automate / Testing use a single proposal-stack archetype

Same `<RecommendationCard />` for all three:
- Orchestrate: 5 phase cards grouped by phase number, each listing agents + tasks + personnel
- Automate: 10 resource cards grouped by category (Compute / Data / Networking / Security / AI) with cost rollup by dimension
- Testing: 5 gate cards grouped by cadence (Pre-cutover / During / Post-cutover) with pass-criteria blocks

Each card carries its **TraceChip** back to the originating Gap row, making the response → problem link clickable.

### D22 · Plan uses document mode

The Transformation Plan page is read-only, anchor-linked, single-column, optimized for PDF export. Right-side TOC navigates between Executive Summary · Goal Achievement · Discovery Findings · Orchestration · Infrastructure · Testing & Validation · Risk Analysis · Roadmap · Sign-Off. One primary CTA: "Sign off & generate transformation plan PDF" (visual-only in the prototype).

### D23 · Drop the mind map (Orchestrate) and architecture diagram (Automate)

Both were Lovable carryovers that didn't earn their pixels. The mind map showed Current → 5 phases → Future once and added nothing the rail wasn't already conveying. The architecture diagram was generic Azure marketing (Ingress / App / Data / Intelligence / Observability layers) — not specific enough to this transformation to be load-bearing.

## Connectors

### D24 · Connectors live inside Discovery, not as a standalone phase

Per the May 12 review (Khane + Gus): connectors are part of *how discovery happens*, not a separate workflow. Each connector has its own config (URL / credentials / schedule) and ingests data into the Context Lake. The page sits at `/outcomes/[id]/discovery/connectors` and is a sub-item of Discovery in the rail.

Three mock connectors are seeded: AWS Resource Inventory (synced), Broadcom Workstation (pending first sync), GitHub Organization (error).

### D25 · Vocabulary: "Connector" not "Integration"

Per the May 12 review — they're synonymous but standardize on "connector" going forward.

## Out of scope (this pass)

- Real RBAC
- Sales-side outcome import shape (Gus blocked on visibility into Customer Relations; revisit)
- Real connector backend
- PDF export of the Transformation Plan — button is visual-only
- Persisted per-item approval state — currently local to each page, resets on navigation
- Scroll-spy on the Plan TOC — anchor links work, scroll-spy would be the next polish
- Mind-map / architecture-diagram visualizations (decided drop)
- Editing infrastructure resources or phases — recommendations are review-only in this pass
- AI Interview chat as a primary page (lives as inspector co-pilot)

## Open questions (still to clarify with team)

- **Exact confidence-meter math.** Currently derived from approval state for findings and `confirmed/total` for dimensions. Production may want connector freshness + data quality signals folded in.
- **Phase-approval workflow.** Right now flipping `phasesApproved` is a bare flag. Real flow has at least one Approver sign-off, possibly a multi-approver rule.
- **"Reject" on a recommendation.** Does rejecting Phase 3 cascade-block Phase 4, or does it just send Phase 3 back for revision? Prototype treats rejection as a soft annotation.
- **Owner-can-edit-anything vs. Approver-validates split.** The brief says contributors can't overwrite approved content. The prototype doesn't enforce this — it just shows the visual states.
