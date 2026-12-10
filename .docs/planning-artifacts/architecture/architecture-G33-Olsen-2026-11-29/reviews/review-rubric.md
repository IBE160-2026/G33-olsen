# Architecture spine rubric review

**Reviewer:** Independent good-spine checklist walker
**Artifact reviewed:** `ARCHITECTURE-SPINE.md`
**Intent:** Finalize gate review; no changes made to the spine
**Verdict:** **Revise before final.** The spine has a clear paradigm, well-owned mutation and persistence seams, current stack seeds, a credible deferred-operational envelope, and good coverage of the PRD increments. Two missing implementation invariants can still let separately built modules produce incompatible or incorrect core behavior.

## Checklist assessment

| Good-spine question | Assessment | Evidence / note |
|---|---|---|
| Does it fix the real divergence points for the level below? | **Partial** | It fixes layering, persistence ownership, mutation ownership, AI isolation, and test layers. Exact numeric representation and replay identity are still open divergence points for the core MRP and receipt/completion flows. |
| Does every AD have an enforceable Rule that prevents its stated divergence? | **Pass** | AD-1 through AD-7 each contain Binds, Prevents, and a testable Rule. |
| Could a Deferred item let two units diverge now? | **Pass** | Server, provider controls, authentication, database, time-phased supply and reversal are all explicitly out of v1 with triggers. |
| Is named technology verified-current? | **Pass** | React 19.3.1, TypeScript 7.0.2, Vite 8.4.0 and Vitest 5.1.2 are dated and supported by the cited technical research. |
| Does it ratify rather than contradict an existing codebase? | **Not applicable** | This is a greenfield build substrate; no implemented application conventions were present to ratify. |
| Does it cover the input capabilities? | **Partial** | Increment map and ADs cover scenario isolation, MRP, stock events, supplier history, reset, keyless fallback and deferred AI. The exact-decimal and idempotent-retry requirements in the PRD need explicit architectural rules. |
| Does it preserve inherited constraints? | **Not applicable** | No parent spine is declared. |
| Is every feature-altitude dimension decided, deferred or an open question? | **Partial** | The operational envelope is explicitly deferred and well bounded. Numeric representation and the command identity contract are silent rather than decided or deferred. |

## Findings

### High — Exact decimal representation is not an architectural invariant

**Why it matters:** FR-5 and FR-25 require exact base-10 arithmetic, a maximum of three fractional digits, no intermediate rounding, and boundary protection. AD-3 assigns MRP to the pure core but does not bind a numeric representation. Separate implementations can therefore use binary JavaScript `number`, differently scaled integers, or a decimal package and produce incompatible shortage, aggregate, validation and display results.

**Recommended action: autofix.** Add an AD that binds all persisted and calculated material quantities to a single canonical exact-decimal representation (for the v1 precision limit, integer thousandths is a suitable choice), with parse/range/format functions owned by the domain. The Rule should prohibit floating-point arithmetic and conversion at UI/storage boundaries; it should require exact validation before a command mutates state. Keep dates as separately validated date-only strings rather than numeric timestamps.

### High — Command/replay identity is under-specified

**Why it matters:** AD-4 promises duplicate/replay protection, while FR-13, FR-25 and FR-26 require stable record identities and retrying the same receipt or completion to return the existing result without another stock/history effect. The spine includes an ID port but does not say which command owns an idempotency key, when it is generated, what normalized command content is compared, or how a retry after reload/re-render retains its identity. Independently built UI and application units could generate a fresh ID per retry and bypass the promised protection.

**Recommended action: autofix.** Amend AD-4 or add an adjacent AD to bind a stable command/receipt/completion identity and normalized payload fingerprint. The application should persist the successful identity with the resulting event, return the original result for an exact replay, reject conflicting reuse, and reject/ignore an in-flight action whose scenario/context version changed. Define the identity lifecycle at the application boundary so the UI cannot accidentally mint a new one on retry.

### Medium — Storage recovery lacks a decode-and-validate boundary contract

**Why it matters:** AD-2 correctly specifies the recovery experience for corrupt or incompatible state, but not the adapter/application contract that determines those states. A builder could `JSON.parse` and trust an arbitrary shape, treat storage read/write errors as a baseline, or reset automatically, each of which conflicts with FR-3's calculation block and explicit reset recovery.

**Recommended action: autofix.** State that the storage adapter returns a typed load outcome (`baseline`, `valid versioned root`, or `blocked recovery`) after schema/version validation; malformed JSON, invalid shape/version and storage-access failure must not silently load or overwrite baseline state. Only an explicit confirmed reset may replace the owned key.

### Low — Browser end-to-end harness is not selected

**Why it matters:** AD-6 requires browser E2E evidence but names only Vitest as the initial runner and describes it as browser-oriented checks. The PRD's keyboard, responsive and full acceptance-flow evidence may require a browser automation harness distinct from unit/integration execution. This does not invalidate the architecture, but the build setup can drift if different contributors assume different tools.

**Recommended action: discuss or defer with trigger.** Before creating test scaffolding, either bind the browser E2E harness (for example Playwright) or explicitly define which documented Vitest Browser capability covers the required scenarios and responsive/keyboard checks. Record the choice in the test plan/README.

## What should remain unchanged

- Functional Core, Imperative Shell with Ports/Adapters is an appropriate named paradigm for deterministic MRP and optional AI isolation.
- One namespaced, versioned local-storage root with explicit reset is aligned with the single-instance graded-demo constraint.
- The capability order protects the teacher-required MRP chain before stock, supplier comparison and optional AI scope.
- The Deferred table adequately covers the v1 operational/environmental boundary rather than silently omitting it.

## Gate recommendation

Apply the two high-severity invariants and the storage recovery clarification before changing the spine to `final`. The E2E harness decision can be resolved at scaffold/test-plan time, but it should not remain implicit once implementation begins.
