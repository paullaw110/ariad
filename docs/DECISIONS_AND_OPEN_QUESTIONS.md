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
