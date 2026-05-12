# Ariad Zero Product Brief

## One-line definition
Ariad Zero is the discovery and transformation-planning product in the Ariad lifecycle: it takes a defined outcome, determines the client’s current state, identifies the gap to the target state, and produces the recommendations and approvals needed before execution begins.

## Core promise
Start every transformation with auditable ground truth instead of assumptions.

## Upstream input
Ariad Zero receives a defined outcome from an upstream sales-oriented product currently referred to as Customer Relations.

That upstream product is responsible for:
- defining the client goal
- capturing success criteria
- capturing business context and risk
- framing scope at a commercial/sales level

## What Ariad Zero does with that input
Ariad Zero answers:
- Where is the client actually today?
- What is missing to reach the desired outcome?
- What systems, processes, people, controls, infrastructure, and tests are required?
- What needs approval before downstream execution begins?

## Downstream outputs
Ariad Zero feeds:
- Ariad Orchestrate
- Ariad Automate
- Ariad Validate
- final transformation planning / handoff artifacts

## Product flow
The current model is a gated sequence:

1. **Outcomes list / dashboard**
2. **Outcome overview**
3. **Discovery**
4. **Gap analysis**
5. **Orchestrate recommendations**
6. **Automate / infrastructure recommendations**
7. **Testing and validation recommendations**
8. **Transformation plan / final sign-off**

## Discovery model
Discovery is the heart of the product.

It combines:
- scanned / integrated system data
- AI inference
- AI interview questions for missing context
- human review, correction, and confirmation

### Five fixed discovery dimensions
- Technology
- Data
- Process
- People
- Governance

## Key product rules
1. Outcome definition happens upstream.
2. Discovery must stay editable.
3. Downstream sections are recommendation layers, not freeform builder surfaces.
4. Confidence in discovery matters and probably gates progression.
5. Discovery changes can cascade into downstream regeneration.
6. Re-approval should be scoped only to affected items.
7. Budget stays mostly out of the product, except where infrastructure cost is materially useful.
8. Cross-product consistency matters more than preserving current mockup specifics.

## Collaboration model
The likely first-pass roles are:
- **Outcome Owner** — broad control and accountability
- **Approver** — can approve, reject, and review feedback
- **Contributor** — can add information and submit feedback

Working rule:
- contributors should not silently overwrite approved information
- feedback should be reviewable before it regenerates downstream recommendations

## Feedback / approval model
Desired behavior:
1. a user submits feedback
2. the system shows what would change if the feedback is accepted
3. an approver accepts or rejects it
4. accepted feedback triggers targeted regeneration
5. only affected downstream items are flagged for renewed review

## Current design priorities
- clarify the Outcome flow first
- simplify Discovery without neutering it
- make confidence and approval logic understandable
- keep Orchestrate / Automate / Validate handoffs consistent with the rest of the Ariad ecosystem
- strip out budget noise and leftover mockup content that does not belong
