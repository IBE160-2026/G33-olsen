# Epic 1 Context: Plan production and identify material needs

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Give a procurement buyer a repeatable, keyless local demo to select a scenario and week, edit outstanding production, and understand material needs, shortages, timing, calculation evidence, and buyer-controlled options. This is the standalone minimum submission and remains useful without AI or a server.

## Stories

- Story 1.1: Open a repeatable planning scenario
- Story 1.2: Calculate a transparent weekly material assessment
- Story 1.3: Change an outstanding weekly production row
- Story 1.4: Inspect material result and calculation basis
- Story 1.5: Explain the result and present buyer choices
- Story 1.6: Verify the keyless core browser flow
- Story 1.7: Document and rehearse a clean local assessment

## Requirements & Constraints

- Load three named fictional scenarios with isolated saved plans and seeded Planning Dates; supplier delivery history is shared descriptive evidence. Reset requires confirmation, restores the full baseline, and activates `scenario-plan-increase`. Cancellation changes nothing. Missing state loads the baseline; corrupt or incompatible state blocks calculation and offers reset.
- The selected ISO Monday–Sunday week filters outstanding production against current physical stock. It does not reconstruct historical stock or guarantee supply across weeks. Completed rows remain visible and read-only and do not contribute outstanding demand. Valid edits use whole quantities from 1 to 1,000,000 cups and dates inside the selected week; invalid edits preserve the prior plan and results.
- Compute gross need as production quantity times BOM quantity, net need as gross need less usable inventory clamped to zero, and recommended order quantity as positive net need. Use exact base-10 arithmetic without intermediate rounding; display up to three fractional digits without trailing zeros. Validate quantity bounds and canonical units; never substitute zero for invalid input or convert units.
- Allocate on-hand inventory to outstanding rows in production-date, product-name, stable-row-ID order. For each row, show previously allocated inventory and remaining available inventory; allocation cannot exceed stock or represent physical consumption. Weekly recommendations sum sequential shortages.
- For each positive shortage, subtract the configured fixed lead time in calendar days from production date. Compare the deadline with the seeded Planning Date to identify order-today and overdue states. The weekly deadline is available only if every shortage row has valid deadline inputs. Preserve valid partial facts and quantities when permitted; show all applicable validation messages in deterministic order without inventing deadlines or recommendations.
- Show calculation inputs and outputs, including material unit, production context, BOM, gross need, usable inventory, net need, on-hand, allocated and available quantities, and applicable supplier, lead time, recommendation and deadline. Explain fixed-lead-time assumptions without claiming confirmed delivery. Give every result an immediate deterministic English Standard Explanation and applicable choices; no order, message, approval, scheduling, or other external action is performed.
- The complete core flow uses fictional data and works locally without sign-in, provider credentials, paid services or private infrastructure. Use reproducible fixtures and independent checks for arithmetic, validation, state transitions and browser behavior.

## Technical Decisions

- Use React, TypeScript and Vite with a functional core and imperative shell: pure domain functions own calculations, validation and explanations; application commands coordinate state; adapters provide storage and other effects; the UI renders state and dispatches intents.
- Persist one versioned application-owned local-storage root containing the active scenario, isolated scenario snapshots and shared history. Successful whole-root writes are the commit point; storage failure leaves the prior state visible. Mutations carry scenario ID, expected revision and command ID to prevent stale writes and duplicate effects; reset invalidates old command contexts.
- Use exact decimal quantities represented as canonical decimal strings in persistence. Dates are date-only Gregorian values; calculation acceptance uses the seeded Planning Date rather than the wall clock.
- Verify domain rules with unit fixtures, command and persistence behavior with fake-port integration tests, and core journeys with browser tests. Tests use controlled clock, IDs and storage, with no live provider or network calls. Document supported runtime, setup, test commands, scenario walkthrough and reset; record a clean-start rehearsal.

## UX & Interaction Patterns

- Use the calm, light Operational Workbench: keep scenario, selected week, Planning Date and current-state boundary visible; make the weekly plan central, with compact production editing, a secondary prioritized action list and a material evidence pane.
- Distinguish overdue, order-today, order-soon, deadline-unavailable and calculation-blocked states with text as well as visual cues. Keep the Standard Explanation and buyer choices understandable as decision support, not completed actions.
- Provide semantic visible labels, keyboard operation, visible focus and announced dynamic updates. Meet WCAG 2.2 AA core requirements and keep content and controls usable at 1280×720, 390×844 and 200% zoom without overlap or horizontal scrolling in the primary flow. Adapt the plan and evidence pane to smaller screens.

## Cross-Story Dependencies

- Scenario state, deterministic calculation and safe plan editing underpin result inspection and explanations; the browser gate exercises them together across all three scenarios, reset and week-boundary edits. Clean-start documentation and rehearsal close the increment.
- Later stock movement, supplier follow-up and optional AI increments must preserve scenario isolation and the deterministic, keyless core. Descriptive supplier history and optional AI do not alter MRP arithmetic.
