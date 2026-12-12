# Epic 1 Context: Plan production and identify material needs

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Deliver the mandatory, fully keyless planning core: a procurement buyer can load and reset deterministic fictional scenarios, select the relevant ISO week, safely change an outstanding production row, and understand the resulting material need, timing, calculation basis, explanation, and non-automated buyer options. It establishes the tested foundation that later stock, supplier, and optional-AI work must preserve.

## Stories

- Story 1.1: Open a repeatable planning scenario
- Story 1.2: Calculate a transparent weekly material assessment
- Story 1.3: Change an outstanding weekly production row
- Story 1.4: Inspect material result and calculation basis
- Story 1.5: Explain the result and present buyer choices
- Story 1.6: Verify the keyless core browser flow
- Story 1.7: Document and rehearse a clean local assessment

## Requirements & Constraints

- The local demo is fictional, single-instance, and requires no sign-in, API key, paid account, server, or provider access. It opens with `scenario-plan-increase` active; users may select each of three isolated named scenarios. Persisted scenario state returns on reload; missing state loads the baseline, while corrupt or incompatible state blocks calculation and offers confirmed Reset demo data recovery.
- Reset must name its destructive effect. Cancel changes nothing; confirm restores all baseline scenarios and shared supplier history, then activates `scenario-plan-increase`. There is no multi-user, machine, or tab synchronization.
- Calculate only outstanding production in the selected ISO Monday–Sunday week. Use a one-level BOM, current physical inventory, configured supplier and fixed lead time. Do not include safety stock, order multiples/minimums, external reservations, open orders, unit conversion, historical reconstruction, or alternative supplier selection.
- Use exact base-10 quantities with no intermediate rounding. Gross need is production quantity × BOM quantity; needs and recommendations cannot be negative. Allocate inventory chronologically by production date, product name, then stable row ID; expose On-hand Inventory, Allocated Quantity, and Available Quantity. The weekly recommendation is the sum of positive sequential shortages. Render final quantities to at most three fractional digits without trailing zeros.
- A positive need with valid fixed lead time gets Latest Safe Order Date = production date minus calendar-day lead time. Equal to Planning Date is Order today; earlier is Overdue by the exact calendar-day count. Fixed lead time is a planning assessment, never a promise of supplier delivery. Invalid or missing inputs block only affected outputs; preserve permitted valid partial facts, preserve required message order, and never substitute zero, invent dates/facts, or perform conversion.
- Only outstanding rows may be edited. Accept whole cups 1–1,000,000 and dates within the selected ISO week; invalid submissions leave the prior valid plan and derived result unchanged. Completed rows remain read-only.
- Always provide a deterministic English Standard Explanation for valid and blocked results. It and buyer options must be based only on validated facts; options are suggestions to order, change plan, or verify stock and must never post an order, contact a supplier, approve, schedule, notify, or otherwise take operational action.
- Automated evidence must cover deterministic domain calculations and fixtures, command/persistence behavior, and the browser flow for all three scenarios, reset, and week-boundary edits. Tests use controlled clocks, IDs, storage and provider fakes; no live network/provider calls. README commands and recorded clean-start rehearsal must cover install, run, reset, core flow, tests, lint, and formatting.

## Technical Decisions

- Build a local static React + TypeScript + Vite application. Keep the Functional Core/Imperative Shell boundary: pure TypeScript domain functions own MRP, validation, allocation, and Standard Explanation; application commands sequence immutable scenario snapshots; ports/adapters own storage, IDs, clock, and future provider effects; React renders state and dispatches intents only.
- Persist one versioned, application-namespaced browser `localStorage` root. It contains active context, isolated scenario-owned snapshots, and shared descriptive delivery history. Persist successful snapshots atomically; show new state only after the whole-root write succeeds. Parse and persist quantities as canonical decimal strings, never JavaScript `number` arithmetic.
- Mutations use named commands and `{scenarioId, expectedScenarioRevision, commandId}`. For plan updates, require matching active scenario and revision, advance only that scenario revision on successful commit, make exact replay return its recorded outcome, and reject conflicts/stale context without changing state.
- Use seeded date-only `YYYY-MM-DD` Planning Dates, not the computer clock, for acceptance calculations. Maintain inward dependency direction: domain imports no other source layer; UI does not import adapters or domain rule implementations.
- Follow three test layers: pure-domain unit tests for formulas, sequencing, validation and explanations; fake-port integration tests for commands, isolation, persistence and reset; browser E2E tests for observable buyer flows and accessibility.

## UX & Interaction Patterns

- Use the neutral, desktop-first Operational Workbench: a persistent context bar shows named Demo Scenario, selected ISO week, and seeded Planning Date; desktop keeps navigation, weekly plan, and calculation evidence distinct. At smaller widths, navigation and the detail pane become labelled sheets; retain a usable core flow at 390×844 and 200% zoom without primary-flow horizontal scrolling.
- The weekly plan is the primary surface. Outstanding rows open a compact labelled edit panel; Cancel changes nothing. Selecting a material or action-list item opens detail without hiding the plan on desktop. Show Product, production context, BOM, Gross Need, On-hand/Allocated/Available inventory, Net Need, unit, and applicable supplier, Fixed Lead Time, recommendation, and deadline.
- Present text plus icon and color for No shortage, Overdue, Order today, Order soon, Deadline unavailable, and Calculation blocked. Prioritize action-list items in that urgency order; it is decision support only. No shortage has no purchase recommendation.
- Use plain, evidence-led English and the exact domain labels. Standard Explanation is immediate in the detail pane; buyer options are secondary text-led choices. Keep keyboard-visible focus, semantic labels, logical order, live announcements for dynamic results, and associated in-place validation errors. Dialogs/sheets are labelled, trap and restore focus, offer keyboard Cancel, and do not stack.

## Cross-Story Dependencies

- Story 1.1's scenario baseline, persistence, recovery, reset, and active context underpin every other Epic 1 story.
- Story 1.2's pure calculation and validation facts feed plan updates, result detail, Standard Explanation, and all fixture-based verification.
- Story 1.3 commits the sole Epic 1 plan mutation and triggers recalculation; Stories 1.4 and 1.5 render its updated facts without gaining mutation authority.
- Story 1.6 verifies the combined core journey, and Story 1.7 supplies the reproducible documentation and clean-start evidence needed before Epic 2 may begin.
