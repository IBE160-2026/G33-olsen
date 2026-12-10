---
stepsCompleted:
  - step-01-validate-prerequisites
  - step-02-design-epics
  - step-03-create-stories
  - step-04-final-validation
inputDocuments:
  - .docs/planning-artifacts/prds/prd-G33-Olsen-2026-10-18/prd.md
  - .docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md
  - .docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/ai-explanation-plan.md
  - .docs/planning-artifacts/ux-designs/ux-G33-Olsen-2026-11-29/DESIGN.md
  - .docs/planning-artifacts/ux-designs/ux-G33-Olsen-2026-11-29/EXPERIENCE.md
  - .docs/planning-artifacts/architecture/architecture-G33-Olsen-2026-11-29/ARCHITECTURE-SPINE.md
  - .docs/specs/spec-prosjektmelk/SPEC.md
---

# G33-Olsen — Epic Breakdown

## Overview

This document breaks the final ProsjektMelk requirements into implementable, user-value-focused epics and stories. It preserves the mandatory delivery order: a tested keyless MRP core first, stock lifecycle next, descriptive supplier follow-up third, and optional AI only last.

### Story Evidence Convention

Before a story is marked complete, its implementation record must identify the actual source locations, automated test locations or manual verification, relevant commit(s), and any correction or approved deviation. Keep this evidence with the story or in its linked session record so each requirement can be traced from this document to implementation and verification without claiming unbuilt work is complete.

## Requirements Inventory

### Functional Requirements

- **FR-1:** Load the fictional baseline and isolated named scenarios.
- **FR-2:** Change an outstanding weekly Production Plan safely.
- **FR-3:** Persist local demo changes and recover from incompatible state.
- **FR-4:** Reset Demo Data only after confirmation.
- **FR-5:** Calculate exact per-plan material demand.
- **FR-6:** Calculate weekly, chronologically allocated material demand.
- **FR-7:** Calculate Latest Safe Order Date and urgency.
- **FR-8:** Display the complete calculation basis and inventory context.
- **FR-9:** Handle incomplete calculation input with deterministic partial results.
- **FR-10:** Distinguish shortage, no-shortage, blocked, today, and overdue states.
- **FR-11:** Show an immediate deterministic Standard Explanation.
- **FR-12:** Present buyer-controlled options without taking operational action.
- **FR-13:** Record supplier deliveries with stable identities and linked receipt history.
- **FR-14:** Validate Delivery Records and exclude invalid evidence.
- **FR-15:** Summarize valid delivery history.
- **FR-16:** Explain lateness consistently.
- **FR-17:** Show Supplier Risk only when the current result qualifies.
- **FR-18:** Keep supplier history descriptive and outside MRP arithmetic.
- **FR-19:** Compare available suppliers descriptively.
- **FR-20:** Expose AI generation only for an eligible, configured result.
- **FR-21:** Restrict the model to immutable existing facts and options.
- **FR-22:** Validate server-side AI plans before rendering.
- **FR-23:** Preserve the keyless Standard Explanation fallback.
- **FR-24:** Bound optional provider use.
- **FR-25:** Record one atomic goods receipt, deviations, and linked history.
- **FR-26:** Confirm production, post physical consumption once, and retain Completed history.

### Non-Functional Requirements

- **NFR-1:** Deterministic, reproducible, AI-independent correctness with automated fixtures.
- **NFR-2:** Clean local operation with no sign-in, API key, paid account, or private infrastructure.
- **NFR-3:** Invalid input, replays, and AI failures do not block the deterministic workflow.
- **NFR-4:** Fictional data only; secrets stay server-side and outside tracked/browser output.
- **NFR-5:** English WCAG 2.2 AA core experience with semantic labels, keyboard use, focus, live status, and contrast.
- **NFR-6:** Usable at 1280×720, 390×844, and 200% zoom without overlap or primary-flow horizontal scrolling.
- **NFR-7:** Separate calculation, persistence, presentation, and provider boundaries; documented quality checks pass.
- **NFR-8:** Rules and core workflows are independently testable at suitable layers.

### Additional Requirements

- **DAR-1:** Every story traces to FR/NFR/DAR, implementation location, and verification evidence.
- **DAR-2:** Provider behavior is faked/stubbed in tests; no live or paid calls.
- **DAR-3:** UX and architecture evidence exists before implementation.
- **DAR-4:** README provides supported runtime, exact commands, keyless behavior, demo/reset walkthrough, and links to evidence.
- **DAR-5:** A clean-start rehearsal is recorded before delivery.
- **DAR-6:** Repository hygiene and substantive session logs are maintained.
- **Architecture:** React + TypeScript + Vite; pure domain core; ports/adapters; one versioned local-storage root; exact decimal arithmetic; atomic scenario/revision/command-ID commands; no browser provider key; three-layer tests.

### UX Design Requirements

- Neutral, professional, light **Operational Workbench**; desktop-first and responsive.
- The named start scenario is preselected; context always shows scenario, ISO week, Planning Date, and current-state boundary.
- A compact edit panel changes outstanding rows; a material detail pane exposes calculation basis and Standard Explanation.
- Prioritized action states make overdue, order-today, order-soon, deadline-unavailable, and calculation-blocked results understandable without color alone.
- The core Increment 1 flow stays foremost; receipt/completion, supplier comparison, and optional AI remain later surfaces.

### FR Coverage Map

FR-1: Epic 1 — Baseline scenarios, selected-week planning and scenario-local core state.

FR-2: Epic 1 — Buyer edits an outstanding weekly plan and sees safe recalculation.

FR-3: Epic 1 — Persist and recover core demo state; Epic 2 extends it for movements and completion.

FR-4: Epic 1 — Confirmed reset of the core baseline; Epic 2 validates reset after stock movement.

FR-5: Epic 1 — Exact per-plan MRP arithmetic.

FR-6: Epic 1 — Weekly chronological allocation and aggregate need.

FR-7: Epic 1 — Lead-time deadline and urgency.

FR-8: Epic 1 — Calculation basis and inventory visibility.

FR-9: Epic 1 — Deterministic validation and partial-result behavior.

FR-10: Epic 1 — Operational result states.

FR-11: Epic 1 — Standard Explanation.

FR-12: Epic 1 — Buyer-controlled options.

FR-13: Epic 2 — Linked delivery history created by receipt posting.

FR-14: Epic 2 — Delivery/receipt validation; Epic 3 consumes only valid evidence.

FR-15: Epic 3 — Supplier delivery summaries.

FR-16: Epic 3 — Consistent lateness interpretation.

FR-17: Epic 3 — Current-result Supplier Risk guard.

FR-18: Epic 3 — Descriptive-only supplier evidence.

FR-19: Epic 3 — Side-by-side supplier comparison.

FR-20: Epic 4 — Eligibility and explicit trigger for optional AI.

FR-21: Epic 4 — Immutable-facts-only AI input.

FR-22: Epic 4 — Server validation, version binding, and template rendering.

FR-23: Epic 4 — Keyless fallback remains intact.

FR-24: Epic 4 — Provider cost, timeout, and rate boundaries.

FR-25: Epic 2 — Atomic goods receipt, deviations, stock impact, and replay behavior.

FR-26: Epic 2 — Confirmed completion, single consumption posting, conflicts, and Completed history.

## Epic List

### Epic 1: Plan production and identify material needs

The procurement buyer can open a repeatable, keyless demo, select the active scenario and ISO week, edit an outstanding production row, and immediately understand exact material need, shortage state, deadline, calculation basis, Standard Explanation, and safe buyer options.

**FRs covered:** FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-11, FR-12.

**Implementation notes:** This is the mandatory standalone Increment 1 gate. Use the Functional Core/Imperative Shell architecture, exact decimal arithmetic, versioned browser persistence, deterministic fixtures, and the Operational Workbench core journey. It must be fully useful without AI or a server.

### Epic 2: Register physical stock movement

The procurement buyer can register what physically arrived, understand accepted and rejected quantities before posting, then confirm a production run exactly once while retaining an auditable, read-only Completed record and recalculating only remaining demand.

**FRs covered:** FR-13, FR-14, FR-25, FR-26; extends FR-1, FR-3, FR-4, and FR-6 for scenario-local stock movement.

**Implementation notes:** A receipt is one atomic command that changes scenario stock and creates one linked shared Delivery Record. Completion previews consumption and allocation conflict before explicit confirmation. Scenario/revision/command identity, atomic whole-root storage writes, replay behavior, persistence, and reset are essential.

### Epic 3: Follow up supplier risk descriptively

The procurement buyer can inspect valid supplier delivery history, understand lateness and current risk, and compare the two available lid suppliers without changing any material quantity, configured supplier, or fixed-lead-time deadline.

**FRs covered:** FR-15, FR-16, FR-17, FR-18, FR-19.

**Implementation notes:** Build on the Delivery Records from baseline and Epic 2, but keep supplier information visibly separate from MRP facts. No score, ranking, automatic supplier choice, or arithmetic feedback is permitted.

### Epic 4: Request an optional AI explanation

When configured server-side and eligible, the procurement buyer can explicitly request a constrained English explanation of the current result while the deterministic Standard Explanation remains visible and authoritative.

**FRs covered:** FR-20, FR-21, FR-22, FR-23, FR-24.

**Implementation notes:** This is optional Increment 4 only. The browser sees availability rather than secrets; a stale, invalid, unavailable, or failed response is discarded and reports the fixed fallback message without disrupting the core result. No provider call is made in automated tests.

## Epic 1: Plan production and identify material needs

The procurement buyer can open a repeatable, keyless demo, select the active scenario and ISO week, edit an outstanding production row, and immediately understand exact material need, shortage state, deadline, calculation basis, Standard Explanation, and safe buyer options.

### Story 1.1: Open a repeatable planning scenario

As a procurement buyer,
I want to open a preloaded scenario with its planning context and restore the demo baseline when needed,
So that I can reproduce a planning assessment without signing in or manually preparing data.

**Acceptance Criteria:**

**Given** a new or reset local installation
**When** I open the dashboard
**Then** it loads the fictional baseline with `scenario-plan-increase` active and its seeded Planning Date, selected ISO week, scenario name, and current-state boundary visibly identified
**And** the other two named scenarios can be selected, each restores its own initial plan and scenario-local state, while descriptive supplier history remains shared; version 1 has no sign-in, account, separate role, or permission flow.

**Given** valid local scenario state
**When** I reload the application or leave and return to a scenario
**Then** its saved plan and state return without sign-in, cloud services, reposted movements, or duplicated future effects
**And** missing state loads the documented baseline while corrupt or incompatible state blocks calculation and offers Reset demo data as the recovery path; version 1 is one local demo instance and does not synchronize concurrent tabs, machines, or users.

**Given** I select Reset demo data after changing local state
**When** I cancel the confirmation
**Then** every current plan, scenario-local state, and active scenario remains unchanged
**And** when I confirm, all three scenarios and baseline supplier history are restored and `scenario-plan-increase` becomes active.

**Given** this story is implemented
**When** its automated checks run with the local-storage adapter and deterministic fixtures
**Then** they verify baseline loading, scenario isolation, reload persistence, reset/cancel behavior, and corrupt-state recovery
**And** the evidence traces to FR-1, FR-3, FR-4, NFR-1, NFR-2, NFR-3, NFR-7, NFR-8, DAR-1, DAR-3, and the Architecture Spine's storage and command boundaries.

### Story 1.2: Calculate a transparent weekly material assessment

As a procurement buyer,
I want the application to calculate material need and delivery timing from the selected week's outstanding production,
So that I can trust the quantity and deadline without doing manual arithmetic.

**Acceptance Criteria:**

**Given** a selected scenario with valid outstanding production, BOM lines, stock, suppliers, and Planning Date
**When** the domain calculation runs for its selected ISO Monday–Sunday week
**Then** it calculates Gross Need, Net Need, and Recommended Order Quantity using exact base-10 arithmetic with no intermediate rounding
**And** it never creates a negative need or recommendation and renders final quantities with at most three fractional digits and no trailing zeros.

**Given** more than one outstanding production row needs the same Material
**When** the weekly assessment allocates current On-hand Inventory
**Then** it processes rows by production date, product name, and stable row ID and exposes each row's Allocated Quantity and Available Quantity before its own demand
**And** completed rows remain outside outstanding demand, no nonexistent stock is allocated, and weekly recommendation equals the sum of positive sequential shortages.

**Given** a positive Net Need with valid supplier and Fixed Lead Time data
**When** the result is calculated
**Then** Latest Safe Order Date equals production date minus the fixed calendar-day lead time
**And** a date equal to Planning Date is Order today, an earlier date is Overdue by the exact number of calendar days, and a valid deadline never claims confirmed supplier delivery.

**Given** missing or invalid quantity, BOM, inventory, supplier, lead-time, unit, or Planning Date input
**When** the calculation runs
**Then** only the affected result or deadline is blocked according to the deterministic validation contract and all applicable messages retain their specified order
**And** valid quantities and partial facts remain visible where the contract permits, while the system never substitutes zero, invents a deadline, or performs unit conversion.

**Given** the three documented acceptance scenarios and the MRP-R2 sequencing fixture
**When** automated pure-domain tests run
**Then** they reproduce the documented quantities, allocation/availability pairs, shortage states, dates, boundary cases, and deadline-unavailable case
**And** the evidence traces to FR-5, FR-6, FR-7, FR-9, NFR-1, NFR-3, NFR-7, NFR-8, DAR-1, DAR-2, and AD-3/AD-8 in the Architecture Spine.

### Story 1.3: Change an outstanding weekly production row

As a procurement buyer,
I want to edit the quantity or date of an outstanding production row in a compact panel,
So that I can immediately assess how a realistic weekly plan change affects material need.

**Acceptance Criteria:**

**Given** I am viewing an outstanding row in the active scenario and selected ISO week
**When** I open the row's edit panel
**Then** I can see and change its production quantity and date with visible, semantic field labels
**And** the panel does not expose completed rows as editable.

**Given** I submit a valid whole-cup quantity from 1 through 1,000,000 and a valid date inside the selected ISO week
**When** the update command commits successfully
**Then** only that scenario-owned outstanding row changes, its scenario revision advances, the local root state is written atomically, and the material assessment recalculates from the new plan
**And** a refresh or repeated command ID cannot duplicate or silently reapply the update.

**Given** I enter a missing, fractional, out-of-range, malformed, or out-of-week value
**When** I submit the edit
**Then** the application shows every applicable deterministic validation message in its required order and leaves the previously valid plan and derived results unchanged
**And** an out-of-week date specifically reports `Cannot update production date: date must remain within selected week <week>.`.

**Given** a row is marked Completed
**When** I try to edit its quantity or date through the interface or command boundary
**Then** the edit is rejected without changing its recorded data, stock, consumption history, or scenario revision
**And** the row stays visibly read-only for future completion work.

**Given** the three documented scenario plan edits and week-boundary fixture
**When** command/integration and browser-flow tests run with deterministic ID, clock, and storage fakes
**Then** they verify accepted edits, rejected edits, persistence after reload, stale-context protection, and recalculation after each accepted change
**And** the evidence traces to FR-1, FR-2, FR-3, FR-4, FR-6, FR-9, NFR-1, NFR-3, NFR-5, NFR-7, NFR-8, DAR-1, DAR-2, and AD-4/AD-8/AD-9 in the Architecture Spine.

### Story 1.4: Inspect material result and calculation basis

As a procurement buyer,
I want to open a material result that explains the shortage, stock context, and timing state,
So that I can verify exactly why a purchase decision may be needed.

**Acceptance Criteria:**

**Given** a selected scenario and week with calculated material results
**When** I select a material from the plan workspace or prioritized action list
**Then** a detail pane shows the material, canonical unit, product, production date and planned cups, BOM quantity, Gross Need, Usable Inventory, Net Need, and, when valid, supplier, Fixed Lead Time, Recommended Order Quantity, and Latest Safe Order Date
**And** its inventory context distinguishes On-hand Inventory, Allocated Quantity, and Available Quantity without presenting a planning allocation as a physical stock movement.

**Given** the selected result has a positive shortage, no shortage, blocked calculation, deadline today, overdue deadline, or unavailable deadline
**When** the result is rendered
**Then** the state is communicated in English text and not by color alone
**And** a positive shortage identifies the missing quantity and affected production date, while no shortage has no purchase recommendation.

**Given** the plan workspace contains actionable calculated results
**When** I scan its secondary prioritized action list
**Then** it groups or orders Overdue, Order today, Order soon, Deadline unavailable, and Calculation blocked results so upcoming material action is visible without taking focus from the weekly plan
**And** this list is decision support only and never posts an order, sends a notification, or changes the plan.

**Given** the active Planning Date and a valid Latest Safe Order Date
**When** timing is displayed
**Then** equal dates display Order today and earlier dates display Overdue by the exact number of calendar days
**And** a missing or invalid lead time retains a valid quantity recommendation but states that the deadline is unavailable.

**Given** the Operational Workbench at 1280×720, 390×844, or 200% zoom
**When** I use the dashboard and detail pane with keyboard navigation
**Then** all result content and controls remain visible without overlap or primary-flow horizontal scrolling, focus remains visible, and dynamic result updates are announced appropriately
**And** semantic labels, contrast, and logical navigation support WCAG 2.2 AA core use.

**Given** the documented MRP fixtures and result states
**When** component and browser-flow tests run
**Then** they verify calculation-basis labels and values, shortage/no-shortage/blocked/urgency states, the no-color-only rule, and responsive keyboard-complete core use
**And** the evidence traces to FR-6, FR-7, FR-8, FR-9, FR-10, NFR-1, NFR-5, NFR-6, NFR-8, DAR-1, DAR-3, and the UX DESIGN/EXPERIENCE spines.

### Story 1.5: Explain the result and present buyer choices

As a procurement buyer,
I want an immediate plain-English explanation and safe next choices for every result,
So that I can act outside the application with confidence while retaining control of the decision.

**Acceptance Criteria:**

**Given** any valid or blocked material result
**When** its detail is displayed
**Then** the application immediately renders the deterministic English Standard Explanation from validated calculation facts
**And** the explanation remains available without a network connection, provider configuration, or AI response.

**Given** a positive shortage
**When** I inspect its result
**Then** the explanation and buyer-options section identify the material, missing quantity, production date, applicable deadline state, and the fact that timing is based on Fixed Lead Time rather than confirmed supplier availability
**And** the visible choices are framed as options to order, change the plan, or verify stock rather than completed actions.

**Given** a no-shortage, deadline-unavailable, or blocked result
**When** its explanation is displayed
**Then** it states only the applicable validated facts and deterministic validation outcome
**And** it never invents a recommendation, deadline, supplier, option, or risk statement.

**Given** I use the buyer options or read the explanation
**When** I leave the result view or recalculate a plan
**Then** the application has not placed an order, approved, contacted, expedited, scheduled, or changed anything outside the explicit plan-edit command
**And** wording never implies that any such action occurred.

**Given** the accepted scenario and invalid-input fixtures
**When** deterministic unit and browser-flow tests run
**Then** they assert the Standard Explanation and options against the same result facts, including valid, blocked, no-shortage, order-today, overdue, and deadline-unavailable cases
**And** the evidence traces to FR-7, FR-9, FR-10, FR-11, FR-12, NFR-1, NFR-2, NFR-3, NFR-5, NFR-8, DAR-1, DAR-2, and the AI Explanation contract's deterministic fallback rules.

### Story 1.6: Verify the keyless core browser flow

As an assessor,
I want to verify the complete core scenario flow in a browser without provider access,
So that I can assess the mandatory buyer journey from observable, repeatable behavior rather than manual arithmetic.

**Acceptance Criteria:**

**Given** each of the three named baseline scenarios
**When** I select it, perform its documented initial-plan edit, and inspect the resulting material detail
**Then** the browser flow shows the documented material need, shortage or no-shortage state, Latest Safe Order Date or valid unavailable state, calculation basis, Standard Explanation, and buyer options
**And** any absent optional-AI configuration neither causes a provider call nor reduces the deterministic result.

**Given** the documented browser E2E runner and command are selected before the test suite is written
**When** the Increment 1 test suite runs against clean state and after confirmed reset
**Then** pure-domain tests cover formulas, sequencing, validations, explanations, and boundaries; integration tests cover commands and persistence; browser tests cover the three core scenarios, reset, and the week-boundary edit
**And** no test reads the wall clock, generates uncontrolled IDs, or makes a live provider/network call.

**Given** a core result is recalculated, reset, or opened through keyboard-only navigation
**When** browser E2E checks exercise the flow at the required viewport and zoom boundaries
**Then** the expected result is current, visible, and announced without overlap or primary-flow horizontal scrolling
**And** the evidence traces to FR-1 through FR-12, NFR-1, NFR-2, NFR-3, NFR-5, NFR-6, NFR-7, NFR-8, DAR-1, DAR-2, DAR-3, and the Architecture Spine's test boundaries.

### Story 1.7: Document and rehearse a clean local assessment

As an assessor,
I want clear local setup instructions and recorded clean-start evidence for the core flow,
So that I can reproduce the submitted version without private credentials or undocumented setup.

**Acceptance Criteria:**

**Given** a clean supported local environment
**When** I follow the README's exact copyable commands
**Then** I can install dependencies, start the React/TypeScript/Vite application, run the documented browser E2E runner, unit/integration tests, lint, and format checks without signing in, entering an API key, or using paid/private infrastructure
**And** the README identifies supported runtime versions, product/user purpose, project structure, Demo Data, reset, keyless behavior, planning evidence, and the core-scenario walkthrough.

**Given** implementation has reached the Increment 1 quality gate
**When** a clean checkout rehearsal is completed using only the README
**Then** its install, start, reload, scenario switch, reset, three-scenario flow, test, and any correction results are recorded in repository process evidence
**And** the result is not treated as complete until the documented commands pass from clean state.

**Given** project files and process evidence are reviewed before delivery
**When** repository hygiene is checked
**Then** stories, implementation locations, test results, session evidence, corrections, and unresolved items remain traceable
**And** tracked content excludes secrets, real environment files, dependencies, builds, caches, runtime state, and unrelated artifacts; unavailable optional-model access is recorded as deferred work and never blocks the completed keyless Increment 1–3 delivery.

**Given** Stories 1.1 through 1.7 are accepted and verified
**When** Epic 1 is accepted
**Then** the keyless Increment 1 flow is stable enough to begin physical stock movement in Epic 2
**And** the evidence traces to FR-1 through FR-12, NFR-1 through NFR-8, DAR-1 through DAR-6, and the Architecture Spine's runtime, persistence, testing, and configuration decisions.

## Epic 2: Register physical stock movement

The procurement buyer can register what physically arrived, understand accepted and rejected quantities before posting, then confirm a production run exactly once while retaining an auditable, read-only Completed record and recalculating only remaining demand.

### Story 2.1: Validate and preview a goods receipt

As a procurement buyer,
I want to enter and review an actual goods receipt before it changes stock,
So that I can catch incorrect quantities, dates, or delivery evidence before posting an irreversible demo movement.

**Acceptance Criteria:**

**Given** I open the goods-receipt form in the active scenario
**When** I enter a receipt ID, Material, supplier, canonical unit, Actual Receipt Date, total quantity, rejected/deviation quantity, and either an Order Sent Date or the explicit Unknown choice, with an optional Confirmed Delivery Date
**Then** every field has a visible semantic label and the form identifies the active scenario and seeded Planning Date
**And** the delivery labels are exactly Order Sent Date, Confirmed Delivery Date, and Actual Receipt Date.

**Given** I enter valid receipt data on or before the active Planning Date
**When** I request the preview
**Then** it displays accepted quantity as total minus rejected/deviation quantity, the resulting stock impact, and the linked delivery-record status before any command is committed
**And** an explicitly unknown Order Sent Date produces the visible status Incomplete delivery record rather than inventing a date.

**Given** I enter total and rejected/deviation quantities
**When** the form validates receipt quantities
**Then** both values must use the material's canonical unit and supported exact-decimal range, rejected/deviation quantity must be greater than or equal to zero and no greater than total quantity, and accepted quantity must equal total minus rejected/deviation quantity without rounding
**And** zero rejected quantity, rejected quantity equal to total, and a rejected quantity one unit above total are covered as boundary cases.

**Given** a receipt has missing, malformed, out-of-range, or inconsistent quantity/date values, an invalid canonical unit, a date sequence violation, or an Actual Receipt Date after Planning Date
**When** I request the preview
**Then** the form shows the deterministic validation outcome and does not offer a misleading stock impact
**And** no stock, delivery history, scenario revision, or completed production state changes.

**Given** I cancel the form or move away from the preview
**When** I return to the plan workspace
**Then** no receipt has been posted and all persisted state remains unchanged
**And** expected or promised future goods are never represented as current physical stock.

**Given** receipt-validation fixtures including unknown order date, future promised date, date boundaries, and rejected quantity limits
**When** unit and browser-form tests run
**Then** they verify the shown accepted quantity, previewed stock impact, exact validation behavior, cancel behavior, and accessible dynamic status
**And** the evidence traces to FR-13, FR-14, FR-25, NFR-1, NFR-3, NFR-5, NFR-8, DAR-1, DAR-2, and the UX receipt-flow requirements.

### Story 2.2: Post one linked goods receipt exactly once

As a procurement buyer,
I want to confirm a valid receipt preview and have its accepted quantity posted once,
So that current physical stock and descriptive delivery history remain consistent and auditable.

**Acceptance Criteria:**

**Given** a valid goods-receipt preview for the active scenario and current scenario revision
**When** I confirm posting with one command ID
**Then** the application atomically adds only the accepted quantity to that scenario's On-hand Inventory and creates one linked Delivery Record with immutable receipt, scenario, and command provenance
**And** the post succeeds only after the complete versioned root state is written, after which the UI reflects the saved state and MRP recalculates from the new physical stock.

**Given** the same receipt ID, scenario context, command ID, and byte-equivalent normalized data are submitted again
**When** the command is retried or replayed after refresh
**Then** the recorded outcome is returned without a second stock movement or duplicated Delivery Record
**And** reuse of an existing receipt or delivery ID with conflicting content is rejected without changing state and uses the required conflict message where applicable.

**Given** the scenario changes, the baseline is reset, or the expected scenario revision is stale before confirmation
**When** the earlier receipt command attempts to commit
**Then** it is rejected without posting into another scenario or restored baseline
**And** the user can return to a current receipt form without any partial stock or history change.

**Given** a storage write fails during a valid post
**When** the command reaches its commit boundary
**Then** the persisted state remains unchanged and the UI does not claim that the receipt posted
**And** retry behavior cannot convert a failed write into duplicated movement.

**Given** accepted-receipt, replay, identity-conflict, stale-context, storage-failure, scenario-switch, and reset fixtures
**When** integration tests use deterministic storage, ID, and clock adapters
**Then** they verify the atomic linked stock/history result and the post-recalculation outcome, including the documented 480-cup accepted-receipt example
**And** the evidence traces to FR-1, FR-3, FR-4, FR-6, FR-13, FR-14, FR-25, NFR-1, NFR-3, NFR-7, NFR-8, DAR-1, DAR-2, and AD-2/AD-4/AD-8/AD-9 in the Architecture Spine.

### Story 2.3: Preview production completion and allocation impact

As a procurement buyer,
I want to review the physical material consumption and planning consequences before marking a run completed,
So that I can avoid an unintended stock deduction or knowingly decide how to handle an allocation conflict.

**Acceptance Criteria:**

**Given** an outstanding production row in the active scenario and selected week
**When** I choose to complete that row
**Then** the application calculates and displays its immutable BOM consumption preview by Material and canonical unit, based on the row's current recorded quantity and BOM
**And** it identifies the scenario and result version that the preview represents without posting any consumption.

**Given** current physical stock can cover every material in the preview
**When** I inspect the completion preview
**Then** it shows the resulting physical-stock impact and an explicit confirmation control
**And** canceling returns to the plan unchanged.

**Given** current physical stock cannot cover one or more Materials in the preview
**When** I inspect the completion preview
**Then** the full operation is blocked and every relevant insufficient-stock message is shown deterministically
**And** no partial consumption, completion state, or allocation change occurs.

**Given** physical stock can cover the completed row but its consumption would leave an earlier outstanding allocation under-covered
**When** I inspect the preview
**Then** the application names each affected Material, conflicting allocation, affected outstanding production, and resulting shortage
**And** it gives an explicit cancel or proceed choice without silently changing ordering, other production rows, or stock.

**Given** the documented 1,000-cup physical-stock / 800-cup earlier-allocation / 500-cup completion fixture and insufficient-stock fixtures
**When** pure-domain, component, and browser tests run
**Then** they verify exact consumption preview, conflict warning, blocked path, cancel path, and accessibility of the confirmation decision
**And** the evidence traces to FR-6, FR-8, FR-9, FR-25, FR-26, NFR-1, NFR-3, NFR-5, NFR-8, DAR-1, DAR-2, and the UX completion-flow requirements.

### Story 2.4: Confirm production and retain Completed history

As a procurement buyer,
I want to confirm a reviewed completion once and retain its read-only history,
So that physical stock, remaining demand, and the completed production record stay accurate after the event.

**Acceptance Criteria:**

**Given** a current valid completion preview and, where required, my explicit decision to proceed through an allocation conflict
**When** I confirm with the active scenario ID, expected scenario revision, and one command ID
**Then** the application atomically deducts each previewed BOM consumption exactly once, marks that production row Completed, and records immutable consumption history linked to the scenario and command
**And** only after the full root state write succeeds does the UI show the completed result and recalculate remaining outstanding production from the new physical stock.

**Given** the same successful completion command is retried, refreshed, or replayed
**When** the command boundary receives it again
**Then** it returns the recorded outcome without deducting stock again or duplicating history
**And** a stale revision, scenario switch, reset epoch change, or conflicting command is rejected without modifying the active scenario.

**Given** I inspect the selected week's plan after successful completion
**When** I view the completed production row
**Then** it remains visible with English status Completed, its quantity and date are read-only, and its recorded material consumption is accessible
**And** the row contributes no future Gross Need, Net Need, allocation, recommendation, or deadline and is never represented as a current shortage.

**Given** I try to edit, reopen, undo, or directly reverse a completed production row in version 1
**When** I invoke an interface control or command boundary
**Then** the change is rejected without affecting stock or history
**And** confirmed full-demo reset remains the only available recovery for fictional demo data.

**Given** the documented completion, replay, reset, scenario-switch, and completed-row fixtures
**When** integration and browser E2E tests run after receipt posting and from baseline
**Then** they verify one-time deduction, the 980-cup current-stock example, conflict cancel/proceed behavior, read-only Completed history, remaining-plan recalculation, reset restoration, and unchanged baseline scenarios after reset
**And** the evidence traces to FR-1, FR-2, FR-3, FR-4, FR-6, FR-8, FR-13, FR-14, FR-25, FR-26, NFR-1, NFR-3, NFR-5, NFR-7, NFR-8, DAR-1, DAR-2, and AD-4/AD-8/AD-9 in the Architecture Spine.

## Epic 3: Follow up supplier risk descriptively

The procurement buyer can inspect valid supplier delivery history, understand lateness and current risk, and compare the two available lid suppliers without changing any material quantity, configured supplier, or fixed-lead-time deadline.

### Story 3.1: Inspect valid supplier delivery history

As a procurement buyer,
I want to see a consistent summary of valid delivery history for a supplier and material,
So that I can understand the factual delivery evidence without confusing it with current stock or MRP rules.

**Acceptance Criteria:**

**Given** seeded or receipt-linked Delivery Records for a supplier–Material combination
**When** I open its supplier-history view
**Then** it shows valid-delivery count, average actual lead time rounded half-up to one decimal, late-delivery count, and greatest recorded delay
**And** it labels incomplete or invalid records as excluded evidence rather than treating them as valid delivery performance.

**Given** a complete valid Delivery Record with a Confirmed Delivery Date
**When** its lateness is determined
**Then** it is late only when Actual Receipt Date is after Confirmed Delivery Date
**And** when no Confirmed Delivery Date exists, lateness is assessed only against a valid Fixed Lead Time.

**Given** a Delivery Record lacks Order Sent Date or Actual Receipt Date, has dates in an invalid order, or otherwise fails the delivery contract
**When** the summary is calculated
**Then** it is excluded from summary statistics and risk calculations while retained as the applicable incomplete or invalid record
**And** no missing date is inferred or silently repaired.

**Given** no valid records exist, or a valid record lacks a promised date and valid Fixed Lead Time for lateness calculation
**When** I open the summary
**Then** it displays No valid delivery history or the applicable deterministic unavailable message while preserving still-valid count and average facts where the contract permits
**And** it never changes current scenario stock, MRP quantities, configured supplier, or deadline.

**Given** the DairyPack AS and PackForm AS fixture history and invalid/incomplete-record fixtures
**When** pure-domain and component tests run
**Then** they verify the documented 6.0/3-day DairyPack and 4.5/1-day PackForm summaries, the rounding rule, late classification, and exclusion behavior
**And** the evidence traces to FR-14, FR-15, FR-16, FR-18, NFR-1, NFR-5, NFR-8, DAR-1, DAR-2, and the supplier-history UX requirements.

### Story 3.2: Surface qualified supplier risk without changing MRP

As a procurement buyer,
I want to see a supplier-risk warning only when current shortage and documented lateness make it relevant,
So that historical evidence informs my judgment without changing the deterministic purchase calculation.

**Acceptance Criteria:**

**Given** the current Material result has a positive Net Need, a valid Latest Safe Order Date, and the configured supplier–Material combination has at least one valid late Delivery Record with positive delay
**When** I inspect the material result and supplier evidence
**Then** the application shows Supplier Risk as a descriptive warning tied to those exact current and historical facts
**And** the Standard Explanation can explain the risk without representing it as a predicted delivery outcome or automatic action.

**Given** the result has no positive current Net Need, no valid current deadline, no valid late Delivery Record, or a different supplier–Material history
**When** I inspect the material result
**Then** Supplier Risk is suppressed
**And** when history and need qualify but the deadline is unavailable, the delivery summary remains visible and the Standard Explanation appends the specified deadline-required unavailable message.

**Given** a Supplier Risk state is rendered
**When** I compare it with the material calculation basis
**Then** the UI keeps descriptive delivery evidence visually distinct from MRP facts
**And** Fixed Lead Time, Recommended Order Quantity, Latest Safe Order Date, configured supplier, allocation, and stock remain exactly unchanged by delivery history or risk.

**Given** the delayed-delivery scenario and qualification-guard fixtures
**When** domain, component, and browser-flow tests run
**Then** they verify that DairyPack's three-day historical delay can be shown only in the qualifying state while the 100-lid recommendation and 2026-11-07 deadline remain unchanged
**And** the evidence traces to FR-7, FR-11, FR-15, FR-16, FR-17, FR-18, NFR-1, NFR-3, NFR-5, NFR-8, DAR-1, DAR-2, and the Standard Explanation contract.

### Story 3.3: Compare available suppliers descriptively

As a procurement buyer,
I want to compare the documented Yogurt-lid suppliers side by side,
So that I can discuss available evidence without the application selecting a supplier for me.

**Acceptance Criteria:**

**Given** I open the Yogurt-lid supplier-comparison view
**When** baseline or valid receipt-linked history is available
**Then** DairyPack AS and PackForm AS are displayed side by side with their applicable fixed lead-time context and validated delivery-history facts
**And** the view makes the configured scenario supplier distinct from the alternative supplier without changing it.

**Given** the baseline supplier fixtures
**When** I inspect the comparison
**Then** DairyPack AS shows its configured 3-day Fixed Lead Time and one delayed 6-day actual lead-time record with 3 days greatest delay
**And** PackForm AS shows its 4-day Fixed Lead Time, one on-time 4-day delivery, and one 5-day delivery received 1 day late.

**Given** comparison data is incomplete or no valid history is available for one supplier
**When** I inspect the comparison
**Then** the view communicates the applicable missing or incomplete evidence without concealing available valid facts
**And** it remains usable by keyboard, communicates state without color alone, and adapts without hidden content or overlap at the required viewport and zoom sizes.

**Given** I view supplier comparison before or after changing plan, stock, or scenario state
**When** MRP recalculates or I return to the planning workspace
**Then** no comparison fact creates a score, rank, automatic selection, derived recommendation, or change to stock, supplier relationship, Recommended Order Quantity, or Latest Safe Order Date
**And** only a valid linked receipt may affect physical stock through its separate Epic 2 command.

**Given** the baseline, incomplete-history, and responsive-accessibility comparison fixtures
**When** component and browser E2E tests run
**Then** they verify the two documented summaries, descriptive-only behavior, empty/incomplete states, and no mutation of MRP facts
**And** the evidence traces to FR-15, FR-18, FR-19, NFR-1, NFR-5, NFR-6, NFR-8, DAR-1, DAR-2, DAR-3, and the UX supplier-comparison requirements.

## Epic 4: Request an optional AI explanation

When configured server-side and eligible, the procurement buyer can explicitly request a constrained English explanation of the current result while the deterministic Standard Explanation remains visible and authoritative.

### Story 4.1: Offer an AI explanation only for an eligible result

As a procurement buyer,
I want to see and deliberately request an AI explanation only when it is available for the exact result I am viewing,
So that optional AI remains an enhancement rather than an opaque or automatic decision-maker.

**Acceptance Criteria:**

**Given** server-side configuration, required anonymous demo-session controls, and the current result all satisfy the AI contract
**When** I open an eligible material result
**Then** the interface shows Generate AI explanation as an optional explicit control
**And** the browser learns only a boolean availability/eligibility state, never a credential, provider configuration detail, or secret.

**Given** configuration is absent or invalid, session controls are unavailable, or the result is blocked, incomplete, Completed, stale, or otherwise ineligible
**When** I view the result
**Then** Generate AI explanation is absent or disabled according to the contract
**And** the Standard Explanation and all deterministic result data remain fully available.

**Given** I select Generate AI explanation for an eligible current result
**When** generation begins
**Then** the Standard Explanation stays visible and usable while a separate loading state identifies that an AI explanation was requested
**And** the application never generates automatically or starts a request from opening, recalculating, switching scenario, posting stock, or completing production.

**Given** AI eligibility and request UI tests use faked server availability and provider boundaries
**When** unit, component, and browser tests run
**Then** they verify explicit invocation, availability hiding, ineligible-result suppression, secret-free browser state, and uninterrupted standard explanation
**And** the evidence traces to FR-20, FR-23, NFR-2, NFR-3, NFR-4, NFR-5, NFR-8, DAR-1, DAR-2, and AD-5/AD-7 in the Architecture Spine.

### Story 4.2: Validate and render a constrained AI explanation server-side

As a procurement buyer,
I want any AI explanation to be derived only from the current verified result and rendered in a controlled format,
So that it cannot calculate, invent, or alter operational facts.

**Acceptance Criteria:**

**Given** I explicitly request an eligible AI explanation
**When** the server constructs the provider request
**Then** it sends only immutable, version-bound fictional calculation facts and permitted buyer options already produced by the application
**And** it never delegates calculation, data correction, supplier ranking, recommendation creation, mutation, or operational action to the provider.

**Given** a provider response arrives
**When** the server evaluates it
**Then** it accepts only `contractVersion: 1` and the closed structured explanation plan defined by the AI contract
**And** it verifies evidence bindings and the current result version before rendering it through server-owned English templates.

**Given** the provider response includes prose, HTML, unsupported fields, incomplete facts, a mismatched version, or invalid evidence binding
**When** validation runs
**Then** the response is discarded rather than repaired or passed to the browser
**And** provider-supplied prose or HTML never appears in the interface.

**Given** a successful validated explanation plan
**When** the server returns its rendered result to the current client context
**Then** the UI displays it separately under AI explanation while preserving the Standard Explanation and calculation basis
**And** the rendered explanation presents buyer options only as choices and never claims an order, approval, contact, expedition, or plan change occurred.

**Given** contract-validation fixtures and a fake provider port
**When** server/unit and integration tests run
**Then** they verify allowed input, strict schema/version/evidence rejection, template-only rendering, and separation from the deterministic domain calculation
**And** the evidence traces to FR-21, FR-22, FR-23, NFR-1, NFR-3, NFR-4, NFR-7, NFR-8, DAR-1, DAR-2, and AD-3/AD-5/AD-7 in the Architecture Spine.

### Story 4.3: Preserve deterministic behavior through AI failure or staleness

As a procurement buyer,
I want optional AI failure, delay, or obsolete context to leave the planning result safe and usable,
So that I never mistake an outdated or unavailable explanation for a current operational fact.

**Acceptance Criteria:**

**Given** an AI request is pending or an AI explanation has been returned for a result
**When** the plan changes, stock is posted, production completes, the scenario changes, the week/result context changes, or Demo Data is reset either while generation is pending or before a returned response is rendered
**Then** the response is discarded or cleared if its version/context fingerprint does not match the active result
**And** a stale AI explanation never attaches to the active screen or replaces the Standard Explanation.

**Given** generation is unavailable, blocked, cancelled, timed out, rate-limited, fails at the network/provider boundary, or produces invalid output
**When** the client receives the outcome
**Then** the alert and Standard Explanation remain visible and the UI states exactly `AI explanation unavailable; showing the standard explanation.`
**And** it does not expose the technical cause, credentials, configuration, provider details, or internal error content.

**Given** optional AI is configured
**When** the server receives requests
**Then** it enforces the approved model/reasoning configuration, request-size, timeout, rate, and cost boundaries from the AI contract before provider invocation
**And** it denies excess or unsupported use without changing any plan, inventory, supplier data, or deterministic result.

**Given** application code, automated tests, or a clean keyless installation
**When** provider configuration is missing
**Then** no provider call is attempted and every deterministic core flow remains functional
**And** tests use only deterministic fake ports/stubs and never a live or paid OpenAI call.

**Given** staleness, failure, cancellation, rate-limit, timeout, missing-configuration, and usage-boundary fixtures
**When** integration and browser E2E tests run around edits, receipts, completions, scenario switches, and reset
**Then** they verify stale-result discard, the exact fallback message, continued Standard Explanation availability, and zero mutation of domain state
**And** the evidence traces to FR-20, FR-22, FR-23, FR-24, NFR-1, NFR-2, NFR-3, NFR-4, NFR-8, DAR-1, DAR-2, and AD-5/AD-6/AD-7 in the Architecture Spine.
