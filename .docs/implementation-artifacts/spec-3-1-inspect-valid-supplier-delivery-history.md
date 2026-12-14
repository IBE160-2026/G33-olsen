---
title: 'Inspect valid supplier delivery history'
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'd2a550e8f4741bfd2d291cf9895eb78003f9a868'
context:
  - '.docs/implementation-artifacts/epic-3-context.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Buyers cannot inspect factual delivery performance or identify excluded incomplete records for a supplier and material.

**Approach:** Calculate and display deterministic, descriptive supplier-history summaries from shared fictional delivery records, separate from material requirements and stock.

## Boundaries & Constraints

For each supplier–material pair classify records using MRP-R5 in its documented order: missing order or receipt date is `Incomplete delivery record`; invalid supplied Gregorian dates are `Invalid delivery date`; a promised or actual receipt date before the order date is `Invalid delivery date sequence`. Keep excluded records identifiable and show their status; never invent or repair dates. Valid actual lead time is calendar days from order to receipt. A promised date determines lateness when present; otherwise compare with the pair's valid fixed lead time. A promise after actual receipt is a valid early delivery. Count valid deliveries, calculate average actual lead time rounded decimal-half-up to one decimal, count late deliveries and greatest delay. With no valid records show `No valid delivery history`. If a valid record lacks both promised date and valid fixed lead time, retain valid count and mean but mark late count and maximum delay unavailable and show the exact MRP-R5 message.

Use current shared seeded and posted delivery records; an unknown order date remains incomplete even if physical receipt succeeded. Expose history in the selected material's detail for its configured supplier. Distinguish historical evidence from current material quantities and deadline, support keyboard and responsive display, and update after receipts, scenario changes and reset. Expose a reusable pure summary that accepts an explicit fixed lead time for alternative-supplier fixtures. The PackForm comparison UI and Supplier Risk belong to Stories 3.3 and 3.2, respectively. Do not modify stock, MRP output, configured supplier, history or persisted data when viewing a summary. Preserve existing recovery for invalid persisted storage; domain classification must still handle malformed direct inputs.

## I/O & Edge-Case Matrix

| Case | Expected behavior |
|---|---|
| DairyPack AS Yogurt lid seed | 1 valid, 6.0-day mean, 1 late, 3-day maximum delay. |
| PackForm AS Yogurt lid seed and 4-day fixed lead time | 2 valid, 4.5-day mean, 1 late, 1-day maximum delay. |
| Missing or invalid dates, invalid sequence | Exclude and label each record; no guessed date or statistic. |
| Valid no-promise record, missing lead time | Preserve valid count and average; late count and maximum delay unavailable with exact diagnostic. |
| Early delivery, equal promise date, rounding boundary | Classify correctly and use half-up rounding; no timezone/wall-clock dependence. |
| Receipt, scenario switch, reset and viewing | Summary reflects shared history; MRP, stock, configured supplier and persisted state are not mutated by inspection. |

</frozen-after-approval>

## Code Map

- `src/domain/mrp/date-only.ts`, `src/domain/demo/baseline.ts`, `src/domain/types/demo.ts` — reuse Gregorian arithmetic, seed records and persisted optional-date representation.
- `src/domain/` — add pure delivery classification and summary; do not feed historical facts into MRP calculations.
- `src/ui/app/App.tsx`, `src/ui/app/app.css` — pass shared history to a distinct accessible material-detail section; do not introduce writes or automatic supplier selection.
- `src/test/domain/`, `src/test/ui/`, `tests/e2e/` — verify MRP-R5 rules, exact seed results, partial evidence, state nonmutation and responsive navigation.
- `.docs/implementation-artifacts/` — record traceability to FR-14/15/16/18, NFR-1/5/8 and DAR-1/2 and test limits.

## Tasks & Acceptance

**Execution:**
- [x] `src/domain/` — implement pure classification and exact summary.
- [x] `src/ui/app/` — show descriptive supplier history in material detail without mutation.
- [x] `src/test/`, `tests/e2e/` — cover seed, malformed and partial records, date and rounding boundaries and MRP/state isolation.
- [x] `.docs/implementation-artifacts/` — document evidence and limitations.

**Acceptance Criteria:**
- Given seeded or posted records, when a buyer inspects a supplier and material, then valid summary and excluded record statuses match MRP-R5.
- Given absent or invalid facts, when a summary is computed, then valid partial facts are retained without fabricated statistics.
- Given a history change or view interaction, when the material assessment is compared, then stock, configured supplier, MRP quantities and deadlines are unchanged by descriptive history.

## Implementation Notes

The sequence-error label was corrected to the exact existing MRP-R5 wording. The unavailable-lead-time UI fixture is injected because persisted scenario validation rejects an invalid configured lead time. Supplier risk and comparison remain later stories.

## Review Triage Log

| Finding | Verdict and disposition |
|---|---|
| Whitespace in supplier names could hide matching history | Medium, patch: normalize pair matching consistently and test persisted data. |
| Spread maximum could exceed the JavaScript argument limit | Medium, patch: accumulate the maximum without spreading; tested with a large history. |
| Long delivery IDs can overflow desktop detail | Medium, patch: wrap long identifiers and test desktop layout. |
| Complete posted delivery not verified in browser | Medium, patch: browser test checks updated statistics after posting. |
| Shared history, isolated stock and reset not verified together | Medium, patch: browser test covers switching and reset. |
| Unavailable lateness not verified in UI | Medium, patch: UI test checks retained facts and exact diagnostic. |
| Sequence-error label in spec differed from MRP-R5 | Medium, corrected: specification now uses the exact pre-existing contract label. |
| Evidence omitted receipt-posting browser test | Low, patch: evidence reflects actual coverage. |
| Material matching lacked independent test | Medium, patch: test records for two materials from one supplier. |
| Valid no-promise fixed-lead-time lateness lacked test | Medium, patch: test late and on-time records against valid lead time. |

## Verification

- `npm run test`, `npm run test:e2e`, `npm run lint`, `npm run build`, `npm run format:check`, `git diff --check`.
- 2026-12-14: 137 unit/integration tests and 18 browser tests passed. Build, lint, scoped format and diff checks passed; a test-mock typing error was corrected before the passing build.
