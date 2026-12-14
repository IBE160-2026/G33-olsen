---
title: 'Document and rehearse a clean local assessment'
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '086d562bc0c9b1458428dd2db636710d5bba7d6d'
context:
  - '.docs/implementation-artifacts/epic-1-context.md'
  - '.docs/implementation-artifacts/story-1-6-test-evidence.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** An assessor cannot reliably reproduce the implemented core from the current README, which still says the application is unimplemented. A format check and recorded clean-start rehearsal are also missing.

**Approach:** Document and verify a copyable local setup and core scenario walkthrough, add a meaningful format check, and record reproducible clean-start evidence.

## Boundaries & Constraints

Use fictional data and the existing keyless application. State the runtime actually verified, and distinguish network needed for installation from the running application's lack of provider credentials. Describe the current implementation and deferred features honestly; do not claim full accessibility or completed human acceptance without evidence. Keep unrelated app behavior unchanged. Do not expose secrets or include generated files in Git.

The README must cover purpose, structure, demo data, resetting and local persistence, planning evidence, all three scenario walkthroughs, installation, start, browser installation, unit/integration and browser tests, lint and a real format check. Explain reset destroys local demo edits.

Rehearse the proposed README in an isolated clean copy containing the final documented changes, without relying on the existing working tree's dependencies. Record the exact revision or content basis, runtime, commands, results, scenario switching, reload and reset observations, corrections, and any limitations. Installation may require network; do not call a run clean if dependencies or commands fail. Preserve earlier stories' review status until human acceptance is supported.

## I/O & Edge-Case Matrix

| Scenario | Expected behavior |
|---|---|
| Clean setup | Copyable instructions install and run with the documented supported runtime and no private key. |
| Three scenarios | A reader can reproduce the documented edits, shortages and deadlines, including reload, switching and reset. |
| Quality checks | Unit/integration, browser, lint, build and format commands succeed and results are recorded. |
| Missing network or unsupported runtime | The evidence records the limitation and does not claim a successful clean rehearsal. |

</frozen-after-approval>

## Code Map

- `README.md` — replace stale planning-only text with current purpose, setup, walkthrough and limits while retaining useful planning links.
- `package.json`, `package-lock.json` — add and pin a maintainable format checker and script; avoid broad unrelated formatting changes.
- `playwright.config.ts`, `tests/e2e/core.spec.ts` — existing local browser runner and scenario assertions; reuse, do not weaken.
- `.docs/implementation-artifacts/story-1-6-test-evidence.md` — existing traceability and limitations.
- `.docs/implementation-artifacts/story-1-7-clean-rehearsal.md` — new reproducible evidence and hygiene findings.
- `.gitignore`, `git ls-files`, `.docs/implementation-artifacts/deferred-work.md` — inspect tracked hygiene and existing optional-model deferral.

## Tasks & Acceptance

**Execution:**
- [x] `README.md` — document accurate requirements, commands, user flow and reproducible examples.
- [x] `package.json`, `package-lock.json` — introduce an executable, scoped and documented format check.
- [x] `.docs/implementation-artifacts/story-1-7-clean-rehearsal.md` — run and record a clean rehearsal, results, hygiene and outstanding issues.

**Acceptance Criteria:**
- Given a clean supported environment, when the reader follows the README, then setup and the local keyless assessment work without undocumented private credentials.
- Given the three documented scenarios, when the walkthrough is followed, then the observed plans, shortages, deadlines and reset behavior match the documented facts.
- Given the documented quality commands, when run from the clean copy, then they pass and the evidence accurately identifies the tested content and limitations.

## Implementation Notes

The final clean copy uses the baseline plus five documented overlays; the README describes the verified runtime and the deliberately limited format-check scope. The browser installation and server required sandbox permissions. The browser walkthrough is automated and is not a claim of human acceptance.

## Review Triage Log

| Finding | Verdict and disposition |
|---|---|
| Existing saved dates may change walkthrough deadlines | Medium, patch: README now directs a reset before examples. |
| Linux browser system dependencies omitted | Medium, patch: README explains prerequisites and identifies Linux as unverified. |
| Format check excludes application and test code | Medium, patch: check includes a domain and fixture file; its limited scope is documented. |
| Original archive content was not identifiable | Medium, patch: a complete manifest and a reproducible baseline-plus-overlays second run identify tested content. |
| Runtime requirement unclear | Medium, patch: README explicitly identifies the verified Node and npm baseline. |

## Verification

- In the isolated clean copy: README install, start, test, E2E, lint, format check and build commands; verify scenario switching, reload and reset.
- Inspect tracked paths for generated artifacts and secrets without printing secret contents; run `git diff --check`.

Final isolated copy: 84 unit/integration and 8 browser tests passed; install, lint, scoped format check and build passed. Browser installation and server start passed in the first isolated rehearsal; see the evidence file for limitations.
