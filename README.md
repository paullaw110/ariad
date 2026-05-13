# Ariad

Fast prototype sandbox for BSC / Ariad product work.

## Stack
- Next.js
- React
- Tailwind CSS v4
- shadcn/ui-style components
- TypeScript

## Why this repo exists
This repo is for moving quickly from Figma into working product prototypes without dragging the full product stack into every experiment.

Use it for:
- Ariad Zero mockups turned into clickable prototypes
- testing shadcn/ui patterns
- prototyping tables, forms, workflows, and app shells
- sharing preview links later

## Included UI primitives
Already installed:
- Button
- Card
- Input
- Textarea
- Table
- Badge
- Tabs
- Dialog
- Sheet

Add more with:

```bash
npx shadcn@latest add <component-name>
```

## Local development
```bash
npm install
npm run dev
```

Then open:
```bash
http://localhost:3000
```

## Suggested workflow
1. Start with the shell layout.
2. Build one real product flow at a time.
3. Reuse components instead of freehand rebuilding screens.
4. Keep prototypes clean enough to evolve, not throw away.

## Project docs
See `docs/` for the current shared understanding of:
- what Ariad Zero is
- product flow and rules
- technical direction
- design-system / mockup guidance
- decisions, open questions, and meeting summaries

If you're opening the code for the first time, start with:
- `docs/PROTOTYPE_GUIDE.md` — quick reference: how to run, what to look at, where to edit content
- `docs/ARCHITECTURE.md` — what was built (routes, components, data model, page archetypes)
- `docs/DECISIONS.md` — why each major call was made

## QA
A 42-test Playwright suite covers routes, page archetypes, and interactions:

```bash
npx playwright test          # headless run; requires dev server at :3000
```

## Likely next additions
- Sidebar
- Data Table
- Select
- Checkbox
- Radio Group
- Dropdown Menu
- Form
- Separator
- Progress

## Deployment
Not wired yet, but this stack can be pushed toward Cloudflare Pages when you want shareable links.
