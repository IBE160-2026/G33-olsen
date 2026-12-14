---
title: 'Reconcile date validation and deadline diagnostics'
type: 'bugfix'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '1c3319788757ec07eb4a6939e1f2c9c179057c5f'
context:
  - '.docs/implementation-artifacts/spec-1-5-explain-the-result-and-present-buyer-choices.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/ai-explanation-plan.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** MRP-R3 says an invalid production date blocks gross need, contrary to the accepted implementation. A valid shortage whose deadline falls outside the supported date range has no specific explanation.

**Approach:** Reconcile the rule with accepted partial results and explain an unrepresentable deadline while retaining independently valid facts.

## Boundaries & Constraints

Keep the existing approved invalid-production diagnostic and its ordering. An invalid production date with valid quantity, BOM and units retains independently valid row gross need; do not infer a valid date, week membership, allocation order, net need, recommendation or deadline from it. The aggregate may retain gross need only when all required row gross values are valid and within the supported limit. Invalid production quantity continues to block dependent gross and net facts.

For a positive shortage with valid supplier and fixed lead time when subtraction falls outside supported Gregorian years 0001–9999, retain the valid shortage, quantity recommendation and supplier; mark deadline and urgency unavailable. Add the deterministic diagnostic `Quantity can be calculated, but deadline is unavailable: calculated date is outside the supported range for <material>.` Identify affected rows, order and deduplicate diagnostics consistently with existing structured diagnostics, and preserve other applicable messages. Do not invent a date or an order-by-deadline option. Aggregate weekly deadline is unavailable if any positive-shortage row lacks a representable deadline; keep valid quantities and suppress AI eligibility under the existing contract.

Keep normal scenarios, fixed lead time rules, partial results and other validation unchanged. Reconcile the rule and explanation contract to the actual approved behavior, including diagnostic ordering. Do not change stored data or add external services.

## I/O & Edge-Case Matrix

| Scenario | Expected behavior |
|---|---|
| Invalid production date with valid quantity and BOM | Row gross is visible; allocation and dependent output are not guessed; existing diagnostic appears. |
| Invalid quantity | Dependent gross and net facts remain unavailable. |
| Valid date and lead time produce date before 0001 | Quantity and supplier remain; deadline and urgency unavailable with the explicit range diagnostic. |
| Several shortages, one out of range | Aggregate deadline unavailable; valid quantities retained and messages remain deterministic. |
| Additional invalid Planning Date | Both relevant diagnostics appear once in documented order; no fabricated urgency. |

</frozen-after-approval>

## Code Map

- `src/domain/mrp/assess-week.ts` — `planDiagnostics`, row partial results and `deadlineFacts`; use structured diagnostics with row identity and stable ordering.
- `src/domain/mrp/date-only.ts` — existing supported date parsing and `subtractCalendarDays`; retain boundaries.
- `src/domain/mrp/standard-explanation.ts` — existing partial-result explanation and options; preserve factual guardrails.
- `src/test/domain/weekly-material-assessment.test.ts`, `src/test/domain/standard-explanation.test.ts` — extend existing invalid-date and boundary coverage through actual assessment and explanation.
- `.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md` — split invalid-date and invalid-quantity effects in MRP-R3 and document deadline-range diagnostic.
- `.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/ai-explanation-plan.md` — align partial-result and ordering contract with the range diagnostic.

## Tasks & Acceptance

**Execution:**
- [x] `calculation-rules.md`, `ai-explanation-plan.md` — reconcile date behavior and diagnostic contract.
- [x] `src/domain/mrp/assess-week.ts` — emit structured range diagnostic without disturbing valid facts or other diagnostics.
- [x] `src/test/domain/` — cover each matrix row at assessment and explanation boundaries, including multiple rows and simultaneous diagnostics.

**Acceptance Criteria:**
- Given an invalid production date, when other gross inputs are valid, then the independent gross fact survives and dependent facts are not invented.
- Given a positive shortage whose computed deadline is outside the supported range, when the result is explained, then the quantity and supplier remain visible with the diagnostic and without an invented date or deadline-dependent choice.
- Given multiple shortages or simultaneous invalid inputs, when the weekly result is calculated, then no partial deadline is presented as complete and all applicable diagnostics remain stable.

## Implementation Notes

The supported-date diagnostic retains row identity and is ordered before an invalid Planning Date. Existing zero-inventory facts remain known without inferring row order. No persisted state changes.

## Review Triage Log

| Finding | Verdict and disposition |
|---|---|
| Zero inventory exposes zero availability and allocation for an invalid-date row | False: zero stock establishes both quantities without guessing allocation order; the blocked row still has no net need or recommendation. |
| Weekly deadline rule omitted representable-date condition | Medium, patch: the rule explicitly requires every shortage deadline to be in range. |
| Range test only used an invalid Planning Date | Medium, patch: a valid Planning Date isolates the range diagnostic and buyer options. |
| Mixed-row test did not isolate aggregate suppression | Medium, patch: the valid Planning Date case includes representable and out-of-range shortage rows. |
| Explanation-boundary coverage for invalid date and quantity | Medium, patch: added assertions covering retained gross and blocked dependent results. |

## Verification

- Run `npm run test`, `npm run test:e2e`, `npm run lint`, `npm run build`, `npm run format:check`, and `git diff --check`.
- 2026-12-14: 88 unit/integration tests and 8 browser tests passed; lint, build, scoped format check and diff check passed.
