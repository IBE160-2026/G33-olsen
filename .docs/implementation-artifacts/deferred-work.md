# Deferred Work

- source_spec: `.docs/implementation-artifacts/spec-2-4-confirm-production-and-retain-completed-history.md`
  summary: Consider a complete physical-stock movement ledger to reconcile historical projected balances with current stock.
  evidence: Later receipts and other valid changes can alter stock after a completion; verifying current stock against historical projections requires complete ordered movement provenance, which this increment does not reconstruct.

- source_spec: `.docs/implementation-artifacts/spec-2-3-preview-production-completion-and-allocation-impact.md`
  summary: Consider cross-tab synchronization and stale-preview detection if the single-instance demo is extended to multiple tabs.
  evidence: Existing state is held in memory per tab and no storage-event synchronization or cross-tab locking is implemented; Story 2.3 is a non-mutating preview and must not imply otherwise.

- source_spec: `.docs/implementation-artifacts/spec-1-6-verify-the-keyless-core-browser-flow.md`
  summary: Update the older README implementation and setup description and rehearse it from a clean checkout in Story 1.7.
  evidence: The existing README predates the implemented application and does not provide a complete clean-start walkthrough; Story 1.6 adds browser test commands only.

- source_spec: `.docs/planning-artifacts/prds/prd-G33-Olsen-2026-10-18/prd.md#fr-25-record-goods-receipt-and-deviations`
  summary: Consider date-effective delivery and inventory calculations after the required first-version flows are stable.
  evidence: User explicitly deferred more complex delivery-date calculations. V1 posts only actual receipts dated on or before the scenario Planning Date and excludes expected future deliveries from current stock. A later extension could compare expected receipt dates with production dates and calculate availability over time; historical as-of balances and cross-week supply planning would need their own agreed rules and fixtures. This is a possible later feature, not a v1 commitment.

- source_spec: `.docs/planning-artifacts/prds/prd-G33-Olsen-2026-10-18/prd.md#fr-26-confirm-production-and-record-physical-consumption`
  summary: Consider controlled reversal of an individual production-consumption posting after required assignment flows are stable; not a first-version priority.
  evidence: User explicitly deferred this on 2026-11-02, relying on confirmation and operational checking routines for the initial demo. Any future reversal must preserve history and avoid overwriting unrelated later stock movements. Existing Reset demo data restores the complete fictional baseline and is a separate feature.

- source_spec: `.docs/planning-artifacts/prds/prd-G33-Olsen-2026-10-18/prd.md`
  summary: Consider batch tracking only after required assignment flows are complete and stable.
  evidence: User explicitly deferred batch tracking on 2026-11-02. Retaining historical receipt, deviation, and physical-consumption quantities is required independently of batch tracing. Production waste and actual-versus-planned consumption deviations are also deferred under the approved initial completion flow.

- source_spec: `.docs/implementation-artifacts/spec-ai-explanation-and-fallback.md`
  summary: Verify that `gpt-5.6-sol` is available to the project's OpenAI API account before application integration.
  evidence: Official OpenAI documentation confirms general API, Structured Outputs, and `high` reasoning-effort support; an account model-list or API check is still needed to confirm project-account access. The mandatory standard fallback keeps the core workflow usable.
