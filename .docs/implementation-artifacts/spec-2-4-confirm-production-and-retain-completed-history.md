---
title: 'Confirm production and retain Completed history'
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'e8005557f590202f313ea066380511b4b1f3ecc6'
context:
  - '.docs/implementation-artifacts/epic-2-context.md'
  - '.docs/implementation-artifacts/spec-2-3-preview-production-completion-and-allocation-impact.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Production consumption can be previewed but cannot yet be recorded, so physical stock and Completed history cannot reflect a finished run.

**Approach:** Confirm a current reviewed preview, atomically deduct all required materials exactly once and retain read-only production and consumption history.

## Boundaries & Constraints

Use the existing pure completion preview and single-instance, keyless fictional demo. Capture active scenario, selected week, reset epoch, expected scenario revision, row identity, stable command ID and the facts and conflict decision actually reviewed. Recompute preview against current state before a new post. Missing, invalid, stale, changed or unverifiable preview facts, insufficient stock in any material, or unavailable allocation impact block the whole operation; require a fresh preview and decision after changes. If a valid preview reports an allocation conflict, require an explicit decision to proceed and a separate final confirmation; cancel changes nothing. For a no-conflict preview require explicit final confirmation. Preserve keyboard focus, responsive layout and clear user-facing success/failure.

After confirmation, one atomic whole-root storage write deducts exact BOM-derived consumption for every material, marks only the selected row Completed, advances only its scenario revision and stores immutable posting-time production quantity, date, material IDs, units, consumption, scenario, command and reset provenance. Publish changed UI and recalculated outstanding MRP only after save succeeds. Never post part of a BOM or mutate other scenario stock or shared supplier history. Completed row remains visible, read-only and provides accessible consumption history; it contributes no outstanding need, allocation, shortage or deadline. Do not offer individual reopen, reversal or undo. Confirmed demo reset retains existing baseline behavior.

Check scenario and epoch before resolving exact replay; resolve existing successful completion before current revision, current stock or Outstanding validation. The same original command and normalized reviewed facts return the original outcome without another write, including after reload or later changes. Reject different content or a reused command ID, including collisions with plan edits and goods receipts; do not allow a second completion of the same row under another ID. Stale scenario, revision, epoch, changed BOM, quantity, stock or allocation require re-preview; failed save leaves visible and persisted state unchanged and permits safe retry. Do not claim cross-tab synchronization.

Extend the closed versioned local-storage schema compatibly with prior valid v1 roots, seeded data, plan-edit and goods-receipt history; validate new history, identity uniqueness, revision/context, immutable row facts and links, and reject corrupted incompatible roots through existing recovery without silently resetting. Preserve pre-existing valid data; no external provider, supplier statistics or AI integration.

## I/O & Edge-Case Matrix

| Case | Expected behavior |
|---|---|
| Valid completion after 650 + 480 beger receipt, consuming 800 | One atomic write leaves 330 beger, records all material consumption and marks row Completed once. |
| A material has insufficient physical stock | No material, row, revision or history changes; report every shortage. |
| 1000 beger, earlier allocation 800, selected run 500 | Warn of 300 additional shortage; cancel unchanged; proceed requires explicit extra decision and final confirmation. |
| Exact replay after reload or later change | Original result returned, no extra storage write or deduction. |
| Different command/content, stale revision, changed facts, switch or reset | Reject or require new preview without side effects; old reset context cannot post. |
| Save fails, then retry | Old visible and persisted state retained, failure shown, identical retry commits once. |
| Older valid v1 state or corrupt new history | Old roots and prior replay records load; malformed history enters recovery. |

</frozen-after-approval>

## Code Map

- `src/domain/mrp/completion-preview.ts`, `src/application/weekly-assessment.ts` — reuse exact validation, material impacts and conflict facts, keeping supplier/deadline unrelated to physical consumption.
- `src/application/scenario-state.ts` — follow receipt command patterns for immutable atomic saves, epoch and replay; enforce identity uniqueness across command types.
- `src/domain/types/demo.ts`, `src/adapters/browser-storage/local-storage.ts`, `src/domain/demo/baseline.ts` — extend/validate compatible v1 completion history, preserve prior records and reset.
- `src/ui/app/App.tsx`, `src/ui/app/app.css` — connect preview to explicit confirmation and accessible read-only history; ensure no false success on storage failure.
- `src/test/integration/`, `src/test/ui/`, `tests/e2e/` — verify each matrix case, MRP recalculation, old state/replay, all materials atomic, keyboard and existing core flows.
- `.docs/implementation-artifacts/` — record evidence for FR-1/2/3/4/6/8/13/14/25/26, NFR-1/3/5/7/8, DAR-1/2 and AD-4/8/9; identify limitations.

## Tasks & Acceptance

**Execution:**
- [x] `src/domain/types/demo.ts`, `src/adapters/browser-storage/local-storage.ts` — evolve and validate persisted completion history compatibly.
- [x] `src/application/scenario-state.ts` — implement atomic replay-safe completion and stale-preview safeguards.
- [x] `src/ui/app/` — implement explicit confirmation, conflict decision, accurate errors and accessible completed history.
- [x] `src/test/`, `tests/e2e/` — cover the matrix, failure and nonmutation paths and the keyless core regression.
- [x] `.docs/implementation-artifacts/` — record traceability, verification and limitations.

**Acceptance Criteria:**
- Given a current valid reviewed preview, when the buyer confirms, then all physical deductions, Completed state and immutable history commit exactly once in one write.
- Given insufficient, changed, conflicting or stale facts, or a failed write, when attempting completion, then no partial effect occurs and the buyer sees the actual outcome.
- Given a Completed row and old valid local state, when reloading and inspecting, then recorded history remains accessible, the row is read-only and omitted from outstanding calculations, and old data are preserved.

## Implementation Notes

Posting-time BOM rates and impacted-row facts are preserved for history checks. Cross-tab synchronization is outside the established single-instance demo. Legacy v1 compatibility means local storage cannot prove that all new history fields were never removed; it is not a tamper-proof audit log.

## Review Triage Log

| Finding | Verdict and disposition |
|---|---|
| Consumption could disagree with posting-time BOM | High, patch: store the BOM rate at posting and validate the multiplication on load. |
| Recorded material name not tied to historical material snapshot | Medium, patch: store and validate posting-time material facts. |
| Allocation impact could name an unrelated row or material | Medium, patch: validate against saved impact-row and material snapshots. |
| Negative allocation values passed arithmetic checks | Medium, patch: require nonnegative canonical before/after and positive shortage. |
| Record week could differ from scenario while containing the same date | False for a valid ISO week/date: each Gregorian date belongs to one ISO week. |
| Completed row could lose its completion record | Medium, patch: completion-aware roots require each nonlegacy completed row to have history. A root stripped of all new fields remains indistinguishable from a valid legacy root, as documented. |
| Focus lost when completion opener disappears | Medium, patch: focus the completed row's history control after a successful save. |
| Latest projected stock not reconciled with current stock | Maybe-false, deferred: later receipt or other valid movements can change stock; proving a mismatch requires reconstructing a complete movement ledger. |
| Edge review: altered consumption remains arithmetically consistent | High, patch: posting-time BOM multiplication is validated. |
| Edge review: nonexistent impact row/material accepted | Medium, patch: validate against posting-time snapshots and scenario row identity. |
| Completion save failure not tested in dialog | Medium, patch: UI test verifies failure, unchanged state and successful retry. |

## Verification

- `npm run test`, `npm run test:e2e`, `npm run lint`, `npm run build`, `npm run format:check`, `git diff --check`.
- 2026-12-14: 131 unit/integration and 14 browser tests passed; build, lint and scoped format check passed. The new focus reference required a type correction before the successful build.
