---
title: 'Calculate a transparent weekly material assessment'
type: 'feature'
created: '2026-12-12'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '02ded47dcf9c673f23d9f1c145b6595fdae73b9e'
context:
  - '.docs/implementation-artifacts/epic-1-context.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
  - '.docs/planning-artifacts/architecture/architecture-G33-Olsen-2026-11-29/ARCHITECTURE-SPINE.md'
  - '.docs/planning-artifacts/ux-designs/ux-G33-Olsen-2026-11-29/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 1.1 exposes a trustworthy scenario context, but the buyer still has no computed material need, allocation basis, or deadline from which to make a procurement decision.

**Approach:** Add a pure, exact-decimal weekly MRP assessment for the active scenario and show an English material-assessment summary in the existing workbench. Each material's decision summary is followed by its always-visible, compact row-level calculation trace, while later stories retain edit controls, rich material detail, explanations, supplier risk, and stock operations.

## Boundaries & Constraints

**Always:** Evaluate only Outstanding production in the selected ISO Monday–Sunday week; use exact base-10 decimal strings and no intermediate rounding; allocate a material's current on-hand inventory by production date, product name, then stable row ID; and retain valid partial facts when only a downstream input is invalid. Gross Need is production quantity × BOM quantity, Net Need is `max(gross − available, 0)`, and a weekly recommendation is the sum of positive sequential shortages. Return separate per-row allocation facts and weekly material aggregates so neither stock nor deadlines can be double-counted. Always visibly render each material's compact calculation trace: Production Date, Gross Need, Allocated Quantity, Available Quantity, and Net Need. Render final quantities to at most three decimal places without trailing zeros. A valid positive shortage has its configured supplier and, with valid whole-day lead time, a date-only Latest Safe Order Date; equal Planning Date is `Order today`, earlier is `Overdue by N calendar days`.

**Never:** Mutate plans, inventory, storage, scenarios, or history; use JavaScript number arithmetic, wall-clock time, unit conversion, safety stock, MOQ/order multiples, external reservations, open orders, alternative suppliers, delivery-history risk, AI, or automatic purchasing. The trace is read-only factual evidence: it has no details/actions, prioritisation, or explanations. Do not change Story 1.1's scenario fixtures, persistence/recovery/reset behavior, or introduce the later detail pane and buyer-option UI.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|---------------|----------------------------|----------------|
| Documented scenarios | Expected plans of 1,500 / 800 / 600 cups with their fixture inventory | Respectively assess 45 kg puree due 2026-11-07; 150 cups due 2026-11-08; and 100 lids due 2026-11-07; unaffected materials have Net Need `0` and no recommendation. | Never claim confirmed delivery. |
| Sequential allocation | MRP-R2 fixture: 75 kg, rows `a`, `b`, `c` in the selected week | Allocate 60, then 15, then 0 kg; shortages are 0, 15, 45 kg; weekly recommendation is 60 kg and earliest deadline is 2026-11-07. | Allocation never exceeds on-hand stock or double-counts it. |
| Invalid/partial input | Missing, malformed, out-of-range, fractional, non-positive, incompatible, or unavailable calculation facts | Return ordered exact validation messages and block only affected facts. A missing supplier retains calculated quantity but states `Cannot prepare a purchase option: a supplier is required for <material>.` | Never substitute zero, invent a supplier/deadline, or convert units. |
| Deadline unavailable | Positive shortage with an invalid lead time or Planning Date | Keep valid quantity; invalid lead time makes its deadline unavailable, while invalid Planning Date keeps a valid deadline without urgency. If any positive-shortage row lacks deadline input, weekly deadline is unavailable. | Use the approved MRP-R3 message text; do not infer a deadline from other rows. |
| Week/status boundary | Rows outside the selected week or marked Completed | Exclude them from demand and allocation; Monday/Sunday are included. | Do not alter the persisted plan or scenario. |

</frozen-after-approval>

## Code Map

- `package.json`, `package-lock.json` -- add the architecture-selected `decimal.js` 10.6.0 runtime dependency without changing build/test scripts.
- `src/domain/types/demo.ts` -- reuse scenario, plan, material, unit, and date/string boundary types; extend only where a presentation-neutral assessment contract requires it.
- `src/domain/mrp/decimal.ts`, `src/domain/mrp/date-only.ts`, `src/domain/mrp/assess-week.ts`, `src/domain/mrp/types.ts` -- new pure domain boundary for decimal parsing/formatting, ISO-week/date arithmetic, validation, per-row allocation facts, weekly aggregation, urgency, and ordered diagnostics.
- `src/application/weekly-assessment.ts` -- new application query that maps active scenario state to domain input; this is the UI-facing calculation seam, not a persistence command.
- `src/domain/demo/baseline.ts` -- retain the approved initial fixtures unchanged; assessment tests derive expected-plan copies rather than modifying baseline values.
- `src/application/scenario-state.ts`, `src/adapters/browser-storage/local-storage.ts`, `src/ports/storage.ts` -- preserve lifecycle and storage behavior; this story reads an active scenario through a pure query only.
- `src/ui/app/App.tsx`, `src/ui/app/app.css` -- replace the placeholder assessment message with a restrained read-only material summary, always-visible compact row trace that stacks by label at narrow widths, and concise live result-update announcement; UI renders application-query facts and does not calculate them.
- `src/test/domain/weekly-material-assessment.test.ts`, `src/test/fixtures/mrp-fixtures.ts`, `src/test/ui/app.test.tsx` -- new pure-domain fixtures/tests plus focused visible-summary, visible-trace, blocked-row, narrow-layout, and concise live-update assertions; retain existing Story 1.1 tests.

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `package-lock.json` -- add pinned `decimal.js` 10.6.0 for exact domain arithmetic.
- [x] `src/domain/mrp/decimal.ts`, `src/domain/mrp/date-only.ts`, `src/domain/mrp/types.ts`, `src/domain/mrp/assess-week.ts` -- implement dependency-free-from-UI selected-week assessment with distinct row facts and material aggregates, canonical decimal validation/formatting, ISO date operations, deterministic allocation, deadlines, urgency, and ordered diagnostics.
- [x] `src/application/weekly-assessment.ts` -- map active scenario data to the pure assessment and keep the UI out of domain implementations and storage.
- [x] `src/domain/types/demo.ts` -- existing scenario types already provided the needed boundary; no persisted-root contract change was required.
- [x] `src/ui/app/App.tsx`, `src/ui/app/app.css` -- query the active scenario and render a compact accessible read-only weekly assessment whose material summary leads with quantity, state, and deadline and whose row trace visibly shows Production Date, Gross Need, Allocated Quantity, Available Quantity, and Net Need; stack the same labelled facts at narrow widths without primary-flow horizontal scrolling.
- [x] `src/test/fixtures/mrp-fixtures.ts`, `src/test/domain/weekly-material-assessment.test.ts`, `src/test/ui/app.test.tsx` -- prove documented fixtures, exact decimal output, ordering/allocation, validation/partial facts, deadline aggregation, blocked rows without fabricated values, and visible active-scenario summary/trace/live-update.

**Acceptance Criteria:**
- Given valid selected-week production, when the pure assessment runs, then it produces reproducible per-row Gross Need, Available Quantity, Allocated Quantity, and Net Need plus material-level Recommended Order Quantity, supplier, deadline, and urgency facts without storage or UI dependencies.
- Given a material has several eligible rows, when inventory is assessed, then ordered rows consume only prior available stock and the weekly recommendation equals the total positive sequential shortage.
- Given any invalid calculation input, when results are returned, then all applicable approved diagnostics have deterministic order and valid independent quantity/deadline facts remain visible exactly where the contract permits.
- Given the buyer changes scenario through Story 1.1's existing selector, when the view re-renders, then its material summary and always-visible per-row trace change to that scenario's read-only assessment without a persistence write or cross-scenario data leakage.

## Implementation Notes

- 2026-12-12: Added the pure decimal MRP assessment and an application query; retained the Story 1.1 fixture and persistence model unchanged.
- 2026-12-12: Review hardening added invalid ISO-week reporting, safe overflow handling for date subtraction, 40-digit decimal precision, and row-associated diagnostics for blocked facts.
- 2026-12-12: Human-approved walkthrough correction aligned the selectable baseline scenarios with the documented 1,500 / 800 / 600 acceptance cases; added direct ISO endpoint and fractional-decimal tests.
- Verification: `npm run test` (23 passed), `npm run build`, `npm run lint`, and `git diff --check` all passed.

## Review Triage Log

- `patch` — Invalid ISO weeks silently produced no demand; `assessWeek` now returns an explicit calculation diagnostic.
- `false` — The application query maps the current model's material unit as its BOM unit; production scenario data has no separate BOM-unit field, so it does not fabricate a reachable mismatch.
- `false` — Supplier is an assessment fact but the approved compact summary explicitly leads with quantity, state, and deadline; displaying it is not required in this story.
- `patch` — Blocked rows had no row-associated message; the trace now renders each row's diagnostics immediately after its labelled fields.
- `patch` — Extreme lead times could overflow date conversion; date formatting now returns unavailable instead of throwing.
- `patch` — Default Decimal precision could round a large aggregate; the shared decimal configuration uses 40 significant digits, exceeding the bounded input and JavaScript-array cardinality envelope.
- `patch` — Verification lacked explicit checks for several review scenarios; focused domain and UI coverage was extended during review hardening.
- `false` — Story 1.1 deliberately persists scenario selection; Story 1.2 adds no persistence write and preserves that approved lifecycle behavior.

## Design Notes

Keep this surface deliberately compact: a labelled weekly assessment below the plan. Each material leads with `Material · Recommended Order Quantity · State · Latest Safe Order Date`, followed by an always-visible compact table of `Production Date · Gross Need · Allocated Quantity · Available Quantity · Net Need`. At narrow widths, stack those same labelled facts in each row without primary-flow horizontal scrolling. A blocked row retains its labels and shows `Calculation blocked` plus diagnostics rather than fabricated zero values. Use text states such as `No purchase recommendation`, `Order today`, `Overdue by N calendar days`, `Deadline unavailable`, or `Calculation blocked`. Announce only `Weekly material assessment updated for <scenario>.` through one concise live region. The dedicated calculation-basis pane and prioritized action list belong to later stories.

## Verification

**Commands:**
- `npm run test` -- expected: all Story 1.1 and new deterministic domain/UI tests pass.
- `npm run build` -- expected: TypeScript/Vite build completes with no server or environment secret.
- `npm run lint` -- expected: all tracked source files satisfy configured lint rules.
