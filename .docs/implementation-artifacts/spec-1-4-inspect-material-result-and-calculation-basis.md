---
title: 'Inspect material result and calculation basis'
type: 'feature'
created: '2026-12-13'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '080ed656a9f37d43f67878c42b21c12109483c46'
context:
  - '.docs/implementation-artifacts/epic-1-context.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
  - '.docs/planning-artifacts/ux-designs/ux-G33-Olsen-2026-11-29/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Buyers can see a compact weekly assessment but cannot inspect its complete material, production, inventory and deadline basis in one place.

**Approach:** Let buyers select a material and inspect its calculation facts in a labelled detail pane, with a secondary action list highlighting results that need attention.

## Boundaries & Constraints

Display product, production date and planned quantity, BOM quantity, Gross Need, physical On-hand Inventory, Allocated Quantity, Available Quantity, Net Need, canonical unit and, where valid, supplier, fixed lead time, recommendation and Latest Safe Order Date. Distinguish sequential row facts from the weekly material aggregate and identify each affected production date. Preserve valid partial facts and diagnostics on blocked or unavailable results.

The action list contains positive shortages and blocked or deadline-unavailable results. Group Overdue, Order today, Order soon, Deadline unavailable and Calculation blocked in that order. Each item has text, an icon, material, quantity or blocked reason and production context. Show states in text and never rely on color alone.

Order soon applies when the latest safe order date is one through seven calendar days after the seeded Planning Date. Future deadlines beyond seven days remain visible in material details and the assessment, outside the action list.

Use seeded Planning Date and date-only arithmetic. Retain the visible read-only calculation trace and existing scenario editing behavior. The detail view and action list do not place orders, change stock or plans, contact suppliers or generate explanations. Story 1.5 owns standard explanations and buyer choices.

Keep the weekly plan visible beside the detail pane on desktop. At narrow widths use a labelled, keyboard-accessible sheet with focus trapping, Escape close and focus return. Support 390 × 844, 1280 × 720 and 200% zoom without primary-flow horizontal scrolling. Announce dynamic changes and preserve visible focus.

## I/O & Edge-Case Matrix

| Scenario | Expected behavior |
|----------|-------------------|
| Positive shortage | Show quantity, unit, affected production date, supplier and valid deadline with transparent inventory and BOM facts. |
| No shortage | Show zero Net Need and no purchase recommendation; omit from action list. |
| Blocked calculation | Preserve known independent facts and applicable diagnostics; do not fabricate zeroes. |
| Missing lead time or Planning Date | Preserve the valid recommendation and permitted deadline facts; show deadline or urgency unavailable as appropriate. |
| Multiple outstanding rows | Show each row's date, gross, prior availability, allocation and net need, plus the separate aggregate recommendation and earliest valid deadline. |
| Scenario or plan change | Recalculate displayed facts from the active scenario and prevent stale detail from another scenario. |

</frozen-after-approval>

## Code Map

- `src/domain/mrp/assess-week.ts`, `src/domain/mrp/types.ts` — expose existing row and aggregate assessment facts and deterministic urgency. Extend only for facts required by the pane and action ordering.
- `src/application/weekly-assessment.ts` — map the active scenario to presentation-neutral detail facts. Avoid UI-side MRP arithmetic.
- `src/ui/app/App.tsx`, `src/ui/app/app.css` — add material selection, secondary action list, desktop detail pane and accessible narrow-screen sheet. Retain plan editing, reset and existing trace.
- `src/test/domain/weekly-material-assessment.test.ts`, `src/test/ui/app.test.tsx` — cover timing, partial results, sequential rows, selection, accessibility and scenario updates.

## Tasks & Acceptance

**Execution:**
- [x] Extend assessment types and query with validated detail and timing facts.
- [x] Build the selectable action list and responsive detail surface.
- [x] Add deterministic domain and UI tests for the matrix and keyboard interactions.
- [x] Verify desktop and narrow-screen behavior in a browser, including a 640 CSS-pixel viewport approximating 200% zoom.

**Acceptance Criteria:**
- Given a selected material, when its detail opens, then the buyer can trace each displayed recommendation to its production, BOM, allocation and inventory facts.
- Given valid or incomplete data, when the action list and detail render, then they display the correct text state and preserve valid independent facts.
- Given a scenario switch or valid plan edit, when the assessment updates, then no stale scenario or production facts remain visible.

## Implementation Notes

- 70 automated tests, build, lint and diff check pass. Chrome inspected detail at 390 × 844, 1280 × 720 and 640 CSS pixels; the last approximates 200% zoom rather than testing browser zoom itself.
- Review fixes preserve partial facts, unknown allocations, focus on resize and reset, and action-list test coverage.

## Review Triage Log

- Narrow action-button overflow — checked in Chrome at 390 CSS pixels with no document overflow.
- Selected-button focus indicator, stacked dialogs on resize, lost focus when widening or when a trigger disappears — fixed.
- Valid gross need with invalid production date, and known zero availability after an invalid row — fixed with regression tests.
- Reset retaining material selection — fixed.
- Action-list order/selection and invalid-before-valid allocation verification — added tests.

## Verification

- `npm run test`, `npm run build`, `npm run lint`, `git diff --check`.
- Browser checks at 1280 × 720, 390 × 844 and 200% zoom, including keyboard open, close and focus restoration.
