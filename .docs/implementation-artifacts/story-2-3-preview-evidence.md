# Story 2.3 completion preview evidence

The completion preview is a temporary calculation. It does not post consumption, change a production status, write storage, or create history. Story 2.4 owns confirmation and posting.

- FR-6, FR-8, FR-9: `completion-preview.test.ts` covers physical quantities, shortages and before/after allocations using exact decimal arithmetic. `app.test.tsx` covers the explicit temporary conflict acknowledgement and unchanged storage.
- FR-25, FR-26: the preview uses the active scenario, selected ISO week and revision and is discarded on close; the browser test checks cancellation without persistence.
- NFR-1, NFR-3, NFR-5, NFR-8: unit tests, build and browser tests exercise deterministic calculations, keyboard dismissal/focus and 390-pixel reflow. The browser suite verifies actual 200% Chromium zoom and opens the completion dialog at that zoom; this does not establish full accessibility or screen-reader conformance.
- DAR-1, DAR-2: results identify source quantities, physical stock, projected stock and incremental allocation losses; invalid allocation facts produce an unavailable impact rather than a no-conflict claim.

Verification: after review and fixes, `npm run test` passed 118 tests, `npm run test:e2e` passed 13 tests, and build, lint, scoped format and diff checks passed. Tests include multi-row and multi-material conflicts, announced physical shortages, exact displayed figures and the dialog at verified 200% browser zoom. A duplicated text match caused an initial browser-test failure; the selector was corrected and the suite passed. Cross-tab synchronization and full screen-reader behavior are not established.
