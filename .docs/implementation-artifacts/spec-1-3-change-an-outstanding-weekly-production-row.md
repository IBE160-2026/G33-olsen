---
title: 'Change an outstanding weekly production row'
type: 'feature'
created: '2026-12-13'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'f96f9030900e7e950c478ac84affcb87ffb4654f'
context:
  - '.docs/implementation-artifacts/epic-1-context.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
  - '.docs/planning-artifacts/ux-designs/ux-G33-Olsen-2026-11-29/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The buyer can inspect a weekly material assessment but cannot safely test a realistic production-plan change and see its recalculated impact.

**Approach:** Add one compact, accessible editor for an active scenario's Outstanding production row. A validated, revision-aware application command atomically persists exactly that scenario change and the existing read-only assessment refreshes from the updated plan.

## Boundaries & Constraints

**Scope.** One running app instance edits one Outstanding row in the active scenario. The commit point is one successful full-root write. Only then does the app expose the revised plan and recalculate its assessment. A read-only Completed row uses the existing row shape with status `completed`. Keep all existing `outstanding` rows valid and route missing or unknown statuses to recovery.

### Edit command and outcomes

On opening the editor, capture the root's reset epoch, active scenario ID, selected ISO week, expected scenario revision and stable plan ID. Submit these with a nonempty command ID, quantity text and production date. The fingerprint is the JSON serialization of the ordered tuple `[epoch, scenarioId, isoWeek, expectedScenarioRevision, planId, canonicalQuantity, productionDate]`. Compare the entire tuple. A retry of the same submission uses the original ID and captured context.

Process a submission in this order:

1. Check command identity, epoch, active scenario and selected week. Return `invalid-command` for invalid identity or `stale-context` for a context mismatch, including a replay targeting an inactive scenario.
2. Look up the command ID in the current epoch. Matching content returns `replayed` with the original receipt, even after the scenario revision advances. Keep the current snapshot visible. Changed or invalid content under a recorded ID returns `id-conflict`.
3. For a fresh ID, check the expected revision, then find exactly one row by plan ID in the owning scenario. Return `stale-revision`, `invalid-row` (missing or ambiguous), or `completed-row` as applicable. Check that its original date belongs to the captured week.
4. Validate both fields using the rules below. Return `invalid-fields` with ordered field/code/message entries. On success, write the updated row, incremented scenario revision and receipt together. Return `committed` with the receipt (command ID, scenario ID, plan ID and committed revision). A failed write returns `save-failed` and preserves the draft for retry with the same ID.

**Persistence.** Keep one compact fingerprint and receipt per successful ID until confirmed reset. The browser storage quota bounds the ledger. At capacity, use the save-failure path and preserve earlier receipts. Treat absent history in a legacy v1 root as empty and an absent epoch as the initial epoch. Validate present entries for field types, unique IDs, scenario membership and receipt revision equal to expected revision plus one and at most the scenario's current revision. Confirmed reset atomically creates a fresh epoch with empty history, including when resetting a legacy root.

**Field feedback.** Collect quantity errors before date errors. Trim surrounding quantity whitespace and accept ASCII decimal digits, stripping leading zeroes before range checking, storage and fingerprinting. Accept 1 through 1,000,000 inclusive. Report empty, zero, negative or malformed input as `invalid-quantity`, decimal-point input as `whole-quantity-required` and above-maximum input as `quantity-too-large`. Use the corresponding production messages from MRP-R3. Require a valid Gregorian date in exact `YYYY-MM-DD` form. Use `invalid-date` for a missing or malformed date and `outside-week` for a valid date outside the captured scenario ISO week. Use the MRP-R3 messages and evaluate Monday through Sunday inclusively with date-only arithmetic.

**Never:** Edit Completed rows, stock, materials, suppliers, lead times, delivery history, another scenario, or the selected ISO week; use JavaScript number arithmetic for stored quantities; change demo baseline fixtures; create an order, notification, API call, or AI output; or pre-build Story 1.4's detail pane and Story 1.5's explanation/action choices.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|---------------|----------------------------|----------------|
| Valid edit | Active Outstanding row, matching scenario revision, fresh command ID, whole quantity and in-week date | Persist only the row in its scenario, advance that scenario revision once, close the editor, and refresh the material assessment. | A storage failure leaves the prior authoritative UI state visible. |
| Invalid plan input | Missing, fractional, zero, over-limit, malformed-date, or out-of-week input | Keep the form open with ordered field errors; prior plan and assessment remain unchanged. | Out-of-week date says `Cannot update production date: date must remain within selected week <week>.`. |
| Stale or replayed command | Wrong active scenario/revision, unknown row, Completed row, or repeated command ID | Reject stale/invalid context without mutation; exact same-ID/same-fingerprint replay returns the prior result and never increments revision again; same ID/different fingerprint is rejected. | No stock/history side effect and no silent reapplication. |
| Scenario isolation | Edit one selected scenario, then select/reload another | Other scenario snapshots retain their original row and revision. | Persisted root validation accepts the command outcome history required for replay only. |

</frozen-after-approval>

## Code Map

- `src/domain/types/demo.ts`, `src/adapters/browser-storage/local-storage.ts` -- extend the persisted root/schema minimally for completed-row representation and optional replay outcomes/fingerprints; preserve strict validation and old valid roots.
- `src/domain/mrp/date-only.ts`, `src/domain/mrp/decimal.ts` -- reuse ISO-week/date validation and decimal/quantity limits; do not duplicate calculation rules.
- `src/application/scenario-state.ts` -- add the named immutable update command next to selection/reset, using success-only state exposure and `StoragePort.save` as commit point.
- `src/ui/app/App.tsx`, `src/ui/app/app.css` -- replace static outstanding-row presentation with a compact labelled editor and status/error behavior; keep `WeeklyAssessment` read-only.
- `src/test/integration/scenario-state.test.ts`, `src/test/integration/local-storage.test.ts` -- prove persistence, revision, idempotency, failure, schema, and scenario isolation.
- `src/test/domain/weekly-material-assessment.test.ts`, `src/test/ui/app.test.tsx` -- prove recalculation, ISO-boundary behavior, panel accessibility, cancel, rejection, and visible refreshed facts.
- `src/domain/demo/baseline.ts` -- retain the recently approved 1,500 / 800 / 600 scenario data unchanged; use copies or dedicated fixtures for edits.

## Tasks & Acceptance

**Execution:**
- [x] `src/domain/types/demo.ts`, `src/adapters/browser-storage/local-storage.ts` -- add minimal typed, strictly validated optional replay-outcome/fingerprint support and completed-row compatibility without invalidating existing persisted roots.
- [x] `src/application/scenario-state.ts` -- implement a pure, revision-aware outstanding-plan update command with deterministic validation order, immutable scenario-local change, exact replay, and success-only state exposure.
- [x] `src/ui/app/App.tsx`, `src/ui/app/app.css` -- add an accessible compact editor for Outstanding rows, Cancel/Escape/focus restoration, in-place ordered errors, close-on-success-only behavior, and refreshed assessment rendering; Completed rows remain visibly read-only.
- [x] `src/test/integration/scenario-state.test.ts`, `src/test/integration/local-storage.test.ts`, `src/test/domain/weekly-material-assessment.test.ts`, `src/test/ui/app.test.tsx` -- cover minimum/maximum/fractional quantities, Monday/Sunday and invalid dates, accepted/rejected/stale updates, exact/same-ID-different-content replay after reload, persistence/isolation, storage failure, assessment refresh, and editor keyboard behavior.

**Acceptance Criteria:**
- Given a buyer submits a valid change to the active Outstanding row, when storage accepts the root, then that scenario alone contains the new plan and one higher revision, while the calculated material assessment refreshes from it.
- Given an invalid, stale, Completed, unknown, or failed update, when it is attempted, then the visible prior plan, revision, and assessment remain authoritative with the required deterministic error feedback.
- Given a command ID is repeated after a successful update, when the identical command is submitted again or observed after reload, then it returns its recorded outcome and does not duplicate the plan mutation; when that ID has different content, then it is rejected without mutation.

## Implementation Notes

- Implementation and matrix cases verified with 55 passing tests, production build, lint, and a Chrome 390 × 844 edit/reload check.

## Review Triage Log

- Legacy numeric revision rejection — fixed. Older roots load and unsafe revisions block edits.
- Duplicate revision receipts and ambiguous plan identity — fixed by validation.
- Repeated success announcements and stale field errors — fixed with revision-specific notices and updated field validation.
- Date arithmetic crossing supported years — fixed by returning an unavailable deadline.
- Weekly table filtering coverage — added a UI regression test.
- Repeated identical error announcement — low, unchanged errors remain visible and associated with fields.
- Empty weekly table — low, an empty plan is represented by the table without editable rows.
- Secure-context UUID support — local localhost operation supplies the API; ordinary remote HTTP hosting is outside the local application scope.

## Design Notes

Open a compact labelled panel from the row action. Associate each invalid field with its error, announce blocking errors assertively and link multiple errors in an in-panel summary. Preserve the user's current focus on failure. Successful Save, Cancel and Escape close the panel and restore focus to its invoking control. Announce success politely. UI copy is English. Norwegian project communication uses “beger” for unit code `cup`.

## Verification

Exercise a successful edit followed by a later edit, reload and replay of the first receipt. Assert the original receipt, current plan and zero further writes. Test changed payload, inactive scenario, changed week and an old command after reset with numerically identical revision. Simulate a failed write followed by a successful retry. Load legacy and malformed ledger fixtures. Check leading zeroes, exponent notation, both invalid fields together, an ISO week spanning New Year and keyboard recovery from validation errors.

**Commands:**
- `npm run test` -- expected: unit, integration, and UI update-path tests pass.
- `npm run build` -- expected: TypeScript/Vite production build passes.
- `npm run lint` -- expected: source lint passes.
- `git diff --check` -- expected: no whitespace errors.
