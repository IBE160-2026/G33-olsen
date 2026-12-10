---
name: ProsjektMelk
type: architecture-spine
purpose: build-substrate-and-exam-documentation
altitude: feature
paradigm: Functional Core, Imperative Shell with Ports/Adapters
scope: ProsjektMelk application architecture
status: final
created: 2026-11-29
updated: 2026-11-29
binds:
  - AD-1
  - AD-2
  - AD-3
  - AD-4
  - AD-5
  - AD-6
  - AD-7
  - AD-8
  - AD-9
sources:
  - ../../prds/prd-G33-Olsen-2026-10-18/prd.md
  - ../../ux-designs/ux-G33-Olsen-2026-11-29/DESIGN.md
  - ../../ux-designs/ux-G33-Olsen-2026-11-29/EXPERIENCE.md
  - ../../research/technical-prosjektmelk-technology-stack-selection-2026-11-29/research.md
companions:
  - .memlog.md
---

# Architecture Spine — ProsjektMelk

## Purpose and scope

This is the implementation spine for the local, fictional ProsjektMelk decision-support dashboard. It protects the required deterministic MRP, stock lifecycle, Standard Explanation, local reset and traceable UX flows while keeping supplier follow-up and optional AI in their planned increments. It is not an order-placement, authentication, multi-user, cloud-sync or live-inventory architecture.

## Paradigm and dependency direction

**Functional Core, Imperative Shell with Ports/Adapters.** Pure TypeScript domain functions own the calculation and business rules. The application shell sequences named commands and owns scenario state. Adapters perform browser or future-server effects. React renders application state and dispatches intents; it does not implement rules or access storage.

```mermaid
flowchart LR
  UI[React UI] --> APP[Application commands and queries]
  APP --> DOMAIN[Pure domain core]
  APP --> PORTS[Ports]
  ADAPTERS[Browser and future server adapters] -. implements .-> PORTS
  ADAPTERS --> EFFECTS[localStorage, clock, ID source, optional server endpoint]
  UI -. no direct dependency .-> DOMAIN
  UI -. no direct dependency .-> EFFECTS
```

The domain core contains MRP, validation, sequential allocation, stock lifecycle, supplier statistics and Standard Explanation. It accepts explicit inputs and produces facts, warnings and validation results; it has no React, browser-storage, network, clock, random-ID or provider dependency. The shell constructs immutable scenario snapshots, passes them to the core, and commits only successful command results through a port.

## Architecture decisions

### AD-1 — Static-first React platform

**Binds:** the initial application to React 19.3.1, TypeScript 7.0.2 and Vite 8.4.0, built as a local static browser application.

**Prevents:** a required server runtime, account or external infrastructure before the provider-independent core is demonstrably complete.

**Rule:** use React for presentation and interaction only; defer a server to the optional AI increment, where it must be a deliberate same-origin API deployment rather than a Vite development proxy.

### AD-2 — Versioned scenario persistence

**Binds:** v1 persistence to one versioned browser `localStorage` adapter and one application-owned namespaced key. Missing state loads the documented baseline. Corrupt or incompatible state blocks calculation and routes the user to confirmed **Reset demo data** recovery.

**Prevents:** direct storage calls from UI modules, scattered persistence formats, cross-scenario stock mutation, and unnecessary database scope.

**Rule:** persist each successful snapshot atomically through the storage port. Reset replaces only the application-owned persisted state and restores the documented baseline, active `scenario-plan-increase` and shared supplier history.

### AD-3 — Functional Core, Imperative Shell with Ports/Adapters

**Binds:** MRP, input validation, sequential allocation, receipt/completion lifecycle, supplier statistics and Standard Explanation to pure TypeScript domain functions; command sequencing to the application layer; storage, clock, IDs and provider access to adapters.

**Prevents:** UI, persistence and provider code from owning or overriding calculation rules, and nondeterministic dependencies entering calculation tests.

**Rule:** domain and application code depend only inward on types and ports. Adapters implement ports at the composition root; React may dispatch commands and render results, never calculate or mutate the snapshot directly.

### AD-4 — Named, atomic mutation commands

**Binds:** all state changes to `updateProductionPlan`, `postGoodsReceipt`, `completeProduction` and `resetDemoData`. Each validates the current scenario snapshot, produces the next snapshot with linked history where required, recalculates facts and warnings, and persists once through the storage port.

**Prevents:** direct inventory/history writes, duplicate receipt or consumption postings, stale replay and actions writing to a different scenario than the one that initiated them.

**Rule:** an invalid, cancelled, duplicate or conflicting command returns its prescribed validation/outcome without persisting a partial change. Receipt and linked global Delivery Record post together; production completion posts its consumption once and makes its row read-only.

### AD-5 — Standard Explanation first; optional AI isolated

**Binds:** Standard Explanation to deterministic domain output. `AiExplanationPort` exists but defaults to unavailable; a future implementation calls a server-side endpoint only after account and configuration requirements are met.

**Prevents:** browser-held provider keys, AI calculation or mutation authority, provider prose rendered unchecked, and stale output replacing a newer scenario/result.

**Rule:** an AI request receives only a versioned, already-calculated eligible snapshot and may return only a validated explanation plan. It cannot change state. A context-version mismatch, configuration problem or provider failure leaves Standard Explanation available and discards the AI result.

### AD-6 — Deterministic three-layer verification

**Binds:** pure domain unit tests, application-command integration tests with fake ports, and browser end-to-end tests for the three documented scenarios plus reset. Vitest 5.1.2 is the initial test runner.

**Prevents:** acceptance evidence that relies on live provider access, network, wall-clock time, random IDs or browser persistence shared accidentally between tests.

**Rule:** inject fake storage, clock, ID and AI ports in automated tests. Verify hand-calculated MRP facts and boundaries at unit level; posting, replay, scenario isolation, persistence and reset at integration level; and the required buyer flows at browser level.

### AD-7 — Keyless local operation and explicit configuration

**Binds:** v1 to local static Vite operation with no required backend, account, provider access or external infrastructure. `.env` is local and ignored; `.env.example` is tracked. The README becomes the authoritative clean-start, test and reset path.

**Prevents:** secrets in browser bundles or tracked files, a provider dependency in the assessment path, and undocumented setup assumptions.

**Rule:** absent AI configuration produces no provider call and does not hide calculation, alerts, buyer options or Standard Explanation. Hosting and the server runtime stay deferred until Increment 4 begins.

### AD-8 — Exact arithmetic and replay identity

- **Binds:** every domain quantity to decimal.js 10.6.0 and every mutating command to `{scenarioId, expectedScenarioRevision, commandId}`.
- **Prevents:** floating-point drift, duplicate postings and stale scenario writes.
- **Rule:** parse persisted quantities from canonical decimal strings; never calculate MRP with JavaScript `number`. A command proceeds only when its scenario and revision match. Exact replay returns its recorded outcome; conflicts block unchanged.

### AD-9 — Commit and receipt provenance

- **Binds:** successful whole-root storage write as the sole commit point; every receipt to immutable receipt, scenario, command and linked Delivery Record IDs.
- **Prevents:** displayed/persisted-state divergence, duplicate supplier history and reset/replay ambiguity.
- **Rule:** show new state only after storage confirms the full root write. A storage failure returns prior state. Reset replaces baseline identities; commands from a prior reset epoch cannot commit.

## Snapshot, command and data flow

The application holds a versioned persisted root containing the active scenario, each isolated scenario-owned snapshot and shared descriptive Delivery Records. Scenario-owned plans, receipts, physical balances, completion state and consumption history never move with a scenario switch. Shared Delivery Records may update supplier evidence, but never add stock to another scenario.

```mermaid
sequenceDiagram
  participant Buyer
  participant UI as React UI
  participant App as Application command
  participant Core as Pure domain core
  participant Store as Storage adapter
  Buyer->>UI: save a named action
  UI->>App: command plus active context
  App->>Core: validate and derive next snapshot
  Core-->>App: next snapshot, facts, warnings or errors
  alt valid command
    App->>Store: persist versioned root once
    Store-->>App: committed state
    App-->>UI: recalculated view state
  else blocked, cancelled, replayed or conflicting command
    App-->>UI: unchanged snapshot and prescribed outcome
  end
```

Dates are date-only values in exact `YYYY-MM-DD` form. Scenario acceptance uses the seeded Planning Date, never the computer clock. The clock port exists only where a future non-domain interaction needs a time source; it is not an input to MRP acceptance calculations.

## Stack seed

| Concern | Selected seed | Architecture use |
|---|---|---|
| UI | React 19.3.1 | Render accessible workbench state and dispatch intents. |
| Language | TypeScript 7.0.2 | Compile domain, application, adapter and UI contracts. |
| Local build/runtime | Vite 8.4.0 | Develop and build the static local application. |
| Test runner | Vitest 5.1.2 | Unit, fake-port integration and browser-oriented checks. |
| Decimal arithmetic | decimal.js 10.6.0 | Exact domain quantities, persisted as strings. |
| Node.js | 20.19+ or 22.12+ | Minimum Vite-supported local runtime. |
| Persistence | Browser `localStorage` | One versioned adapter for demo state only. |

These are verified stack seeds, not a substitute for scaffold-time compatibility checks. The research identifies a future same-origin Node API only as the optional-AI seam; it is not part of v1 local operation.

## Source tree seed

```text
src/
  domain/
    mrp/
    validation/
    inventory/
    supplier-history/
    explanations/
    types/
  application/
    commands/
    queries/
    scenario-state/
  ports/
    storage.ts
    clock.ts
    id-generator.ts
    ai-explanation.ts
  adapters/
    browser-storage/
    deterministic/
    ai-unavailable/
  ui/
    app/
    features/
    components/
  test/
    fixtures/
    fakes/
    integration/
    e2e/
```

`domain/` cannot import from any other `src/` layer. `application/` imports domain and ports. `adapters/` implements ports. `ui/` imports application-facing commands, queries and presentation types, but not adapters or domain rule implementations. Composition selects adapters at the application entry point.

## Capability map and increment order

| Increment | Capability | Architectural route |
|---|---|---|
| 1 | Scenario selection, weekly plan edit, deterministic MRP, calculation basis, urgency, Standard Explanation, local persistence and reset | `domain/mrp`, `domain/validation`, `domain/explanations`, `application/commands`, storage adapter, Plan & Alerts UI. |
| 2 | Goods receipt, linked Delivery Record, scenario-local physical stock, production completion and allocation-conflict handling | `domain/inventory`, `domain/validation`, application atomic commands, storage adapter, Stock Movements UI. |
| 3 | Delivery statistics, Supplier Risk and descriptive comparison | `domain/supplier-history`, query layer, Suppliers UI; outputs never feed MRP arithmetic. |
| 4 | Explicitly requested, constrained AI Explanation | `AiExplanationPort`, unavailable adapter first, then a separately deployed server adapter if its prerequisites are met. |

Increment 1 passes the required scenario edit → material need → shortage → Latest Safe Order Date → Standard Explanation gate before Increment 2. Subsequent increments preserve the existing deterministic core and test fixtures.

## Deferred decisions

| Deferred item | Trigger to decide | Current boundary |
|---|---|---|
| Same-origin API host and server runtime | Increment 4 starts with verified account/configuration access | No production server or provider call in v1. |
| Provider adapter and endpoint controls | AI feature is approved for implementation | Browser never holds the key; Standard Explanation remains mandatory. |
| Authentication, multi-user collaboration and synchronization | A requirement replaces the single-instance local-demo constraint | No user accounts, roles, remote database or cross-machine sync. |
| Database persistence | Local versioned storage no longer meets an approved requirement | Storage port preserves replacement seam; no database is introduced now. |
| Historical as-of balances, cross-week time-phased supply and alternative supplier selection | Scope explicitly expands beyond current-state selected-week planning | Current deterministic allocation and configured supplier remain authoritative. |
| Reversal/editing of posted stock events, batch tracking and production actuals | Required flows and audit constraints are separately specified | v1 permits confirmed full-demo reset, not per-event reversal. |

## Exam evidence to retain during implementation

Keep the README clean-start/test/reset rehearsal, scenario fixtures, deterministic test output, implementation-to-FR traceability and records of substantive AI-assisted decisions. This spine, the UX artifacts and PRD define the intended boundaries; code and tests demonstrate that those boundaries are upheld.
