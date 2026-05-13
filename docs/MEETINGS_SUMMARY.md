# Meetings Summary

This is the distilled project memory from the key Ariad Zero meetings so far.

## 2026-04-23 — Ariad Zero Deep Dive
What mattered:
- Khane walked through the full intended Zero product flow.
- Zero is the discovery/front-end planning product in the Ariad lifecycle.
- It ingests a defined outcome, discovers the client’s current state, runs gap analysis, and generates downstream recommendations.
- The product is highly dynamic and approval-heavy.

Big takeaways:
- five fixed discovery dimensions
- editable discovery, but recommendation-based downstream layers
- likely multi-stakeholder collaboration model
- the product is powerful but very easy to let sprawl

## 2026-05-05 — Working Methods Discussion
What mattered:
- Brian walked Paul through how Zero work should be tracked in Jira.
- Paul was expected to improve weak story definitions with real description / acceptance criteria quality.
- Outcome flow was identified as the first major design priority.
- BSC uses story points, not time estimates, and half-time planning was framed around ~8 points.

Big takeaways:
- create/edit stories from the correct backlog area
- Outcome flow first
- Paul owns story quality for design work
- product cadence matters more than squad cadence for this work

## 2026-05-06 — Zero Kickoff and Backlog Population
What mattered:
- The team officially kicked off Zero.
- Zero was framed as the discovery/planning layer that improves predictability before Orchestrate, Automate, and downstream tracking do the rest.
- The immediate focus became MVP scope definition, platform foundation, connector work, and architecture decisions.
- Context Lake started to emerge as the central technical backbone.

Big takeaways:
- July MVP target was discussed, but treated as provisional
- common connectors can begin before final environment clarity
- Context Lake foundation first, MCP later
- Paul’s UI lane started to become clearer, but still flexible

## 2026-05-08 — Ariad Zero Standup
What mattered:
- The team reframed the sprint as a groundwork / architecture sprint.
- The sprint focus was main-screen mockups, Context Lake/platform foundation, AWS deployment setup, and architecture/decision spikes.
- Paul’s first review set became explicit: outcome tables, outcome overview, and roles/collaboration.

Big takeaways:
- the sprint is not about pretending feature completeness exists yet
- the mockups are the first thing that will make Zero feel concrete
- setup and architecture work still dominate the sprint

## 2026-05-11 — Ariad Zero Standup
What mattered:
- The likely MVP use case is now trending toward Broadcom → AWS migration.
- Paul’s design-system setup time was explicitly recognized as real sprint work.
- The team remains deep in setup / architecture / coordination mode.

Big takeaways:
- Broadcom-based MVP direction is gaining weight
- design-system understanding is a real prerequisite to design velocity
- Zero still has a lot of infrastructure and systems-definition work before it feels stable

## 2026-05-12 — Mockups Review (Paul, Brian, Khane, Gus)
What mattered:
- Paul walked through the working prototype (outcomes table + outcome workspace).
- Khane validated the workspace-shell direction: rail grouped into Context · Current state · Recommendations · Plan + right inspector. Liked the "drilling down + rolling up" feel.
- Outcome roster confirmed as **per-outcome**, 8-10 stakeholders max, leadership/manager/VP-level (not engineers). RBAC noted for backend.
- Outcomes table needs an **Owner + Team** column with avatar-group overflow.
- Progress column should show **percentage AND current stage name** ("60% · Orchestrate"), not just a number.
- Khane set the MVP phase math: **5 phases × 20%** = honest progress signal. Drop the 0-100% guess.
- Threaded feedback at the **field level** — same pattern Orchestrate already uses. Two-way conversations, not one-way Accept/Reject.
- "Collaboration & Roles" full-page view is good content but the wrong entry point. Promote it to be the **landing Overview** for an outcome; rename the existing imported-context page to **Summary**.
- **Connectors live inside Discovery** (alongside an AI interview), not as a standalone phase. Standardize vocab on "connector" (not "integration"). Each connector has input fields + secrets + schedule (daily/weekly/monthly).
- Process: page-by-page sign-off in the next review so engineering can start building toward frozen mockups.
- Gus had no design-side feedback yet — still scoping the connector ingestion path and the Customer Relations → Zero handoff data shape.

Big takeaways:
- Workspace shell is validated; prototype direction is correct
- The next pass needs real content depth in phases 2-5 (Discovery / Gap / Orchestrate / Automate / Plan)
- The 5-phase model with Summary as non-phase context is the agreed MVP
- We're transitioning from "explore" mode to "lock down for engineering" mode

## 2026-05-13 — Prototype build pass
Not a meeting, but worth recording: the prototype was significantly extended after the May 12 review to address Khane's feedback. See [DECISIONS.md](DECISIONS.md) and [ARCHITECTURE.md](ARCHITECTURE.md) for the full build log.

Highlights:
- Workspace IA finalized (Overview / Summary / Discovery+Gap / Orchestrate / Automate / Testing / Plan)
- 5-phase math wired everywhere; lifecycle / progress / approval flags derived
- Reusable approval primitives (`ApprovalTriplet`, `ApprovalBatchBar`, `TraceChip`, `ConfidenceMeter`) added and used across phases
- All 5 phases now have realistic seeded content (Discovery findings, gap rows, scope cards, orchestrate phases, automate resources, testing gates)
- Threaded feedback live on the Overview queue
- 42-test Playwright QA suite passes
