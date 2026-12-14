---
title: 'Preview production completion and allocation impact'
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'dc1f94747767401ffba315a7d060be3b062e3808'
context:
  - '.docs/implementation-artifacts/epic-2-context.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
  - '.docs/planning-artifacts/ux-designs/ux-G33-Olsen-2026-11-29/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The buyer cannot inspect how completing a production row would consume physical stock or affect earlier allocated production before committing a movement.

**Approach:** Add a deterministic, read-only completion preview with physical-stock blocking and explicit allocation-conflict information. Actual posting and Completed history belong to Story 2.4.

## Boundaries & Constraints

Offer a labelled keyboard-accessible action on an Outstanding row in the active scenario and selected week; show scenario, selected row, revision/context and the preview's transient nature. Calculate each material's exact quantity as production quantity × BOM using canonical units and exact base-10 arithmetic; display current physical stock and projected stock only when facts are valid. Validate row identity, Outstanding status, quantity, date, week, BOM, units, physical stock and supported bounds. Supplier, lead time, delivery history and Planning Date are not consumption inputs and must not block a valid preview. Never invent zero, round an intermediate result, change state, write storage, mark production completed or post consumption.

List every material with insufficient physical stock and block the entire proposed completion. If stock is sufficient but earlier Outstanding allocations lose coverage, compare allocations for other rows before versus after the hypothetical stock deduction and removal of the selected row, using the existing production-date, product-name, stable-ID order. Report each affected material, row/product/date, previous allocation, resulting allocation and additional shortage; do not relabel an already-existing shortage as newly caused. If relevant input prevents the comparison, state that impact is unavailable and do not claim no conflict. Use an explicit acknowledgement/proceed decision for a conflict, separate from ordinary preview and cancel; it records only a temporary choice and must never imply completion or deduct stock. A non-conflict preview likewise remains a preview. Confirmation and actual posting are reserved for Story 2.4.

Use labelled dialog/sheet, associated errors, live status, keyboard navigation, focus trap and restoration, Escape/cancel, no stacked dialogs, and reflow at 390×844 and actual 200% browser zoom. A stale or changed context invalidates the preview and any acknowledgement. Cancel, closing, scenario switch, reload and reset never post consumption; a separately confirmed demo reset retains its existing baseline behavior.

## I/O & Edge-Case Matrix

| Case | Expected behavior |
|---|---|
| 1000 beger physical, earlier row allocated 800, selected row consumes 500 | Projected physical stock 500; earlier row allocation becomes 500 and additional shortage is 300; explicit acknowledgement or cancel; no mutation. |
| Insufficient physical stock in multiple materials | List all shortages, block proceed and preserve all stock, rows and history. |
| Adequate stock without affected earlier rows | Show exact consumption and projected balances, no fabricated conflict and no posting. |
| Existing shortage or multiple earlier rows/materials | Report only incremental loss of coverage in deterministic order with each affected row identified. |
| Invalid relevant row/BOM/unit or unknown prior allocation | Explain blocked or unavailable impact; never claim no conflict. |
| Missing supplier/lead time | Does not block otherwise valid physical-consumption preview. |
| Cancel, context change or reset | No consumption posted; stale preview and acknowledgement cannot survive their context. |

</frozen-after-approval>

## Code Map

- `src/domain/mrp/decimal.ts`, `date-only.ts`, `production-edit.ts`, `assess-week.ts` — reuse exact validation and ordering; implement a pure preview that does not depend on deadline or supplier availability.
- `src/domain/types/demo.ts`, `src/application/scenario-state.ts` — read scenario, revision and current physical balances; do not alter persisted schema or commands.
- `src/ui/app/App.tsx`, `src/ui/app/app.css` — use existing dialog, focus and status patterns; add preview action to Outstanding rows without posting.
- `src/test/domain/`, `src/test/ui/`, `tests/e2e/` — exercise matrix, immutable state, controlled multi-row fixture, keyboard, conflict acknowledgement, mobile and verified browser zoom.
- `.docs/implementation-artifacts/` — map evidence for FR-6/8/9/25/26, NFR-1/3/5/8 and DAR-1/2; describe the separation from Story 2.4.

## Tasks & Acceptance

**Execution:**
- [x] `src/domain/` — pure completion and allocation-impact preview with deterministic partial-fact handling.
- [x] `src/ui/app/` — accessible temporary review and explicit conflict acknowledgement without posting.
- [x] `src/test/`, `tests/e2e/` — cover the matrix and ensure persisted state is unchanged.
- [x] `.docs/implementation-artifacts/` — record evidence and remaining limitations.

**Acceptance Criteria:**
- Given sufficient valid physical stock, when a row is previewed, then exact consumption and projected balances are visible without changing persisted data.
- Given insufficient stock or unknown allocation facts, when previewing, then affected facts and blockers are visible and no safe result is invented.
- Given earlier allocated production loses coverage, when the buyer reviews the preview, then each incremental shortage is identified and explicitly acknowledged or cancelled without posting.

## Implementation Notes

Preview and acknowledgement are temporary; Story 2.4 owns posting. Cross-tab synchronization is not provided by the existing single-instance demo.

## Review Triage Log

| Finding | Verdict and disposition |
|---|---|
| Other tabs can alter persisted state without updating the open preview | Medium, deferred: cross-tab synchronization is outside the established single-instance architecture; Story 2.4 must not claim cross-tab protection. |
| Invalid date on an unrelated row blocks impact comparison | False: an invalid date cannot establish whether the row is outside the selected week, so impact cannot safely be asserted. |
| Invalid selected row still produces completion figures | Medium, patch: invalid selection suppresses derived consumption and projected figures. |
| Whitespace-only product name is accepted for an impact row | Medium, patch: impact becomes unavailable when an Outstanding row lacks an identifiable product. |
| Physical shortages absent from blocking alert | Medium, patch: the alert now announces each physical shortage. |
| Identical product/date rows have identical accessible names | Medium, patch: preview action names include the stable row ID. |
| Browser test lacks conflict acknowledgement and reopen | Medium, patch: keyboard acknowledgement and reopening are tested without persisted changes. |
| Exact displayed consumption, stock and blocking state not checked | Medium, patch: UI test verifies exact values and multiple shortages. |

## Verification

- `npm run test`, `npm run test:e2e`, `npm run lint`, `npm run build`, `npm run format:check`, `git diff --check`.
- 2026-12-14: 118 unit/integration tests and 13 browser tests passed after review; build, lint, scoped format check and diff check passed. A duplicated text match caused one browser test failure and its selector was corrected before the successful run.
