# Epic 1 Context: Plan production and identify material needs

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Deliver the mandatory, keyless planning core for a fictional dairy procurement buyer. The buyer must be able to start from repeatable demo data, select a scenario and ISO week, change an outstanding production plan, and understand material shortage, deadline, calculation basis, Standard Explanation, and safe next choices without manual arithmetic, sign-in, server access, or automatic purchasing. This epic is the Increment 1 quality gate; later stock, supplier, and AI increments must not weaken or delay it.

## Stories

- Story 1.1: Open a repeatable planning scenario
- Story 1.2: Calculate a transparent weekly material assessment
- Story 1.3: Change an outstanding weekly production row
- Story 1.4: Inspect material result and calculation basis
- Story 1.5: Explain the result and present buyer choices
- Story 1.6: Verify the keyless core browser flow
- Story 1.7: Document and rehearse a clean local assessment

## Requirements & Constraints

- Ship three isolated named scenarios with seeded Planning Dates and documented baseline plans: `scenario-plan-increase`, `scenario-packaging-shortage`, and `scenario-delayed-delivery`. Open/reset starts with `scenario-plan-increase`; scenario-local plan and future stock state must not leak between scenarios. Supplier-delivery history is shared descriptive evidence only.
- The buyer selects a Monday–Sunday ISO week and may edit only an outstanding production row's whole-cup quantity and in-week date. Completed rows are read-only and do not contribute demand. Reject invalid input without turning it into zero or replacing a prior valid value.
- Compute one-level-BOM demand deterministically: exact base-10 quantities, no intermediate rounding, sequential allocation by production date, product name, then stable row ID. Expose Gross Need, Net Need, Recommended Order Quantity, On-hand Inventory, Allocated Quantity, Available Quantity, and latest safe order date where valid.
- A positive need with valid supplier/lead time has a calendar-date deadline. State Order today, overdue days, deadline unavailable, blocked calculation, shortage, and no shortage clearly; never claim supplier delivery is guaranteed.
- Every valid or blocked result has an immediate deterministic English Standard Explanation. Buyer options are choices only: the application must never order, contact, approve, expedite, schedule, or change a plan automatically.
- Persist demo state locally without accounts, cloud, or provider access. Missing state loads baseline; corrupt/incompatible state blocks calculation and offers confirmed reset. Cancelled reset changes nothing; confirmed reset restores all baseline scenarios and shared delivery history. Version 1 is a single local demo instance, not tab/machine/user synchronization.
- The Increment 1 acceptance gate is the documented scenario edit → material need → shortage/no-shortage → Latest Safe Order Date → Standard Explanation flow. Tests must cover fixtures, week boundaries, validation, sequential allocation, persistence, scenario switching, reset, and keyless fallback.

## Technical Decisions

- Build a static React 19 + TypeScript + Vite 8 application. Use Node 20.19+ or 22.12+ for the supported Vite runtime. There is no required server before optional AI work.
- Apply Functional Core, Imperative Shell with Ports/Adapters. Pure TypeScript domain functions own MRP, validation, allocation, and Standard Explanation. React renders state and dispatches intents; it never calculates or writes storage directly.
- Use exact decimal arithmetic for MRP quantities. Do not use JavaScript numbers for canonical MRP values; keep canonical quantities as strings at command/storage boundaries.
- Persist the complete versioned root state through one namespaced browser `localStorage` adapter. A successful whole-root write is the only commit point; failed writes leave persisted and displayed state unchanged.
- State changes are named commands. `updateProductionPlan` must carry scenario ID, expected scenario revision, and command ID; stale/conflicting commands are rejected and exact replays return recorded outcomes.
- Inject storage, clock, ID, and AI ports. Use pure domain unit tests, application-command integration tests with fakes, and browser tests for the documented buyer flows. No test relies on wall clock, uncontrolled IDs, persistence shared accidentally between tests, network, or paid provider access.

## UX & Interaction Patterns

- Use the neutral, professional, light Operational Workbench. Keep active scenario, selected ISO week, seeded Planning Date, and current-state boundary visible. Start with the named initial scenario selected.
- The primary desktop workspace is the weekly plan; a compact edit panel changes a selected outstanding row. Material detail presents the calculation basis and Standard Explanation in a right evidence pane on desktop and a sheet at smaller sizes.
- A secondary prioritized action list may surface Overdue, Order today, Order soon, Deadline unavailable, and Calculation blocked states without displacing the plan workspace or issuing notifications.
- All visible UI copy is English. Support keyboard-complete logical flow, visible focus, semantic labels, live status for dynamic changes, and status meaning beyond color. Core views must remain usable at 1280×720, 390×844, and 200% zoom without overlap or primary-flow horizontal scrolling.

## Cross-Story Dependencies

- Story 1.1 establishes demo state, scenario selection, local persistence, and reset for all later Epic 1 stories.
- Story 1.2 establishes pure calculation results used by Stories 1.3–1.5. Story 1.3 connects a safe plan-update command to recalculation. Story 1.4 renders the result; Story 1.5 adds deterministic explanations and buyer options.
- Stories 1.6 and 1.7 verify and document the completed core. Do not start Epic 2 implementation until this epic's browser-flow, persistence/reset, and clean-start quality gates pass.
