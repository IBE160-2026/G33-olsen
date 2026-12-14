# Story 2.2 test evidence

Automated integration coverage verifies FR-13/14 and DAR-1/2: an accepted receipt changes only the owning scenario stock, records linked delivery history in one root, persists through schema validation, and normalized replay avoids another write. A storage failure preserves the original root and supports retry (NFR-3/7/8, AD-2/4/8/9). The browser flow checks confirmation, revised stock, linked history and reload (FR-1/3/4/6/25, NFR-1/3/8); existing preview tests exercise keyboard focus and responsive reflow. Existing tests cover the planning calculations, reset and scenario isolation.

The expanded receipt integration tests cover normalized original-command replay after reload and a later posting, identity collisions, old v1 data with edit history, zero accepted quantity, optional and unknown dates, stale revision, scenario and reset contexts, storage failure and retry, and malformed or inconsistent linked records. UI tests exercise save failure, unchanged state, retry and an already registered receipt. A full-balance replay case constructs that balance in a valid snapshot rather than obtaining it from a separate posting.

The user chose to reject an equivalent existing receipt submitted with a different command ID without writing; the original command can still replay. This is automated evidence, not human acceptance or a guarantee of cross-tab synchronization.

After review: 105 unit/integration tests, 11 browser tests, build, lint, scoped format check and diff check passed.
