# Adversarial review — architecture spine

**Verdict:** revise before finalization. The spine has the right boundaries, but three state-transition seams still permit independently reasonable implementations to disagree about exactly which scenario a command owns, when it is committed, and when an optional AI answer is current.

## Constructed divergence tests

### 1. A receipt can post to the wrong scenario after a context switch

Two compliant-looking units can be built from AD-2/AD-4:

- **Receipt panel** retains the scenario ID and snapshot revision from when its form was opened, submits them with the confirmed form, and rejects if either is no longer current.
- **Command handler** resolves `activeScenarioId` only at submit/confirm time and applies the identical form to whichever scenario is active then.

Both validate, calculate, persist a single root and avoid direct UI storage access. The second nevertheless posts an in-flight receipt into a scenario selected after the form opened. The same ambiguity applies to production-completion confirmation and reset. This violates the stated prevention in AD-4 and the PRD's active-context / stale-preview requirements.

**Finding — High; autofix AD-4.** Require every mutating command to carry `{ scenarioId, expectedScenarioRevision, commandId }`; it may commit only if the persisted root still has that scenario and revision. A mismatch returns a named stale-context outcome with no persistence. `resetDemoData` invalidates all outstanding revisions. The command result includes the committed scenario revision. “Active context” alone is not an enforceable contract.

### 2. Storage failure can split displayed and persisted truth

Again, both of these implementations satisfy “derive next snapshot, persist once”:

- **Optimistic shell:** replaces React/application in-memory state, calls the storage adapter, then shows the new facts even if `localStorage.setItem` throws.
- **Commit-first shell:** serializes/validates a complete root, writes it, and publishes the returned snapshot only after storage success; a storage failure leaves the prior view state authoritative.

After a quota/privacy-mode failure, the first implementation can show a receipt or completion that disappears on reload, despite the declared atomic command boundary. The document specifies corrupt-state recovery, but not failed-write semantics.

**Finding — High; autofix AD-2/AD-4.** Define a storage-port commit result and make persistence the commit point: publish a next snapshot only after a successful whole-root write; on serialization/write failure return `persistence-failed`, retain the previous root and show no calculated result based on the uncommitted transition. State that one namespaced key is the complete persistent root, rather than relying on an adapter convention.

### 3. Linked global Delivery Records have no canonical ownership/identity seam

Consider two receipt units:

- **Unit A** stores global records by `recordId` and scenario-owned receipt movements by `receiptId`, both issued from the ID port; reset rebuilds both collections from baseline.
- **Unit B** uses the Delivery Record's ID as the receipt ID and treats any matching global record as replay of a receipt; a record posted from another scenario therefore suppresses a valid scenario-local receipt or is accidentally treated as stock provenance.

Each can be read as honoring “linked global Delivery Record,” scenario-local stock and replay prevention. They diverge on whether the record identity is global or receipt identity is scenario-owned, and what exact linkage permits a reset to remove receipt-derived history without losing seeded descriptive history.

**Finding — High; autofix AD-2/AD-4.** Bind a canonical persisted relationship: global `DeliveryRecord` has its stable global ID and immutable provenance (`seeded` or `{ owningScenarioId, receiptCommandId }`); each scenario owns receipt movements keyed by a scenario-scoped `receiptCommandId` and references the global delivery-record ID. Replay checks use the command ID within its owning scenario; delivery-record collision checks use the global record ID and normalized payload. Reset restores the specified baseline root rather than inferring ownership from dates or quantities.

### 4. AI “context-version mismatch” is underspecified across shared-history events

Two future AI adapters can both accept a “versioned eligible snapshot”:

- **Adapter A** uses a root persistence version. Any scenario edit, receipt, shared-history change, scenario switch or reset invalidates every in-flight result.
- **Adapter B** uses a scenario-plan revision only. A shared Delivery Record change or receipt-derived risk update can leave a response apparently current although its Standard Explanation inputs differ; alternatively it can reject unrelated scenario changes.

The PRD requires stale output not to replace current results after receipt, completion, scenario-switch, shared-history and reset events. The current rule says to discard mismatches but does not specify the comparison identity.

**Finding — Medium; autofix AD-5.** Define the AI request context as at least `{ scenarioId, eligibleFactsFingerprint, rootResetEpoch }`, where the fingerprint is canonicalized from every fact the explanation may display. Render only when all fields still equal the current eligible result. This remains provider-neutral and does not expand AI authority.

### 5. Browser E2E evidence has no bound runner or clean-state harness

AD-6 requires browser E2E tests but seeds only Vitest. One unit can run Vitest in a browser mode and clear the key before each test; another can use Playwright with a separate browser profile. Both fit the source-tree seed, but their reset/isolation mechanism and CI/local invocation will differ materially. This is lower risk than the mutation seams but affects the promised assessment proof.

**Finding — Medium; discuss or defer explicitly.** Bind the E2E runner and the clean-browser/localStorage setup command when scaffolding, or add it to Deferred with the condition “before Increment 1 acceptance tests.” Do not leave it as an unowned testing capability while the PRD makes all three browser flows compulsory.

## Positive observations

- The root-vs-scenario distinction, seeded Planning Date, and global descriptive history are explicitly recognized rather than left accidental.
- AD-3 keeps calculation ownership out of React and adapters.
- The static/keyless baseline and reset boundary are appropriately narrow for the assessed local demo.
