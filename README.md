# ProsjektMelk — G33

ProsjektMelk is a fictional dairy procurement planning dashboard for the IBE160 programming with AI course at Høgskolen i Molde. The implemented local core assesses a weekly production plan, explains material needs and deadlines, and presents buyer choices. It does not place orders or contact suppliers.

## Setup and quality checks

The supported baseline verified in the clean rehearsal is Node.js **26.8.2** with npm **11.19.1** on macOS arm64. Installation and downloading the Playwright browser require network access; the running application needs no sign-in, private key, provider account or paid service.

**API keys for the current application: none.** The implemented app does not call an external AI API, so there is no API key to generate or configure for local testing. The checked-in `.env.example` describes a possible future OpenAI integration only; adding a key will not enable AI functionality in the current app. If that integration is implemented later, its required credentials and setup must be documented for the implemented server. Never commit a real API key; local `.env` files are ignored by Git.

From the project root:

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the local URL printed by Vite (normally <http://127.0.0.1:5173/>). Stop the server with Ctrl+C. In another terminal, or after stopping it, run:

```sh
npx playwright install chromium
npm run test
npm run test:e2e
npm run lint
npm run format:check
npm run build
```

Playwright Chromium requires its operating-system libraries. On Linux, install the applicable prerequisites with `npx playwright install-deps chromium` (this may require administrator privileges and network access). Linux was not tested in the rehearsal.

The browser suite starts its own local server on port 4179, so that port must be free. It uses a local test extension to verify actual 200% Chromium zoom. `format:check` checks README.md, package.json, src/domain/types/demo.ts and src/test/fixtures/demo-baseline.test.ts with pinned Prettier; it does not format or check the entire repository. The test suite includes unit and integration tests; browser tests exercise the keyless flow.

## Try the scenarios

All data are fictional. First select **Reset demo data** and confirm to restore the documented dates and quantities; this destroys local demo edits in every scenario. In **Demo Scenario**, choose a scenario; the default week is 2026-W46 (9–15 November). The seeded **Planning Date**, not today's date, determines urgency. Under **Weekly Production Plan**, choose **Edit plan**, enter the stated **Planned cups**, retain the stated production date and choose **Save**. Inspect the named material in the material assessment for the calculation, supplier, fixed lead time, Standard Explanation and buyer choices. The seed already contains the final quantities below, so first save the smaller quantity to observe no shortage and then save the final quantity.

| Scenario                  | Planning Date | Production date | Cups: first → final | Material        | Final gross / available / shortage | Supplier and fixed lead time                 | Latest safe order date |
| ------------------------- | ------------- | --------------- | ------------------- | --------------- | ---------------------------------- | -------------------------------------------- | ---------------------- |
| Production-plan increase  | 2026-11-03    | 2026-11-10      | 1000 → 1500         | Blueberry puree | 225 / 180 / 45 kg                  | Nordic Berry Ingredients AS, 3 calendar days | 2026-11-07             |
| Packaging shortage        | 2026-11-04    | 2026-11-12      | 600 → 800           | Yogurt cup      | 800 / 650 / 150 cup                | PackForm AS, 4 calendar days                 | 2026-11-08             |
| Delayed supplier delivery | 2026-11-03    | 2026-11-10      | 500 → 600           | Yogurt lid      | 600 / 500 / 100 lid                | DairyPack AS, 3 calendar days                | 2026-11-07             |

The final shortage is also the recommended order quantity. At the first quantity the named material has zero net need and no purchase recommendation. Switching scenarios preserves each scenario's own edits. Reload the page to see the active scenario and edits persist in browser local storage. To start again, select **Reset demo data** and confirm: this destroys local demo edits across all scenarios, restores the full fictional baseline and selects Production-plan increase. Cancel leaves everything unchanged. Corrupt or incompatible saved data blocks calculation and offers reset.

The calculation uses current physical stock for the selected week, not historical stock or a guarantee of supply across weeks. A deadline subtracts the fixed lead time from production date; it does not confirm supplier availability. Completed rows do not contribute outstanding demand. Edits accept whole quantities from 1 to 1,000,000 cups and production dates within the selected week.

## Goods receipt, production and supplier history

- Use **Record goods receipt** to enter a delivery and preview accepted quantity before posting. A confirmed receipt updates the selected scenario's physical stock and adds a shared supplier-history record. An unknown order date is retained as incomplete history and excluded from delivery statistics.
- Use **Preview completion** on an outstanding production row to inspect consumption and allocation impact. Confirmation deducts stock and records read-only consumption history. Resetting the demo restores the baseline after confirmation.
- Inspect **Yogurt lid** to see supplier history and, where the current shortage and validated history qualify, descriptive historical risk. Open **Compare Yogurt lid suppliers** to inspect DairyPack AS and PackForm AS. The comparison does not switch suppliers, contact anyone or change MRP calculations.

These flows operate in browser local storage using fictional data. The application does not place orders. History shared between scenarios does not transfer physical stock between them.

## Project structure and evidence

- `src/domain` contains calculation, validation, explanation and demo data; `src/application` coordinates commands; `src/adapters` handles persistence; `src/ui` renders the interface.
- `src/test` contains unit and integration tests; `tests/e2e` contains the browser suite.
- [Clean rehearsal](.docs/implementation-artifacts/story-1-7-clean-rehearsal.md) and [browser test evidence](.docs/implementation-artifacts/story-1-6-test-evidence.md) record checks and their limits. Automated checks are not human acceptance or proof of full accessibility.
- [Product brief](.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/brief.md), [PRD](.docs/planning-artifacts/prds/prd-G33-Olsen-2026-10-18/prd.md), [calculation rules and examples](.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md), [AI explanation plan](.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/ai-explanation-plan.md), [teacher feedback](.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/tilbakemelding-product-brief.md), [follow-up](.docs/planning-artifacts/prds/prd-G33-Olsen-2026-10-18/reconcile-teacher-feedback-2026-11-03.md), [validation report](.docs/planning-artifacts/prds/prd-G33-Olsen-2026-10-18/validation-report.md), [session logs](.logs/) and [open points](.logs/jarle-austreim-olsen/issues.md).
- [Teacher feedback on the PRD](.docs/planning-artifacts/prds/prd-G33-Olsen-2026-10-18/tilbakemelding-prd.md) and [technology document](.docs/planning-artifacts/architecture/technology.md), obtained from GitHub on 2026-12-14.

Optional AI integration is not implemented and has been deferred. The deterministic Standard Explanation works without an AI service. The teacher explicitly requested planning of model choice, key handling, fallback and limiting AI to explaining calculated facts; that plan is linked above, but it is not evidence of a working AI integration. The original assignment text has not been located, so whether AI integration is mandatory has not been verified. See [delivery status and teacher feedback](.docs/implementation-artifacts/leveransestatus.md) and [deferred work](.docs/implementation-artifacts/deferred-work.md).

Member: Jarle Austreim Olsen.
