# Story 1.6 test evidence and gaps

The browser suite is `tests/e2e/core.spec.ts`; each case uses a fresh Chromium context, loopback-only HTTP and WebSocket interception, blocked service workers, and deterministic command/reset UUIDs that persist over reload. The application uses seeded planning dates. Domain and integration tests run separately under Vitest. These are automated checks, not human acceptance of Stories 1.1–1.5.

| Requirement | Evidence and boundary |
|---|---|
| FR-1 | Browser scenario selection and baseline after reset; `src/test/fixtures/demo-baseline.test.ts` checks seed data. |
| FR-2 | Browser edits and ISO-week edges; `src/test/integration/scenario-state.test.ts` checks validation, concurrency and command behavior. |
| FR-3–FR-4 | Browser scenario isolation, reload, canceled and confirmed reset; integration state and `local-storage.test.ts` check persistence and recovery. |
| FR-5–FR-7 | Browser checks the three hand-calculated shortages and deadlines; `src/test/domain/weekly-material-assessment.test.ts` checks calculation, allocation, dates and validation independently. |
| FR-8 | Browser checks the selected material's gross, available and net need, supplier, lead time, recommendation and deadline; domain and UI suites cover additional inputs and traces. |
| FR-9 | Browser checks out-of-week rejection and retained results; domain and integration suites exercise invalid inputs and partial results. |
| FR-10 | Browser checks shortages and a zero-need material in each scenario; domain and UI suites cover states and urgency. |
| FR-11–FR-12 | Browser verifies the Standard Explanation facts and option order for all three examples; `src/test/domain/standard-explanation.test.ts` verifies deterministic explanations and option guards. |
| NFR-1, NFR-3, NFR-8; DAR-2 | Browser checks the integrated keyless flow without external requests; domain and fake-port integration tests exercise independent calculations, invalid inputs, storage, commands and reset. Provider, stock lifecycle and supplier-history paths belong to later increments and remain uncovered here. |
| NFR-2; DAR-4–DAR-5 | Browser install and E2E commands are documented. Full README and clean-checkout rehearsal remain Story 1.7. |
| NFR-4 | Suite rejects external HTTP and WebSocket attempts; it is not a secret, privacy or bundle audit. |
| NFR-5–NFR-6; DAR-3 | Browser checks keyboard, focus return, current DOM live-region text, visibility and clipping at 1280×720 and 390×844. A separate isolated Chromium profile uses a local test extension's `chrome.tabs.setZoom` and verifies 200% via `chrome.tabs.getZoom` before operating the editor and detail and checking layout. DOM checks do not demonstrate screen-reader behavior, contrast or complete WCAG conformance. Existing UX and architecture artifacts describe design and boundaries. |
| NFR-7; DAR-1, DAR-6 | Domain, application, storage adapter and UI boundaries are exercised independently; build, lint and Git diff checks are recorded by the implementation run. Broader traceability and repository hygiene remain ongoing project work. |

No claim is made for later-increment FR-13–FR-26, complete accessibility, or the clean-checkout rehearsal.
