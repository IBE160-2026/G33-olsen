---
title: 'Technical research: ProsjektMelk technology stack selection'
type: technical
topic: ProsjektMelk technology stack selection
decision: Select application stack for ProsjektMelk
source: native web research
status: complete
preset: standard
validation: normal
created: '2026-11-29'
updated: '2026-11-29'
---

# Technical research: ProsjektMelk technology stack selection

**Decision this research serves:** Select an application stack for ProsjektMelk.

## Executive summary

Choose **React + TypeScript + Vite**, with pure domain logic, a versioned browser-storage adapter, Vitest, and a small future same-origin Node API only if the optional AI feature is implemented. The evidence shows that Vite provides a current React/TypeScript scaffold and static build, while Vitest reuses its configuration and supports both fast tests and browser checks [1][2]. This best satisfies the highest-weighted criterion — simplicity — without compromising deterministic MRP testing.

The caveat is deliberate: Vite does not supply a production server boundary. A future AI endpoint must therefore be an explicitly deployed backend; Vite's development proxy is not production routing [3]. This is acceptable because AI is optional and later-scope. Both Next.js and SvelteKit are viable runners-up when a same-repository server endpoint becomes a near-term requirement [4][5].

## Evidence and decision matrix

Scoring is 1–5 against the approved weights: simplicity 35%, testability 30%, secure AI boundary 20%, demo/maintenance 15%. Scores are architecture judgments grounded in the cited capabilities, not vendor performance claims.

| Candidate | Simplicity | Testability | Secure AI boundary | Demo/maintenance | Weighted result | Decision read |
|---|---:|---:|---:|---:|---:|---|
| React + Vite + later minimal API | 5 | 5 | 3 | 5 | **4.6** | Selected: smallest initial surface; explicit later API seam. |
| Next.js + TypeScript | 3 | 4 | 5 | 3 | **3.7** | Runner-up if optional AI becomes immediate scope. |
| SvelteKit + TypeScript | 3 | 4 | 5 | 4 | **3.8** | Sound alternative, but adds a second UI model to learn for a React-oriented starter decision. |

### React + Vite + later minimal API

Vite currently scaffolds `react-ts`, supplies development/build scripts, and produces static production assets [1]. Vitest reuses Vite configuration and supports TypeScript/JSX, mocks, DOM environments and browser-mode tests [2]. Browser storage is origin-scoped and persistent, so reset should delete only the application-owned key rather than clear all origin storage [6]. Vite exposes only `VITE_*` variables to client code; they must never contain secrets [3]. When AI is introduced, OpenAI's guidance requires browser requests to go through a developer backend, and Vite's `/api` proxy is only a local-development convenience [3][7]. **Confidence: high for capabilities; medium for selection fit.**

### Next.js + TypeScript

The current starter defaults include TypeScript and App Router; Route Handlers provide same-repository request handlers [4]. Non-public environment variables remain server-only, and official Vitest and Playwright guides exist; Vitest does not support async Server Components, so calculation rules should remain pure modules regardless [4]. This is a strong AI-ready choice, but it introduces a fuller server framework and server-capable deployment once Route Handlers are used. **Confidence: high.**

### SvelteKit + TypeScript

SvelteKit offers `+server` handlers and server-only private environment modules, plus official Vitest and Playwright guidance [5]. It can start as a static SPA but must move to a server-capable adapter when server logic is added [5]. This is technically sound, but no evidence in this run outweighs the onboarding cost of choosing a different UI framework solely for a small exam dashboard. **Confidence: high for capabilities; medium for selection fit.**

## Cross-dimension insight

All three candidates meet the testability and key-safety gates if rules stay framework-free and provider calls remain server-side. The distinction is *when* server complexity is paid: Vite defers it to optional AI work; Next.js and SvelteKit accept it from the start.

## Recommendations

1. Bind the architecture spine to React + TypeScript + Vite. Keep MRP calculations, stock mutations and reset rules in pure TypeScript modules; test them with Vitest. **Confidence: medium-high** [1][2].
2. Own all persisted demo state through one versioned storage adapter and reset only its namespaced key. **Confidence: high** [6].
3. Define a client AI-service interface now, but implement it as deterministic/unavailable until Increment 4. If activated, its implementation calls a same-origin server endpoint holding the provider key; the browser never receives the key. **Confidence: high** [3][7].
4. Reconsider Next.js if server-side AI, authentication, or server persistence becomes required before the assessed core flow is complete. **Confidence: medium** [4].

## Open questions

- The eventual host for a same-origin AI endpoint is not selected; decide it only if Increment 4 starts.
- Confirm intended browser support before using Vite's modern-browser defaults.
- Validate storage behavior for corrupt or unavailable browser storage in the implementation test suite.

## Source appendix

| Ref | Supports | Publisher | Publication / accessed | Confidence |
|---|---|---|---|---|
| [1] | Vite React/TS scaffold and static build | [Vite](https://vite.dev/guide/) | date not stated / 2026-11-29 | High |
| [2] | Vitest configuration, mocks and browser mode | [Vitest](https://vitest.dev/guide/features) | date not stated / 2026-11-29 | High |
| [3] | Vite client environment exposure and local proxy | [Vite](https://vite.dev/guide/env-and-mode) | date not stated / 2026-11-29 | High |
| [4] | Next App Router, Route Handlers, environment and testing | [Next.js](https://nextjs.org/docs/app) | 2026-03 / accessed 2026-11-29 | High |
| [5] | SvelteKit server boundaries, adapters and testing | [Svelte](https://svelte.dev/docs/kit/routing) | date not stated / 2026-11-29 | High |
| [6] | Browser storage and scoped reset | [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API) | date not stated / 2026-11-29 | High |
| [7] | Browser API-key prohibition | [OpenAI Help](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety) | 2026-11-29 / accessed 2026-11-29 | High |

## Staleness map

Re-check framework versions, templates, testing support and API-key guidance by **2026-12-29** before scaffolding. Re-check the stack selection before starting Increment 4, when host and provider choices become real.
