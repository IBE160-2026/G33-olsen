---
title: 'Post one linked goods receipt exactly once'
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '75464162efa97288dcc93c86c26a367daf5e74c1'
context:
  - '.docs/implementation-artifacts/epic-2-context.md'
  - '.docs/implementation-artifacts/spec-2-1-validate-and-preview-a-goods-receipt.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A buyer can preview receipt quantities but cannot record the physical receipt. Stock and delivery history must remain consistent even when a save fails or a command is retried.

**Approach:** Add explicit confirmation of a valid receipt preview, atomically persist the scenario-owned stock movement and one linked shared delivery record, and prevent duplicate effects through durable command and receipt identities.

## Boundaries & Constraints

Use the fictional local single-instance demo and existing preview validation. Capture scenario, revision and reset epoch with a stable command ID and receipt ID; retain identity on retry. Revalidate the current preview and context before a new commit. Save one complete immutable root containing the updated scenario stock, revision, receipt provenance and linked shared delivery history; publish state and successful UI status only after the whole-root write succeeds. Exact decimal accepted quantity is added once, including a valid zero accepted quantity. Recalculate MRP from the updated physical balance; unrelated scenario stock remains unchanged. Unknown order date creates an incomplete delivery record without inventing a date; optional confirmed date remains optional. Preserve original receipt facts, stable linkage and IDs.

Check epoch and active scenario before replay; for a valid context resolve an existing receipt/command before current revision and balance validation. An equivalent normalized replay using the original command and delivery IDs returns its recorded outcome without writing or reapplying effects, including after reload and subsequent valid changes. An existing receipt submitted with a new command ID is rejected without a write and tells the buyer that the receipt already exists and the original command is required; command-ID reuse with a different request is rejected. Check receipt IDs across scenarios and ensure stable one-to-one linkage with globally unique delivery IDs, including collisions with seeded delivery IDs. Same receipt, delivery or command identity with different content must be rejected, including cross-scenario conflicts; use the exact MRP-R8 receipt-conflict message for receipt identity. Different receipt IDs with otherwise equal valid contents represent separate receipts. Reject stale revision, scenario switch, reset epoch or malformed identity without state changes. Failed storage writes must leave visible and persisted prior state intact and allow retry without duplication. Do not claim cross-tab synchronization.

Preserve compatibility with existing valid v1 persisted data and baseline delivery records, including old plan-edit replay history. Explicitly support new incomplete or optional-date delivery records, validate schema and links on load, and block incompatible or corrupted state using existing recovery rather than silently resetting. Reset restores the original baseline and retires old commands. User-facing confirmation must distinguish preview and posted status, prevent accidental double activation, preserve keyboard/focus behavior and give clear errors. No real provider access, production completion, supplier analytics, or AI integration.

## I/O & Edge-Case Matrix

| Case | Expected behavior |
|---|---|
| 500 received, 20 rejected, stock 650 | Confirm adds 480 to 1130, records exactly one linked delivery, advances only owning scenario revision, recalculates MRP. |
| Exact replay after reload or later valid change | Return original outcome, no new write or duplicate stock/history even when current balance would make a new receipt invalid. |
| Receipt, command or delivery identity collision | Conflicting content rejected; distinct identities are separate valid receipts. |
| Scenario switch, stale revision or reset epoch | Stale command rejected; no stock/history change. |
| Storage failure then retry | Failure leaves visible and persisted state intact; successful retry commits once. |
| Unknown/optional dates, zero accepted, existing v1 state | Preserve correct incomplete record, valid zero stock impact and old data across reload; malformed schema enters recovery. |

</frozen-after-approval>

## Code Map

- `src/application/scenario-state.ts` — existing edit context, epoch, replay and whole-root save patterns; add receipt command without weakening edit behavior.
- `src/domain/mrp/receipt-preview.ts`, `decimal.ts` — reuse validation and exact quantities; normalize replay facts independently of current balance.
- `src/domain/types/demo.ts`, `src/domain/demo/baseline.ts`, `src/adapters/browser-storage/local-storage.ts` — evolve and validate the closed v1 root compatibly; preserve seed and old plan edits; link receipt and delivery provenance.
- `src/ui/app/App.tsx`, `src/ui/app/app.css` — explicit confirm, stable attempt identity, failure/retry, successful feedback and updated assessment; preserve 2.1 preview accessibility.
- `src/test/integration/`, `src/test/domain/`, `src/test/ui/`, `tests/e2e/` — exercise matrix, reload, storage failures, replay, conflicts, context, old data and visible browser flow.
- `.docs/implementation-artifacts/` — record evidence for FR-1/3/4/6/13/14/25, NFR-1/3/7/8, DAR-1/2 and AD-2/4/8/9; distinguish tests from human acceptance.

## Tasks & Acceptance

**Execution:**
- [x] `src/domain/types/demo.ts`, `src/adapters/browser-storage/local-storage.ts` — support and validate compatible linked receipt persistence.
- [x] `src/application/scenario-state.ts` — implement replay-safe atomic receipt command, validation and failure semantics.
- [x] `src/ui/app/` — confirm a current preview and display truthful result or retryable failure.
- [x] `src/test/`, `tests/e2e/` — cover matrix, persistence evolution, nonmutation and observable browser flow.
- [x] `.docs/implementation-artifacts/` — record traceable evidence and limitations.

**Acceptance Criteria:**
- Given a current valid preview, when the buyer confirms, then one atomic save updates only the owning scenario stock and one linked shared history record and the new assessment is visible.
- Given duplicate, conflicting, stale, reset or failed commands, when the command is submitted or retried, then no duplicate or partial effect occurs and the UI reports the actual outcome.
- Given prior valid local data, when the updated application loads it, then plans, balances, seeded history and edit replay remain usable; corrupted formats are not silently reset.

## Implementation Notes

The user explicitly decided on 2026-12-14 that a different command ID for an equivalent existing receipt is rejected without a write. MRP-R8 was reconciled with this decision. Existing original-command replay remains before current-balance validation; this is a single-instance demo without cross-tab synchronization.

## Review Triage Log

| Finding | Verdict and disposition |
|---|---|
| Two delivery records can link to one receipt | High, patch: require exact bidirectional one-to-one links on load. |
| Projected stock can be less than accepted quantity | Medium, patch: reject impossible provenance; preserve old valid roots. |
| `goodsReceipts: null` accepted as missing | Medium, patch: explicitly malformed history is rejected. |
| New command ID accepted in an equivalent replay without recording it | High, resolved by user decision: reject new command IDs without a write; retain original-command replay. |
| New command bypasses expected revision consistency | Medium, patch: original command identity and expected revision must match. |
| Reopened form generates a different delivery ID | Medium, patch: show a clear already-registered message when the same receipt is re-entered with a new command. |
| Stored identities with whitespace accepted | Medium, patch: load validation requires canonical command and delivery identities. |
| Edge review: duplicate receipt-linked delivery | High, patch: bidirectional linkage check and corruption test. |
| Edge review: unrecorded command identity reuse | High, patch: user-selected rejection avoids unrecorded aliases. |
| UI save failure and retry were untested | Medium, patch: injected storage test checks failure, unchanged state and one retry. |
| Stock Movements incorrectly says there are no receipts after posting | Medium, patch: show current scenario's recorded receipts. |

## Verification

- Run `npm run test`, `npm run test:e2e`, `npm run lint`, `npm run build`, `npm run format:check`, `git diff --check`.
- 2026-12-14: 105 unit/integration tests and 11 browser tests passed. Build, lint, scoped format and diff checks passed.
