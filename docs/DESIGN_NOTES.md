# Design Notes

## Current design lane
The earliest Zero design work has been framed around:
- outcome tables
- outcome overview
- roles and collaboration

Those were explicitly called out as the first mockup review set.

## Why those screens matter
The team has repeatedly treated mockups as the first thing that makes Zero feel real instead of theoretical.

That means early screens should:
- establish the app shell
- establish the table/list/detail rhythm
- establish the role / approval / collaboration model
- prove that the product can be made legible before deeper architecture is fully settled

## Collaboration / roles direction
Likely v1 roles:
- Outcome Owner
- Approver
- Contributor

Recommended mental model:
- contributor suggests
- approver validates
- owner finalizes

That is the right frame for the product because Ariad Zero is not a Google Docs-style free-for-all.

## Collaboration story needs to solve
- who is involved in an outcome
- what each role can do
- how suggestions / feedback are reviewed
- how approved content becomes the source of truth
- how downstream items get flagged if accepted changes affect them

## shadcndesign / shadcn usage guidance
This prototype repo and the Ariad design work are tied to shadcn-style component thinking.

Important mental model:
- build from system pieces, not freestyle frames
- start with shell and pattern structure first
- use semantic tokens, not random hex values
- use tables, cards, tabs, sheets, dialogs, and forms consistently

## Table guidance
Use **Table** for:
- stakeholder / role list
- approval responsibilities
- simple integrations summaries
- straightforward structured records

Use **Data Table** when real interaction is needed:
- sorting
- filtering
- larger row sets
- heavier management behavior

## Token guidance
The shadcn token system is easiest if you separate:
- **tokens** = semantic roles (`background`, `foreground`, `accent`, `border`, etc.)
- **modes** = light / dark
- **themes** = broader palette/style system

For tables specifically:
- row background → `background`
- row hover / active → `accent`
- header background → `muted`
- main text → `foreground`
- secondary text → `muted-foreground`
- lines / dividers → `border`

## Current design-system reality
Paul’s early design work was slowed by needing to understand the shared design system.
That setup/learning time was later acknowledged by the team as real sprint work.

Ongoing implication:
- continued alignment with Christelle on components and variables is part of the design work itself, not overhead outside it

## Practical prototype order
The current best order is:
1. collaboration + roles
2. outcome overview
3. outcomes list / dashboard
4. discovery shell / IA
5. one representative detailed discovery path
6. gap analysis
7. downstream recommendation layers

## Working principle
If a screen does not help the user understand the current state, the gap, the recommendation, or the approval needed to move forward, it probably does not belong.
