# Project Overview

## What Ariad is
Ariad is BSC’s enterprise product system for governed execution in cloud and operational environments.

The current product story is a connected lifecycle:
- **Ariad Zero** — discovery and transformation planning
- **Ariad Orchestrate** — planning / coordination / agent workflows
- **Ariad Automate** — governed task execution / infrastructure and code actions
- **Ariad Validate** — testing, validation, assurance, and trust

## What Ariad Zero is
Ariad Zero is the front-end discovery and transformation-planning product in that lifecycle.

It is meant to:
- ingest a defined business outcome from an upstream system
- establish the client’s current-state baseline
- identify the gap to the target state
- generate recommendations and approvals needed to move into orchestration, infrastructure, testing, and execution

## What Ariad Zero is not
- not the original outcome-definition workflow
- not a sales/proposal product
- not a generic dashboard
- not a freeform process-builder like Orchestrate itself
- not primarily a budgeting tool

## Current project status
Ariad Zero is still in early definition / architecture / prototype mode.

The work so far has focused on:
- product definition from meeting transcripts
- turning loose concepts into a working brief
- early design-system onboarding
- planning the first mockups
- standing up a prototype sandbox repo (`ariad`)
- clarifying the technical backbone around Context Lake

## Prototype sandbox
This repo exists to move quickly from Figma into working product prototypes.

Current repo stack:
- Next.js 16
- React 19
- Tailwind CSS v4
- TypeScript
- shadcn/ui-style components

## Current likely MVP direction
The likely MVP use case is currently trending toward:
- **Broadcom → AWS migration**

That is still dependent on alignment with Lee / Khane and related source-environment setup.

## Why this repo matters
This repo is not the full product implementation. It is the fast prototype environment for:
- Ariad Zero screens
- system-level UI patterns
- design-system translation from Figma
- early stakeholder reviews
- shareable prototype links later
