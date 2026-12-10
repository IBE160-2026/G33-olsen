---
id: SPEC-prosjektmelk
companions:
  - ../../planning-artifacts/prds/prd-G33-Olsen-2026-10-18/prd.md
  - ../../planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md
  - ../../planning-artifacts/ux-designs/ux-G33-Olsen-2026-11-29/DESIGN.md
  - ../../planning-artifacts/ux-designs/ux-G33-Olsen-2026-11-29/EXPERIENCE.md
  - ../../planning-artifacts/architecture/architecture-G33-Olsen-2026-11-29/ARCHITECTURE-SPINE.md
---

# ProsjektMelk

## Why

ProsjektMelk gives a dairy procurement buyer deterministic, explainable decision support when a weekly production plan changes. It replaces manual material arithmetic with a locally runnable, assessment-ready demonstration that makes shortages, deadlines and consequences visible without placing orders automatically.

## Capabilities

- **CAP-1 — Plan and material need**
  - **intent:** Buyer can select a scenario/week, edit outstanding production and inspect deterministic material need, shortage, deadline, calculation basis and Standard Explanation.
  - **success:** The three documented fixtures reproduce their expected quantities, dates and explanatory states through the browser flow.
- **CAP-2 — Local scenario lifecycle**
  - **intent:** Application can persist isolated scenario state and restore the documented baseline through confirmed reset.
  - **success:** Reload, scenario switch and reset preserve or restore only the specified scenario state without duplicate postings.
- **CAP-3 — Stock operations**
  - **intent:** Buyer can post validated goods receipts and confirm production consumption exactly once with linked descriptive history.
  - **success:** Receipt, completion, conflict, replay and reset fixtures pass without corrupting physical stock or history.
- **CAP-4 — Supplier follow-up**
  - **intent:** Buyer can inspect descriptive supplier history and risk without changing MRP arithmetic.
  - **success:** The documented supplier summaries and risk guard appear while quantity and fixed-lead-time deadline remain unchanged.
- **CAP-5 — Optional AI explanation**
  - **intent:** Buyer can explicitly request a constrained AI explanation of an eligible calculated result.
  - **success:** Standard Explanation remains usable without a key and any unavailable, stale or rejected AI result cannot alter the calculation or state.

## Constraints

- React, TypeScript and Vite use Functional Core, Imperative Shell with ports/adapters; domain rules remain pure and independently testable.
- Versioned local persistence is owned by one adapter; commands are scenario-, revision- and command-ID-bound, commit atomically and use exact decimal arithmetic.
- UI and provider code cannot override calculation rules; provider keys never reach browser code.
- Core operation, reset and tests must run locally from README without a paid provider or external infrastructure.

## Non-goals

- Automatic orders, supplier contact, authentication, multi-user sync, ERP integration, trends, batch tracing, per-event reversal and time-phased cross-week planning.

## Success signal

An assessor can follow README on a clean machine, run the application and automated tests, reset demo data, and demonstrate the complete Increment 1 scenario chain without manual arithmetic or an API key.
