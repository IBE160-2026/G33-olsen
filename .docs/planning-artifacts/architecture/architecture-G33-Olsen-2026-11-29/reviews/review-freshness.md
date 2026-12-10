# Technology reality check — ProsjektMelk

**Reviewed:** 2026-11-29
**Lens:** current technology, exact package versions and starter viability
**Scope:** `ARCHITECTURE-SPINE.md`; this is a review only and does not change the spine.

## Verdict

**Adequate to finalize after one small environment clarification.** The selected technologies exist, the four pinned package versions are current at review time, and the React/TypeScript Vite starter remains an appropriate, supported choice for the static-first v1 scope. No obsolete or incompatible named technology was found.

## Verified evidence

| Spine commitment | Reality-check result | Evidence |
|---|---|---|
| React `19.3.1` | Current npm `latest`; React documentation identifies the active 19.3 line. | [npm registry: react](https://registry.npmjs.org/react/latest), [React](https://react.dev/) |
| TypeScript `7.0.2` | Current npm `latest`; TypeScript documentation includes the 7.0 release material. | [npm registry: typescript](https://registry.npmjs.org/typescript/latest), [TypeScript docs](https://www.typescriptlang.org/docs/) |
| Vite `8.4.0` | Current npm `latest`; the official guide documents production static assets and the supported `react-ts` template. | [npm registry: vite](https://registry.npmjs.org/vite/latest), [Vite guide](https://vite.dev/guide/) |
| Vitest `5.1.2` | Current npm `latest`; it supports TypeScript/JSX, React component testing, browser mode and shared Vite configuration. | [npm registry: vitest](https://registry.npmjs.org/vitest/latest), [Vitest features](https://vitest.dev/guide/features) |
| Browser `localStorage` | Still a widely available, origin-scoped persistent browser API; its scope matches the one-key local-demo boundary. | [MDN localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) |
| Vite React + TypeScript starter | Supported today as `react-ts`; it fits the stated local static build rather than silently introducing a backend. | [Vite guide](https://vite.dev/guide/) |

The existing technical research also supports the security boundary: Vite's client environment exposure must not receive secrets, so the deferred server-side AI adapter remains the correct seam. See [the current Vite environment guidance](https://vite.dev/guide/env-and-mode) and [the project research](../../../research/technical-prosjektmelk-technology-stack-selection-2026-11-29/research.md).

## Finding to resolve before handoff

1. **Low — declare the clean-start Node runtime requirement.** Vite's current guide requires Node.js `20.19+` or `22.12+` (and notes that templates can require newer versions). The spine makes Vite the local build/runtime but does not bind this prerequisite. Add the supported Node range to the stack seed or the README clean-start contract, then verify the actual scaffold's `engines` and lockfile. This is a reproducibility clarification, not a reason to change the selected stack.

## Implementation guardrails retained

- Scaffold from the official `react-ts` template only when implementation starts; record the generated package versions and lockfile rather than assuming a future `latest` template remains identical.
- Run `npm install`, `npm run build` and the test suite on the declared Node version. The spine already correctly labels the package versions as seeds and requires scaffold-time compatibility checks.
- Vite targets modern browsers by default. The intended assessment browser should be recorded in the README if older browser support is in scope.
