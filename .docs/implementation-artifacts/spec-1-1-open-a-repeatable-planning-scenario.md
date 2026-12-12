---
title: 'Open a repeatable planning scenario'
type: 'feature'
created: '2026-12-10'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '07e342c91789bcf3bce521ed8c793af9a59c6147'
context:
  - '.docs/implementation-artifacts/epic-1-context.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
  - '.docs/planning-artifacts/architecture/architecture-G33-Olsen-2026-11-29/ARCHITECTURE-SPINE.md'
  - '.docs/planning-artifacts/ux-designs/ux-G33-Olsen-2026-11-29/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** ProsjektMelk has approved scenarios but no runnable local baseline. A buyer or assessor cannot yet open a named scenario, retain isolated state, recover from unusable storage, or restore demo data.

**Approach:** Establish the minimal React, TypeScript, and Vite application foundation together with typed fictional demo data, one versioned browser-storage adapter, scenario selection, recovery, and confirmed reset. The delivered view is a deliberately narrow Operational Workbench shell; it exposes planning context and lifecycle state while later stories add MRP, editing, and result detail. The named baseline scenarios seed the documented 1,500 / 800 / 600 cup acceptance cases so their first visible MRP assessment demonstrates the specified shortage.

## Boundaries & Constraints

**Always:** Use React 19, TypeScript, Vite, Vitest, and Functional Core / Imperative Shell. Keep UI copy in English. Load missing state from typed baseline data; validate every persisted root's exact schema/version, required fields, types, and scenario IDs; persist only one app-owned namespaced root key; and treat a successful whole-root write as the commit point. Show active scenario, ISO week, seeded Planning Date, and the text `Current-state demo`. Reset is an accessible confirmation dialog: cancel is a no-op; confirm creates and writes a fresh baseline before exposing it; it restores all scenarios, shared history, and active `scenario-plan-increase`.

**Never:** Implement MRP, plan editing, stock operations, supplier comparison, AI, login, cloud sync, browser-held secrets, or automatic orders. Do not let UI access `localStorage` directly, use the computer clock for scenario dates, synchronize tabs/machines/users, modify other origin keys, or overwrite existing planning/history specs.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|---------------|----------------------------|----------------|
| Fresh load | No app-owned storage key | Factory-create independent data for the three documented scenario IDs, seeded dates/weeks, initial plans, and three shared Delivery Record IDs; render `scenario-plan-increase`. | No network, account, or API key is requested. |
| Scenario return | Valid persisted root and documented active scenario ID | Render that scenario's own snapshot; switching does not copy state between scenarios. | Root validation classifies empty, tampered, or unknown persisted IDs as incompatible. |
| Corrupt/incompatible state | Invalid JSON; read exception; unsupported version; unknown/missing/typed-wrong required field or scenario ID | Enter recovery, block planning work, and state that local demo data cannot be used; offer Reset demo data. | Do not silently repair or use the unusable value. A storage-access failure stays in recovery until a confirmed baseline write succeeds. |
| Reset cancelled | Valid state and user dismisses reset dialog | Preserve active scenario and all saved state exactly. | Restore focus to the invoking reset control. |
| Reset confirmed | User confirms reset, including from recovery | Construct a new baseline independently, write only the app key once, then activate `scenario-plan-increase`. | If writing fails, retain prior state or recovery and report no success. |

</frozen-after-approval>

## Code Map

- `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html` -- first static React/Vite/Vitest surface; no server.
- `src/domain/types/demo.ts`, `src/domain/demo/baseline.ts` -- pure demo-root types and deep-copy baseline factory.
- `src/ports/storage.ts`, `src/adapters/browser-storage/local-storage.ts` -- versioned root contract, strict validation, one namespaced key, and browser implementation.
- `src/application/scenario-state.ts` -- validated scenario selection, confirmed reset, and post-write UI updates.
- `src/ui/app/main.tsx`, `src/ui/app/App.tsx`, `src/ui/app/app.css` -- accessible workbench shell, context/selector, recovery, and reset dialog; no calculated result controls.
- `src/test/setup.ts`, `src/test/fixtures/demo-baseline.test.ts`, `src/test/integration/scenario-state.test.ts`, `src/test/ui/app.test.tsx` -- jsdom setup, cleanup, fakes, and deterministic lifecycle coverage.
- `README.md`, `.env.example`, completed historical specs -- do not change; Story 1.7 owns clean-start documentation.

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html` -- scaffold static React/TypeScript/Vite with Vitest and deterministic scripts.
- [x] `src/domain/types/demo.ts`, `src/domain/demo/baseline.ts` -- factory-create deep-independent scenario and shared-history fixtures with exact documented seed values.
- [x] `src/ports/storage.ts`, `src/adapters/browser-storage/local-storage.ts` -- implement one strict, versioned, namespaced root adapter that preserves unrelated keys and reports missing, corrupt, incompatible, or unavailable storage.
- [x] `src/application/scenario-state.ts` -- validate scenario IDs, perform selection/reset writes, and expose new UI state only after successful writes.
- [x] `src/ui/app/main.tsx`, `src/ui/app/App.tsx`, `src/ui/app/app.css` -- render English context/selection including `Current-state demo`, recovery, and a labelled reset dialog with focus trap, Escape-cancel, blocked background, focus restore, and failure status; use explanatory noninteractive workspace content.
- [x] `src/test/setup.ts`, `src/test/fixtures/demo-baseline.test.ts`, `src/test/integration/local-storage.test.ts`, `src/test/integration/scenario-state.test.ts`, `src/test/ui/app.test.tsx` -- cover fixtures, isolation, storage failures, recovery, reset, and all documented lifecycle outcomes.

**Acceptance Criteria:**
- Given a fresh installation, when the application opens, then `scenario-plan-increase` is selected and the English context bar visibly identifies its scenario, seeded Planning Date, selected ISO week, and current-state boundary.
- Given factory tests run, when all fixtures are inspected, then they assert the three scenario IDs, Planning Dates, ISO weeks, initial plans, and global Delivery Record IDs; nested mutations never leak into another factory result.
- Given each documented scenario is selected, when the buyer leaves and returns, then its scenario-local snapshot is retained independently; an unknown persisted scenario ID routes to recovery.
- Given valid state reloads, then it restores the same context without sign-in, cloud/API access, duplicate effects, or computer-clock input; malformed, incompatible, or inaccessible storage enters recovery without using its value.
- Given reset confirmation is open, when the buyer cancels, then state is unchanged and focus returns; when confirmed, the app uses a fresh factory root and restores all baseline state only after its one app-key write succeeds.
- Given a storage write fails, when selection/reset would commit, then previously authoritative state remains displayed and an accessible non-success status gives recovery or retry guidance.
- Given tests run, when fixture, integration, and UI suites execute, then controlled storage fakes verify every lifecycle path above without ID/clock, network, or shared browser state.

## Implementation Notes

- 2026-12-12: Human-approved correction after Story 1.2 walkthrough: baseline scenario quantities now seed the documented 1,500 / 800 / 600 acceptance cases instead of requiring a future edit before the first visible assessment.
- No runtime code, manifest, TypeScript config, or tests exist. This story creates the foundation without altering documentation-only specs.
- Node `v26.8.2` satisfies Vite's minimum; npm is selected because no alternative lockfile/configuration exists. Browser E2E runner selection remains Story 1.6 work.
- Configure jsdom and per-test storage/render cleanup as test-hygiene details; they are not a user-facing contract.
- `oxlint` is used for the source lint command because the current TypeScript-ESLint peer range does not support the architecture's selected TypeScript 7 version.
- Verification completed on 2026-12-10: `npm run test` (4 files, 11 tests), `npm run build`, `npm run lint`, and `git diff --check` all passed.

## Design Notes

Keep the screen sparse: context first, including `Current-state demo`, then scenario selection and noninteractive explanatory workspace content that never fabricates MRP results. Put reset in Demo settings; recovery explains that local demo data cannot be used and offers Reset demo data.

## Verification

**Commands:**
- `npm run test` -- expected: deterministic fixture, integration, and UI lifecycle tests pass.
- `npm run build` -- expected: TypeScript/Vite production build completes without a server or environment secret.
- `npm run lint` -- expected: all tracked source files satisfy the configured lint rules.

## Review Triage Log

| Finding | Verdict | Evidence | Route |
| --- | --- | --- | --- |
| Browser throws while reading `window.localStorage` | medium | The adapter catches method calls, but module initialization accessed the property before the adapter could return recovery. | patch |
| Successful reset restores focus to reset button rather than context | false | The approved contract requires focus restoration only after cancellation; no context-focus requirement exists after confirmation. | rejected |
| Modal background remains exposed to assistive technology | medium | The overlay prevents pointer access visually, but no inert state is applied to the underlying content while the modal is open. | patch |
| Regex accepts calendar-invalid dates | medium | Values such as `2026-19-45` satisfy the current regex and can be rendered as planning context. | patch |
| Regex accepts ISO week `W99` and dates need to match ISO week | medium / false | `W99` passes today and is malformed; however, the documented baseline itself does not establish a required date-to-week relationship. | patch / rejected |
| Negative or fractional lead times pass validation | low | A tampered numeric lead time is currently accepted, even though subsequent calculation work requires a non-negative whole-day value. | patch |
| Empty/duplicate plan, material, or delivery IDs pass validation | false | The current root schema does not require immutable fixture cardinalities or identifiers beyond the documented scenario IDs; future stories may validly change these collections. | rejected |
| Empty plans, materials, or delivery arrays pass validation | false | Empty arrays are structurally well typed and the approved contract does not define minimum collection cardinalities for persisted roots. | rejected |
| Strict validator lacks nested-invalid-data tests | medium | Tests cover invalid JSON, an unknown scenario ID, and an extra key but not invalid nested fields; a validator regression can therefore pass undetected. | patch |
| Cancellation is not tested from a non-default scenario | medium | The existing cancel test starts from the baseline, so an accidental reset is indistinguishable from a no-op. | patch |
| Edge-case duplicate: inaccessible `localStorage` crashes before recovery | medium | Same root cause as the first row: property access occurs before the adapter's guarded calls. | patch |
| Edge-case duplicate: invalid dates and ISO weeks are accepted | medium | Same root cause as the date/week validation rows; only syntactic regex checks exist. | patch |
| UI failed-write status is not tested | medium | The UI suite never supplies a failing storage port, so a missing live error message could regress without detection. | patch |
| Nested persisted-field validation can regress without detection | medium | The verification review demonstrated that removing a nested type check leaves all current tests green. | patch |
| Failed scenario selection is not asserted to retain the active scenario | medium | Existing state test checks only kind and notice, not that the authoritative scenario remains unchanged. | patch |
| UI does not verify failure status for failed writes | medium | Existing UI coverage asserts only successful reset status and does not render a failed port. | patch |
| Cancellation is not verified from non-baseline state | medium | Existing Escape test immediately resets after closing and never proves preservation. | patch |
