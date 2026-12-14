# Story 1.7 clean local rehearsal

Date: 2026-12-14. Environment: macOS Darwin arm64, Node.js 26.8.2, npm 11.19.1. Baseline Git commit: `086d562bc0c9b1458428dd2db636710d5bba7d6d`. The tested content was an isolated archive of the working tree including the final README, package manifest and lockfile changes, before this evidence file was written. It excluded `.git`, `node_modules`, `.venv`, `dist`, `test-results` and `playwright-report`. SHA-256 of that archive: `2d3f6334fc8af9a094d54c4c9270b48d5165d3ba65d1f8a27dabfe112809827d`. The complete regular-file inventory and content hashes are in [the rehearsal manifest](story-1-7-rehearsal-manifest.sha256); it records the actual archive contents, including any working-tree overlays, rather than assuming a clean baseline. Recreate the exact content by obtaining files matching every manifest entry; the baseline commit alone is insufficient. The archive itself is a temporary local artifact and is not committed. Selected hashes for the original documented changes:

- `README.md`: `631d7aafdce23bb7bf8d7fb5611841a82b9a38097afda1d64ec6de7302062e09`
- `package.json`: `7aee412f4706313628f6aa8aca3c31eeb6b37ffdeed3f2d443a533499c666a31`
- `package-lock.json`: `4117bc888e33b25815bf856203e8377ff09a633a33983e587b43dbefcf07a80c`

The archive was extracted to `/private/tmp/prosjektmelk-rehearsal-17`, with no copied `node_modules`. Commands below ran there. npm may have used its shared download cache; this verifies installation from the lockfile without the working tree's installed dependencies, not a cold network cache.

| Command | Result |
| --- | --- |
| `npm ci` | Passed; 103 packages installed, npm reported zero vulnerabilities. It warned that optional `fsevents` install scripts were not approved. |
| `npm run dev -- --host 127.0.0.1` | Started Vite at `http://127.0.0.1:5173/`; stopped with Ctrl+C. Local binding required execution outside the sandbox. |
| `npx playwright install chromium` | Initial attempt with an empty isolated browser path failed in the sandbox: DNS `ENOTFOUND cdn.playwright.dev`. Chromium was subsequently downloaded into `/private/tmp/prosjektmelk-browser-17` with network permission. |
| `npm run test` | Passed: 6 files, 84 tests. |
| `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/prosjektmelk-browser-17 npm run test:e2e` | Passed: 8 browser tests. Local server binding initially failed with sandbox `EPERM`; the successful run used permission to bind locally. The environment variable selects the isolated download; a normal Playwright installation uses its default browser cache. |
| `npm run lint` | Passed. |
| `npm run format:check` | Passed for README and package.json in the original rehearsal. |
| `npm run build` | Passed TypeScript and Vite production build. |

The browser suite automatically followed the documented edits for all three scenarios and asserted the listed gross, available, shortage, supplier, lead time and deadline values, plus the zero-shortage first quantities. It also verified switching between scenarios, reload persistence, cancelled reset, confirmed reset to the initial scenario and restored baselines. This is automated browser observation, not a separate manual walkthrough or human acceptance. The suite checks local-only requests, keyboard and layout examples, and 200% Chromium zoom; it does not establish complete accessibility or screen-reader conformance. No private provider credentials were used.

Hygiene: `.gitignore` excludes dependencies, build output, browser reports, local environment files and logs. A tracked-path check for these categories found only the intentionally tracked `.env.example`; no secret contents were printed or audited. `git diff --check` passed. No generated output from the rehearsal was added to Git. Earlier stories remain subject to human acceptance; optional AI and other later features remain deferred. The initial browser download and sandbox binding failures above are recorded as corrections to the environment, not as successful first attempts.

## Follow-up changes after the rehearsal

The README now asks readers to reset before the walkthrough and clarifies the verified runtime and Linux browser prerequisites. The format check now also covers `src/domain/types/demo.ts` and `src/test/fixtures/demo-baseline.test.ts`; those files were reformatted. Linux was not tested.

A second isolated copy was created from `git archive 086d562bc0c9b1458428dd2db636710d5bba7d6d`, with exactly these five working-tree overlays: `README.md`, `package.json`, `package-lock.json`, `src/domain/types/demo.ts`, and `src/test/fixtures/demo-baseline.test.ts`. In that copy `npm ci`, `npm run test` (84 passed), `npm run lint`, `npm run format:check`, `npm run build`, and the E2E command with the isolated Chromium path (8 passed) all passed. The browser download and server start were verified in the first rehearsal above; the same isolated Chromium installation was reused. The evidence and spec files themselves are documentation and were not part of this second copy. npm's shared cache may have been used.
