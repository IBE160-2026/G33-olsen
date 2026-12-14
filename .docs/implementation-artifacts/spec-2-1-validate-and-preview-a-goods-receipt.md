---
title: 'Validate and preview a goods receipt'
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '7866c300fbcf3b163ad4ea84e2b6fd3273e128fb'
context:
  - '.docs/implementation-artifacts/epic-2-context.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
  - '.docs/planning-artifacts/ux-designs/ux-G33-Olsen-2026-11-29/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Buyers cannot check actual receipts, accepted quantities or stock impact before recording a movement. Incorrect dates or quantities must not be mistaken for usable stock.

**Approach:** Add an accessible, temporary goods-receipt form with deterministic validation and a clear preview of accepted quantity, projected stock and delivery-record completeness. Posting belongs to Story 2.2.

## Boundaries & Constraints

Use fictional local data and show the active scenario and seeded Planning Date. Offer the existing Stock Movements entry and a labelled, keyboard-operable receipt form with receipt ID, material, supplier, canonical unit, total, rejected quantity, Actual Receipt Date, Order Sent Date or explicit unknown selection, and optional Confirmed Delivery Date. Unknown clears any previous order date from the preview data. Show valid input and validation errors with associated fields; for multiple errors include a linked summary. Announce dynamic status; trap and restore focus, support Escape/cancel and prevent stacked dialogs. At mobile and 200% zoom preserve accessible controls and avoid primary-flow horizontal scrolling.

Validate exact decimals with at most three fractional digits: total greater than zero and no greater than 1,000,000,000,000.000; rejected between zero and total inclusive; accepted equals total minus rejected; current plus accepted must remain within that limit. Unit must match the material canonical unit. Require valid scenario, material, supplier, receipt ID, Gregorian receipt date and Planning Date; receipt date cannot be after Planning Date. A known order date may not follow receipt date; a supplied confirmation date may not precede a known order date. A later confirmation is allowed. Missing order date requires explicit unknown; malformed supplied dates must be corrected or cleared. Use exact MRP-R8 buyer-facing messages in calculation-rules.md and do not fabricate facts.

Valid preview shows total, rejected, accepted, existing and projected physical stock, unit, dates, supplier and delivery status; unknown order date yields `Incomplete delivery record`. It is explicitly a preview, not a posted receipt. Invalid input never displays a stale valid preview. Editing input, cancel, reset or scenario/context changes must clear or revalidate preview; receipt form interaction must not mutate stock, scenario revisions, delivery history or persisted state. A separately confirmed demo reset retains its existing baseline-restoring behavior while clearing the receipt preview; cancelling reset changes nothing. Do not implement receipt confirmation, posting, provider access or schema migration.

## I/O & Edge-Case Matrix

| Case | Expected behavior |
|---|---|
| 500 received, 20 rejected, current stock 650 | Accepted 480, projected stock 1130, exact canonical unit; state unchanged. |
| Rejected 0, equal to total, or greater than total | Full accepted, zero accepted, or validation error respectively. |
| Three-decimal values, extra precision or resulting overflow | Exact accepted/projection or deterministic rejection without rounding. |
| Unknown order date versus missing/malformed dates | Explicit unknown shows incomplete record; absent choice or malformed supplied values block preview. |
| Receipt after Planning Date or contradictory dates | Validation error; promised future confirmation remains allowed if otherwise valid. |
| Edit, cancel or scenario switch | No stale preview; receipt form actions do not change persisted plans, stock, revisions or shared history. |
| Demo reset | Confirmed reset restores its normal baseline and clears the preview; cancelled reset makes no persisted change. |

</frozen-after-approval>

## Code Map

- `src/domain/mrp/decimal.ts`, `date-only.ts` — reuse exact decimal and Gregorian validation; implement pure receipt preview separately from mutation.
- `src/domain/types/demo.ts`, `src/application/` and `src/adapters/` — inspect existing scenario stock and context; preserve closed persisted schema and command boundaries.
- `src/ui/app/App.tsx`, `src/ui/app/app.css` — reuse accessible dialog, focus management, status and responsive patterns; add Stock Movements entry and temporary form.
- `src/test/domain/`, `src/test/ui/`, `tests/e2e/` — test pure boundary rules, field errors, preview invalidation and browser keyboard/state behavior using existing fixtures.
- `.docs/implementation-artifacts/` — record concise traceability for FR-13, FR-14, FR-25, NFR-1/3/5/8, DAR-1/2 and UX requirements; distinguish preview from posting.

## Tasks & Acceptance

**Execution:**
- [x] `src/domain/` — implement pure deterministic receipt validation and preview with exact arithmetic and no side effects.
- [x] `src/ui/app/` — implement accessible context-bound temporary form and preview, retaining existing keyless flows.
- [x] `src/test/`, `tests/e2e/` — cover the matrix, independent persistence checks, keyboard/focus and responsive browser flow.
- [x] `.docs/implementation-artifacts/` — map required acceptance evidence and document limitations.

**Acceptance Criteria:**
- Given valid receipt facts, when the buyer requests preview, then accepted quantity, projected stock and delivery status are visible without any committed movement.
- Given invalid, changed or stale facts, when the buyer opens or revisits a preview, then errors are associated and no misleading preview or state mutation occurs.
- Given keyboard and responsive use, when the buyer opens, completes or cancels the form, then controls, messages and focus are accessible and the prior plan remains unchanged.

## Implementation Notes

The receipt dialog makes the background inert, so switching scenario and resetting are performed after closing it; opening a fresh form discards previous preview state. Receipt posting remains Story 2.2. The 200% zoom test exercises the receipt form as well as the original core flow.

## Review Triage Log

| Finding | Verdict and disposition |
|---|---|
| Editing one field clears other field errors | Medium, patch: errors now revalidate after editing while any old preview is cleared. |
| Preview appears below the fold | Medium, patch: its heading receives focus on successful preview. |
| Scenario prop could change with preview open | False in the current UI: the modal makes scenario selection and reset inert, and closing unmounts the form; browser tests exercise the reachable switch and reset paths. |
| Pure function accepts an unknown nonempty scenario ID | Low, rejected: the only UI caller supplies the active scenario from the validated state; scenario registration and mutation are outside this preview. |
| Invalid stock links to material selection | False for the reachable UI: the existing validated storage schema rejects invalid inventory before the form is rendered. |
| Scenario error summary link has no target | False for the current UI: `ReceiptDialog` is rendered only with the active, validated scenario; the undefined-scenario domain guard is not reachable from that UI. |
| Mobile test checked only horizontal overflow | Medium, patch: expanded visibility and focus tests; actual 200% browser zoom also exercises the receipt. |
| Scenario and reset paths lacked receipt coverage | Medium, patch: browser tests cover closure, switching, cancelled reset and confirmed reset with persisted-state checks. |
| Projected stock lacked browser assertion | Medium, patch: browser tests check existing and projected amounts. |
| Receipt focus trap lacked Tab tests | Medium, patch: tests exercise forward and reverse wrapping including the disabled order-date field. |

## Verification

- `npm run test`, `npm run test:e2e`, `npm run lint`, `npm run build`, `npm run format:check`, `git diff --check`.
- 2026-12-14: 91 unit/integration tests and 10 browser tests passed, including the receipt at actual 200% zoom. Lint, build, scoped formatting and diff checks passed.
