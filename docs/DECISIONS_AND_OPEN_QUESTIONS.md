# Decisions and Open Questions

## Things that currently feel decided

### Product structure
- Ariad Zero is a cross-product system component, not a siloed standalone product.
- Ariad Zero ingests already-defined outcomes from an upstream product rather than creating them itself.
- Discovery is organized around five static dimensions: Technology, Data, Process, People, and Governance.
- Discovery is editable/collaborative.
- Orchestrate, Automate, and Testing/Validation are recommendation-and-approval layers.

### Product behavior
- Discovery changes can cascade into downstream regeneration.
- Re-approval should be scoped to affected items.
- Budget should be removed from most Zero surfaces; infrastructure cost is the main exception.
- Collaboration likely needs role-based permissions such as Outcome Owner, Approver, and Contributor.

### Delivery/process
- Zero is currently in a groundwork / architecture-heavy phase.
- July was discussed as the MVP target, but roadmap assumptions were explicitly treated as provisional.
- The likely MVP use case is Broadcom → AWS migration.
- Design-system setup / learning counts as real work.

### Technical direction
- Context Lake is central to the discovery model.
- Context Lake foundation comes before Context Lake MCP work.
- Common connectors can begin before the final source environment is fully resolved.

## Things that are still open

### Product
- exact MVP scope and boundaries
- exact confidence threshold for progression
- exact approval granularity across screens
- exact stakeholder permission rules in detail
- exact mental model for showing downstream changes after regeneration

### Technical
- exact Context Lake schema
- exact API surface
- exact MCP boundary
- exact outcome onboarding / interview agent configuration
- exact division of responsibilities across Convex, Zero app surfaces, and separate backend services
- final sandbox/source-environment setup details

### Design
- exactly how much of the AI interview is centralized vs embedded per dimension
- exactly how much detail belongs on the transformation-plan summary vs drill-downs
- exact design-system/component rules that should be treated as canonical across Ariad

## Current practical assumption
When something is still fuzzy, assume:
- the product should remain as simple as possible
- editable discovery stays separate from recommendation layers
- approval and feedback should be visible and understandable
- cross-product consistency beats one-off cleverness

## Decisions made during the May 2026 prototype build

For the full log of design + technical decisions made while building the prototype, see [DECISIONS.md](DECISIONS.md). Highlights that update the canonical brief:

### Confirmed in May 12 mockup review
- **5 phases for MVP**, not 6+1. Discovery → Orchestrate → Automate → Testing → Transformation Plan. Summary is read-only imported context, not a phase.
- **Progress shows percentage + current phase name** (e.g. "60% · Orchestrate"), derived from `phasesApproved × 20%`.
- **Outcomes table gets Owner + Team column** with avatar-group overflow.
- **Per-outcome teams** (not org-wide), 8-10 stakeholders max, leadership-level.
- **Feedback is field-anchored + threaded** — two-way conversation, not one-way Accept/Reject.
- **Connectors live inside Discovery**, standardize on "connector" not "integration".

### Reshaped the IA from the original product brief
- **Gap is a tab inside Discovery**, not a peer phase (data flow: Discovery → Gap is computed, not authored)
- **The new top-level Overview is the cross-cutting home** (queue / team / activity) — what was previously called Overview is renamed **Summary** (imported context dossier)
- **Approve / Reject / Feedback is a reusable primitive**, not a per-page feature — drops onto findings, gap rows, scope items, phases, resources, gates

### Status taxonomy
- **3 user-facing states** everywhere reviewable: Needs you · Waiting · Done
- **Amber = needs you**, gray = waiting, green = done; red reserved for high-severity risks + destructive actions; blue/primary reserved for active page + primary action; orange reserved for Owner role + brand mark
- Stored status fields (`status`, `progress`, `approved`, `completion`, finding `needs_review`/`ai_suggestion`) all **dropped in favor of derivations**

## Open questions still pending team input

In addition to the original list:

- **Connector backend shape** — Gus is still scoping the connector ingestion path; the prototype's Connectors page is fully mock
- **Customer Relations → Zero handoff data shape** — Gus blocked on visibility into the upstream sales product
- **Confidence-meter math** — currently derived from approval state + confirmed/total; production may want connector freshness + data quality signals folded in
- **Phase-approval workflow** — flipping `phasesApproved` is a bare flag in the prototype; real flow likely has at least one Approver sign-off, possibly multi-approver
- **Reject-cascade behavior** — does rejecting Phase 3 cascade-block Phase 4 regeneration, or just send Phase 3 back for revision?
- **Owner-can-edit-anything vs. Approver-validates split** — brief says contributors can't overwrite approved content; prototype shows the visual states but doesn't enforce
