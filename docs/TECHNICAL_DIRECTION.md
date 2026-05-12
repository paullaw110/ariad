# Technical Direction

## Current implementation direction
The current architecture thinking from the Zero meetings points toward a stack like this:

- **Ariad / Orchestrate** remains the broader system engine
- **Ariad Zero** is tightly coupled to the broader Ariad stack, not a standalone app
- upstream outcome data lands in Ariad first
- Zero is enabled from there when the customer is using/purchasing Zero

## Context Lake
A major technical concept emerging from the meetings is the **Context Lake**.

Working understanding:
- database with API in front of it
- likely also an MCP layer in front of it
- central to Zero’s discovery model
- used to hold / expose discovery context and related system data

Important current rule:
- **Context Lake foundation comes before Context Lake MCP work**

That means the early priority is:
1. database / schema
2. API
3. connector / ingestion path
4. MCP and agent access patterns later

## Current app-layer assumptions
From the kickoff notes:
- Zero app-layer work expects **Convex / React** patterns in the broader team discussion
- this prototype repo uses **Next.js + React + Tailwind + shadcn/ui-style components** to move quickly on product prototypes
- Context Lake is treated as a separate backend/data service, not just a frontend concern

## Connectors / discovery inputs
The team expects Zero discovery to rely on connectors and related ingestion patterns.

Common connectors mentioned:
- AWS
- Azure
- GCP
- Terraform
- GitHub

Those can start before the final MVP source environment is fully resolved.

## MVP environment direction
The likely MVP use case is now trending toward:
- **Broadcom → AWS migration**

Implication:
- source-environment and sandbox decisions depend on Lee / Khane / Gus alignment
- there is still risk around how much of that environment BSC needs to stand up or simulate

## Infra / deployment notes from meetings
- Zero resources are expected to live close to the existing Ariad environment setup
- PostgreSQL / RDS setup is part of early foundation work
- there was active discussion around existing VPC / Terraform / EKS alignment
- the team wants to avoid stepping on adjacent infrastructure work from other product efforts

## What is still fuzzy
- exact Context Lake schema
- exact API shape
- exact MCP boundary
- exact Convex responsibilities vs separate service responsibilities
- exact outcome onboarding / interview agent linking between Orchestrate and Zero
- final MVP environment setup details

## What this repo should optimize for right now
Because this repo is the prototype sandbox, it should optimize for:
- fast UI iteration
- quick translation from Figma
- reusable enterprise app patterns
- easy future preview deployment
- keeping product understanding close to the code/prototypes
