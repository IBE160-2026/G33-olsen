---
title: 'Verify the keyless core browser flow'
type: 'feature'
created: '2026-12-13'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '78b1b3f8cf1e4b001bf99395d84e8cef49e0869d'
context:
  - '.docs/implementation-artifacts/epic-1-context.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
  - '.docs/planning-artifacts/ux-designs/ux-G33-Olsen-2026-11-29/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The core planning journey has domain and component tests but lacks a repeatable real-browser acceptance suite spanning scenario edits, material detail, explanation and reset.

**Approach:** Add a local, keyless Playwright browser suite and a documented command that runs the actual application. Exercise the three documented examples, week boundaries, persistence, reset, keyboard and responsive behavior.

## Boundaries & Constraints

Use Playwright Test with Chromium and an isolated browser context per test. Configure a locally managed Vite server and a dedicated `npm run test:e2e` command. Keep Vitest's existing unit and integration command independent. Pin the dependency and document browser installation and the exact E2E command. Test observable behavior through labelled controls and visible text, using seeded scenario dates and deterministic command IDs. Fail on unexpected external network requests or provider calls; do not require credentials, paid infrastructure or real supplier data.

Inject a deterministic sequence of distinct valid UUIDs for edit commands and reset epochs. Preserve the sequence across reloads inside each test and restart it only with a fresh isolated context. Start a dedicated server bound to a loopback origin; fail if its port is occupied instead of reusing an unverified server. Allow HTTP requests only to that origin, block service workers, intercept WebSockets before pages are created, and record every disallowed request attempt as a failure even if it is successfully aborted.

The accepted baseline now opens at 1,500 / 800 / 600 beger. For each scenario, use the UI to set its documented initial quantity (1,000 / 600 / 500) before performing the acceptance edit to 1,500 / 800 / 600. Verify the calculation, deadline, detail, Standard Explanation and buyer options after the edit. Never rewrite baseline fixtures solely to satisfy tests.

Within each affected material's detail, assert the documented gross need, available inventory, net need, configured supplier, fixed lead time, recommendation, deadline, explanation and option order. Also verify at least one unaffected material per scenario has zero Net Need and no purchase recommendation. Scope assertions to the appropriate material so matching values elsewhere cannot satisfy them.

Test confirmed reset and cancel, reload and scenario isolation, ISO-week Monday/Sunday and a rejected out-of-week edit, keyboard navigation and focus return, and actual browser zoom at 200% in addition to 1280 × 720 and 390 × 844. Verify the effective browser zoom level before making layout assertions. A reduced viewport, CSS zoom or device pixel ratio does not by itself prove browser zoom. If the runner cannot set and verify browser zoom, report it as an explicit unverified limitation and do not claim that acceptance criterion has passed.

At each required size and zoom, open and operate both editor and material detail. Check their controls and content for visibility, clipping and overlap as well as primary-flow horizontal overflow. Assert the current live-region message after recalculation, detail opening and reset, including a second edit producing different facts. DOM assertions do not establish screen-reader behavior. Keep earlier stories in review until their human acceptance. Story 1.7 owns the full clean-checkout README rehearsal.

## I/O & Edge-Case Matrix

| Case | Browser evidence |
|---|---|
| Production-plan increase | Set 1,000 → 1,500; puree gross 225 kg, available 180 kg, shortage 45 kg, Nordic Berry Ingredients AS, 3-day lead time and 2026-11-07 deadline. |
| Packaging shortage | Set 600 → 800; beger gross 800, available 650, shortage 150, PackForm AS, 4-day lead time and 2026-11-08 deadline. |
| Delayed delivery | Set 500 → 600; lids gross 600, available 500, shortage 100, DairyPack AS, 3-day lead time and 2026-11-07 deadline. |
| Week edges | Save 2026-11-09 and 2026-11-15 and assert updated plan and recalculated deadline; reject 2026-11-08 and 2026-11-16 while preserving the last saved plan and assessment. |
| Persistence and reset | Change two scenarios and confirm isolation after switching and reload; cancel reset and preserve both; confirm reset and verify all three baseline snapshots and the active initial scenario. Repeat the core journey after confirmed reset in the same browser context. |
| Accessibility and layout | Keyboard can open/close detail and edit; focus returns; check live-region content and actual viewport/zoom without document overflow. |
| Keyless | No configured provider or secret is needed; external/provider requests fail the test. |

</frozen-after-approval>

## Code Map

- `package.json`, `package-lock.json`, new `playwright.config.ts` — pin `@playwright/test`, set isolated local server and Chromium test invocation.
- `tests/e2e/` — add deterministic browser scenarios and helpers. Scope storage and injected IDs to each isolated context; leave application production data intact.
- `src/test/` and `vite.config.ts` — preserve Vitest suites and ensure E2E files are not accidentally collected by Vitest.
- `README.md` — document browser installation and the E2E command only; Story 1.7 owns complete setup documentation.
- `src/ui/app/App.tsx` — inspect existing labels, detail pane and status announcements. Apply minimal corrections only when the acceptance flow demonstrates a defect.
- `.docs/implementation-artifacts/` — record a concise mapping from FR-1–FR-12, cited NFRs, DARs and architecture test boundaries to browser, integration and domain tests; identify uncovered requirements explicitly.

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `package-lock.json`, `playwright.config.ts` — install and configure the selected browser runner before writing E2E tests.
- [x] `tests/e2e/` — implement and run tests covering each matrix row with isolated state, fixed IDs and blocked external calls.
- [x] `README.md` — record copyable browser setup and suite commands.
- [x] `src/ui/app/` and existing tests — fix and verify any actual flow regression exposed by the suite. No application regression was exposed.
- [x] `.docs/implementation-artifacts/` — map required acceptance evidence to tests and record any gaps.

**Acceptance Criteria:**
- Given each named scenario, when the documented edit and material inspection run in a real browser, then the exact shortage, date, calculation basis, Standard Explanation and applicable buyer options are visible without provider access.
- Given an invalid date, reload, scenario switch or reset, when the suite runs, then persisted scenario state and visible material results match the accepted behavior.
- Given keyboard navigation and the specified viewport and actual zoom conditions, when the suite runs, then controls remain usable, focus is restored and no primary-flow horizontal scroll occurs.

## Implementation Notes

## Verification

- `npm run test`, `npm run test:e2e`, `npm run build`, `npm run lint`, `git diff --check`.
- Run all E2E cases from clean state and verify the reset path. Record real zoom and browser limitations honestly.

Results, 2026-12-14: 84 Vitest tests and all 8 Playwright tests passed; build, lint and diff checks passed. The zoom test verifies Chromium's browser zoom API reports 200%; DOM checks do not establish screen-reader behavior or full WCAG conformance. See `story-1-6-test-evidence.md`.

## Review Triage Log

| Finding | Verdict and disposition |
|---|---|
| Keyboard openers reached through direct focus | Medium, patch: the former test bypassed sequential navigation; Tab now reaches both openers. |
| Verification reviewer: keyboard navigation gap | Medium, patch: independently identified the same direct-focus gap; the responsive tests now exercise Tab. |
| Material results after reload and scenario change | Medium, patch: plan-only checks could miss stale calculations; snapshots now check scoped result facts. |
| Edge-case reviewer: stale results across state transitions | Medium, patch: reload, switch and reset snapshots now check the corresponding material result. |
| Cancel and confirmed reset did not assert material results | Medium, patch: scoped row, production date and result assertions now accompany both reset paths. |
| Reset baseline assertions were not sufficiently scoped | Medium, patch: each scenario snapshot now checks its exact plan row and associated material detail. |
| Three acceptance journeys after reset | Medium, patch: all three documented journeys now run after reset in the same context. |
| Week boundary plan row | Medium, patch: valid and rejected dates now check the plan row as well as the detail. |
| Text overlap | Medium, patch: text rectangle intersections are checked in the primary shell and open panels. |
| Edge-case reviewer: text can be covered | Medium, patch: layout checks now detect text intersections and hit-test controls. |
| Nested primary-flow overflow | Medium, patch: relevant flow containers are checked individually for horizontal overflow. |
| WebSocket protocol too permissive | Medium, patch: only the local Vite `ws:` endpoint and token are allowed; other attempts fail the test. |
| Pre-existing README setup and implementation description | Medium, deferred: the older README text remains incomplete or stale; full documentation and clean-checkout rehearsal are already assigned to Story 1.7. |
