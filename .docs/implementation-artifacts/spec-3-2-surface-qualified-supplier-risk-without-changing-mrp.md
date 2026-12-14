---
title: 'Surface qualified supplier risk without changing MRP'
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '0242c1d85498d40b0f97676de02e1ca171ee1225'
context:
  - '.docs/implementation-artifacts/epic-3-context.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/ai-explanation-plan.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The buyer can inspect delivery history but cannot see when a documented delay is relevant to a current material shortage.

**Approach:** Add a deterministic, descriptive supplier-risk assessment and explanation based on validated same-pair history and current shortage facts, without altering MRP or taking action.

## Boundaries & Constraints

Use MRP-R6 and the existing validated Story 3.1 supplier history. Qualify risk only for the configured supplier and same material when current net need/recommendation is positive, a valid latest safe order date exists, and valid late history has a positive greatest delay. Incomplete/invalid history, unavailable lateness statistics, other supplier/material, no shortage, blocked quantity or missing date cannot create risk. If valid history and need qualify but the current deadline is unavailable, preserve the history summary, suppress risk and show exactly `Supplier Risk is unavailable: a valid current deadline is required to compare historical delay.` Never invent dates or risk when date arithmetic is unrepresentable.

Use the first positive-shortage row in existing date/product/stable-ID allocation order as the weekly risk basis. Compare latest safe order date plus greatest recorded delay in calendar days to that row's production date: on or after is `repeat-delay-could-reach-or-miss`; earlier is `historical-supplier-risk`. Render the exact `supplier-risk-v1` standard-explanation facts and conditional text in ai-explanation-plan.md. Qualified risk uses the contract's ordered buyer choices: Contact the named supplier; Seek expedited or alternative supply; Change the production plan; Accept the displayed supplier risk. They are suggestions only, with no external effects. Other states retain existing Standard Explanation behavior.

Show risk clearly labelled as historical evidence and separate from MRP in material detail on desktop and mobile, including deterministic Standard Explanation. Recompute when current assessment or shared history changes. Never modify calculated stock, allocation, supplier, Fixed Lead Time, recommendation, deadline, persistence or provider state. Preserve keyless operation and prior scenario flows. No supplier comparison or AI call in this story.

## I/O & Edge-Case Matrix

| Case | Expected behavior |
|---|---|
| Delayed-delivery seed | DairyPack Yogurt lid risk with 3-day delay; 100 lid and 2026-11-07 deadline remain unchanged. |
| No shortage, no qualifying late record, wrong pair, incomplete history | No risk and no invented facts. |
| Qualifying history and need but missing deadline | Suppress risk and show exact unavailable message; retain history and valid quantity. |
| Multiple positive rows and equal/earlier comparison | First positive row is basis; equality reaches/misses and earlier is historical-only. |
| Unrepresentable comparison date or unavailable lateness | Do not classify as safe or fabricate a date. |
| Changed history, receipt, scenario or reset | Risk updates while MRP values change only for legitimate stock/plan mutations, not history inspection. |

</frozen-after-approval>

## Code Map

- `src/domain/supplier-history/summary.ts`, `src/domain/mrp/date-only.ts` — reuse classified same-pair summary and strict calendar dates.
- `src/domain/mrp/standard-explanation.ts`, `src/application/weekly-assessment.ts` — combine validated risk facts with existing deterministic explanation without making history an MRP input.
- `src/ui/app/App.tsx` — show descriptive risk and matching explanation in both desktop and narrow material detail; retain existing history.
- `src/test/domain/`, `src/test/ui/`, `tests/e2e/` — exercise all qualification guards, exact explanation/options, date limits, updates and unchanged MRP.
- `.docs/implementation-artifacts/` — map FR-7/11/15/16/17/18, NFR-1/3/5/8 and DAR-1/2 evidence and limits.

## Tasks & Acceptance

**Execution:**
- [x] `src/domain/`, `src/application/` — deterministic risk evaluation and contract-aligned standard explanation.
- [x] `src/ui/app/` — render descriptive risk beside history without mutations.
- [x] `src/test/`, `tests/e2e/` — cover guard matrix, unchanged MRP and observable browser flow.
- [x] `.docs/implementation-artifacts/` — document evidence and limitations.

**Acceptance Criteria:**
- Given a positive shortage and qualifying same-pair late history, when a valid deadline is available, then historical risk and the contract's explanation and choices are shown.
- Given missing or nonqualifying facts, when the result is inspected, then risk is suppressed and applicable unavailable facts are explained without invented data.
- Given history changes or is inspected, when MRP is recalculated, then historical evidence alone does not change any material requirement, stock or deadline.

## Implementation Notes

Review found the unavailable-deadline message missing from the Standard Explanation and risk options replacing the partial-result fallback when urgency was unavailable. Both were corrected and covered by tests. Additional tests cover the first positive row, wrong material and history changes without MRP mutation. Browser testing exercises the seeded risk; dedicated browser coverage for a history change followed by a risk update remains unverified.

## Verification

- `npm run test`, `npm run test:e2e`, `npm run lint`, `npm run build`, `npm run format:check`, `git diff --check`.
- 144 unit/integration tests and 18 browser tests passed; build, lint, limited format check and diff check passed on 2026-12-14.
